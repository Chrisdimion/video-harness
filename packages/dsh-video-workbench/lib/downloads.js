import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { WorkbenchError } from './errors.js'
import { createToolLocator } from './tools.js'

export const DEFAULT_FOLDER = '视频工作台'
const ACTIVE = new Set(['queued', 'running'])
const RETRYABLE = new Set(['failed', 'cancelled', 'interrupted'])
const STDERR_LIMIT = 8192
const PROGRESS = /VWB_PROGRESS\s+([\d.]+)%/
const FILE = /^VWB_FILE (.+)$/

export function defaultDownloadDir(home = homedir()) {
  return join(home, 'Downloads', DEFAULT_FOLDER)
}

const COOKIE_VALUE = /^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]{1,2048}$/
const COOKIE_NAME = /^[A-Za-z0-9_]{1,64}$/

/** Netscape cookie jar for yt-dlp; names and values are re-validated so no tab or newline reaches the file. */
export function netscapeCookies(cookies, expiresAt) {
  const expiry = Math.floor((Number.isFinite(expiresAt) ? expiresAt : Date.now() + 86_400_000) / 1000)
  const lines = ['# Netscape HTTP Cookie File']
  for (const [name, value] of Object.entries(cookies || {})) {
    if (!COOKIE_NAME.test(name) || typeof value !== 'string' || !COOKIE_VALUE.test(value)) continue
    lines.push(['.bilibili.com', 'TRUE', '/', 'TRUE', String(expiry), name, value].join('\t'))
  }
  return `${lines.join('\n')}\n`
}

const JAR_PREFIX = 'vwb-cookies-'

/** A jar left behind by a crash is removed on the next start; recent ones may belong to another running host. */
export async function sweepCookieJars(root = tmpdir(), now = Date.now(), maxAgeMs = 6 * 3600_000) {
  const names = await readdir(root).catch(() => [])
  await Promise.all(names.filter(name => name.startsWith(JAR_PREFIX)).map(async name => {
    const path = join(root, name)
    const info = await stat(path).catch(() => null)
    if (info && now - info.mtimeMs > maxAgeMs) await rm(path, { recursive: true, force: true }).catch(() => {})
  }))
}

async function cookieJar(account) {
  if (!account?.cookies?.SESSDATA) return null
  const directory = await mkdtemp(join(tmpdir(), JAR_PREFIX))
  const file = join(directory, 'cookies.txt')
  await writeFile(file, netscapeCookies(account.cookies, account.expiresAt), { mode: 0o600 })
  return { file, dispose: () => rm(directory, { recursive: true, force: true }).catch(() => {}) }
}

export function downloadArgs({ bvid, directory, ffmpegDir, browserCookies, cookieFile }) {
  const args = [
    '--no-update', '--no-playlist', '--newline', '--progress', '--no-simulate', '--no-mtime',
    '-f', 'bv*+ba/b', '--merge-output-format', 'mp4',
    '--print', 'after_move:VWB_FILE %(filepath)s',
    '--progress-template', 'download:VWB_PROGRESS %(progress._percent_str)s',
    '-P', directory, '-o', '%(title).80B [%(id)s].%(ext)s'
  ]
  if (ffmpegDir) args.push('--ffmpeg-location', ffmpegDir)
  if (cookieFile) args.push('--cookies', cookieFile)
  else if (browserCookies && browserCookies !== 'none') args.push('--cookies-from-browser', browserCookies)
  args.push(`https://www.bilibili.com/video/${bvid}`)
  return args
}

/** Bilibili serves video and audio separately, so progress restarts once; report it as one bar. */
export function progressTracker(streams = 2) {
  let stage = 0
  let last = 0
  return percent => {
    if (percent + 20 < last) stage = Math.min(stage + 1, streams - 1)
    last = percent
    return Math.min(99, Math.round((stage * 100 + percent) / streams))
  }
}

export function failureMessage(stderr) {
  const lines = stderr.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const line = [...lines].reverse().find(item => item.includes('ERROR:')) || lines.at(-1) || ''
  const detail = line.includes('ERROR:') ? line.slice(line.indexOf('ERROR:') + 6) : line
  return detail.replace(/\s+/g, ' ').trim().slice(0, 300)
}

export function createDownloads({ store, tools = createToolLocator(), spawnImpl = spawn, clock = Date.now, logger, home = homedir(), platform = process.platform, account = async () => null }) {
  const live = new Map()
  let running = null
  let current = null
  let disposed = false
  let recovered = false

  async function recover() {
    if (recovered) return
    recovered = true
    await sweepCookieJars()
    const state = await store.read()
    if (!state.downloads.some(item => ACTIVE.has(item.status))) return
    await store.update(draft => {
      for (const item of draft.downloads) if (ACTIVE.has(item.status)) Object.assign(item, { status: 'interrupted', finishedAt: clock() })
    })
  }

  function list(state) {
    return [...state.downloads].reverse().slice(0, 100).map(item => ({ ...item, progress: item.status === 'done' ? 100 : live.get(item.id) ?? 0 }))
  }

  async function enqueue(bvids) {
    await recover()
    const added = []
    await store.update(draft => {
      for (const bvid of bvids) {
        const existing = draft.downloads.findLast(item => item.bvid === bvid)
        if (existing && (ACTIVE.has(existing.status) || existing.status === 'done')) continue
        if (existing && RETRYABLE.has(existing.status)) {
          Object.assign(existing, { status: 'queued', error: undefined, message: undefined, finishedAt: undefined, createdAt: clock() })
          added.push(existing.id)
          continue
        }
        const video = draft.videos[bvid]
        const item = { id: randomUUID(), bvid, title: video?.title || bvid, status: 'queued', createdAt: clock() }
        draft.downloads.push(item)
        added.push(item.id)
      }
    })
    pump()
    return added
  }

  async function change(id, patch) {
    await store.update(draft => {
      const item = draft.downloads.find(entry => entry.id === id)
      if (item) Object.assign(item, patch)
    })
  }

  function pump() {
    if (running || disposed) return
    running = (async () => {
      while (!disposed) {
        const state = await store.read()
        const next = state.downloads.find(item => item.status === 'queued')
        if (!next) return
        await runOne(next.id, next.bvid, state.settings)
      }
    })().catch(error => logger?.warn?.('video-workbench: download queue stopped: %s', error?.message || error))
      .finally(() => { running = null })
  }

  async function runOne(id, bvid, settings) {
    const found = await tools()
    if (!found.ytDlp || !found.ffmpeg) {
      await change(id, { status: 'failed', error: found.ytDlp ? 'FFMPEG_MISSING' : 'YTDLP_MISSING', finishedAt: clock() })
      return
    }
    const directory = settings.downloadDir || defaultDownloadDir(home)
    try { await mkdir(directory, { recursive: true }) }
    catch {
      await change(id, { status: 'failed', error: 'DOWNLOAD_DIR_UNAVAILABLE', finishedAt: clock() })
      return
    }
    let jar = null
    try { jar = await cookieJar(await account()) }
    catch (error) { logger?.warn?.('video-workbench: account cookies unavailable for download; %s', error?.code || 'UNKNOWN') }
    await change(id, { status: 'running', startedAt: clock(), directory, identity: jar ? 'account' : settings.browserCookies !== 'none' ? 'browser' : 'guest' })
    live.set(id, 0)
    const track = progressTracker()
    const outcome = await new Promise(resolve => {
      let child
      try {
        child = spawnImpl(found.ytDlp, downloadArgs({ bvid, directory, ffmpegDir: found.ffmpegDir, browserCookies: settings.browserCookies, cookieFile: jar?.file }), {
          env: { ...process.env, PATH: [found.ffmpegDir, dirname(found.ytDlp), process.env.PATH].filter(Boolean).join(delimiter) },
          stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
        })
      } catch (error) { resolve({ code: -1, error }); return }
      let file = null
      let stderr = ''
      let buffer = ''
      const consume = chunk => {
        buffer += chunk.toString('utf8')
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop()
        for (const line of lines) {
          const progress = PROGRESS.exec(line)
          if (progress) live.set(id, track(Number(progress[1])))
          const match = FILE.exec(line.trim())
          if (match) file = match[1]
        }
      }
      child.stdout?.on('data', consume)
      child.stderr?.on('data', chunk => {
        consume(chunk)
        stderr = (stderr + chunk.toString('utf8')).slice(-STDERR_LIMIT)
      })
      child.on('error', error => resolve({ code: -1, error }))
      child.on('close', code => {
        if (buffer) consume('\n')
        resolve({ code, file, stderr })
      })
      current = { id, child }
    })
    current = null
    live.delete(id)
    await jar?.dispose()
    if (disposed) return
    const latest = (await store.read()).downloads.find(item => item.id === id)
    if (latest?.status === 'cancelled') return
    if (outcome.code === 0) {
      await change(id, { status: 'done', file: outcome.file || null, finishedAt: clock() })
      return
    }
    const message = outcome.error ? String(outcome.error.message || outcome.error).slice(0, 300) : failureMessage(outcome.stderr || '')
    const code = /HTTP Error 412|HTTP Error 429/.test(outcome.stderr || '') ? 'BILIBILI_RATE_LIMITED' : 'DOWNLOAD_FAILED'
    logger?.warn?.('video-workbench: download failed; bvid=%s code=%s', bvid, code)
    await change(id, { status: 'failed', error: code, message, finishedAt: clock() })
  }

  async function find(id) {
    const item = (await store.read()).downloads.find(entry => entry.id === id)
    if (!item) throw new WorkbenchError('The download no longer exists.', 404, 'DOWNLOAD_NOT_FOUND')
    return item
  }

  return {
    list,
    enqueue,
    recover,
    async cancel(id) {
      const item = await find(id)
      if (!ACTIVE.has(item.status)) return
      await change(id, { status: 'cancelled', finishedAt: clock() })
      if (current?.id === id) current.child.kill('SIGTERM')
    },
    async retry(id) {
      const item = await find(id)
      if (!RETRYABLE.has(item.status)) return
      await enqueue([item.bvid])
    },
    async clear() {
      await store.update(draft => { draft.downloads = draft.downloads.filter(item => ACTIVE.has(item.status)) })
    },
    async reveal(id) {
      const item = await find(id)
      const target = item.file || item.directory
      if (item.status !== 'done' || !target) throw new WorkbenchError('The file is not available.', 409, 'FILE_MISSING')
      try { await stat(target) }
      catch { throw new WorkbenchError('The file was moved or deleted.', 409, 'FILE_MISSING') }
      const [command, args] = platform === 'darwin' ? ['open', ['-R', target]]
        : platform === 'win32' ? ['explorer.exe', [`/select,${target}`]] : ['xdg-open', [dirname(target)]]
      const child = spawnImpl(command, args, { stdio: 'ignore', detached: true, windowsHide: true })
      child.on?.('error', error => logger?.warn?.('video-workbench: reveal failed: %s', error?.message || error))
      child.unref?.()
    },
    dispose() {
      disposed = true
      current?.child.kill('SIGTERM')
    }
  }
}
