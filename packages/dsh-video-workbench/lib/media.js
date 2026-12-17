import { Readable } from 'node:stream'
import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { mkdir, readdir, rename, stat, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, delimiter, dirname, extname, join } from 'node:path'
import { WorkbenchError } from './errors.js'
import { defaultDownloadDir } from './downloads.js'
import { prunePlan, proxyArgs, proxyPath } from './proxy.js'
import { filmArgs, filmPath, filmShape, FILM_TIMEOUT_MS } from './filmstrip.js'
import { coverFile } from './covers.js'

const CONTENT_TYPES = {
  '.flv': 'video/x-flv',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.m4v': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
}

const SWEEP_DELAY_MS = 60_000
const SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000

/** Request kind → the record collection it resolves against. */
const MEDIA_KINDS = new Map([
  ['source', 'download'],
  ['render', 'render'],
  ['proxy', 'download'],
  ['filmstrip', 'download'],
  ['cover', 'cover'],
  ['project', 'cover'],
  ['inspiration', 'inspiration'],
  ['inspiration-cover', 'inspiration-cover']
])

function headers(type, length, { range = null, etag = null, lastModified = null } = {}) {
  const value = {
    'accept-ranges': 'bytes',
    'cache-control': 'private, max-age=86400',
    'content-length': String(length),
    'content-type': type
  }
  if (etag) value.etag = etag
  if (lastModified) value['last-modified'] = lastModified
  if (range) value['content-range'] = `bytes ${range[0]}-${range[1]}/${range[2]}`
  return value
}

function parseRange(value, size) {
  if (typeof value !== 'string' || !value.startsWith('bytes=')) return null
  const expression = value.slice(6)
  if (!expression || expression.includes(',')) return null
  const match = /^(\d*)-(\d*)$/.exec(expression)
  if (!match || (!match[1] && !match[2])) return null
  const start = match[1] ? Number(match[1]) : null
  const end = match[2] ? Number(match[2]) : null
  if (![start, end].every(item => item === null || Number.isSafeInteger(item) && item >= 0)) return null
  if (size === 0) return { unsatisfiable: true }
  if (start === null) {
    if (end === 0) return { unsatisfiable: true }
    const first = Math.max(0, size - end)
    return [first, size - 1, size]
  }
  if (start >= size) return { unsatisfiable: true }
  if (end !== null && end < start) return null
  return [start, Math.min(end ?? size - 1, size - 1), size]
}

function streamBody(path, start, end) {
  const source = createReadStream(path, { start, end, autoClose: true })
  return Readable.toWeb(source)
}

/** Windows stores the variable as `Path`; adding a second `PATH` key would leave the real one in front. */
export function toolEnv(directory, env = process.env) {
  const key = Object.keys(env).find(name => name.toUpperCase() === 'PATH') || 'PATH'
  const current = env[key] || ''
  return { ...env, [key]: [directory, current].filter(Boolean).join(delimiter) }
}

function withTimeout(promise, ms) {
  let timer = 0
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new WorkbenchError('The filmstrip took too long.', 504, 'FILMSTRIP_TIMEOUT')), ms)
    timer.unref?.()
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

export function contentType(path) {
  return CONTENT_TYPES[extname(path).toLowerCase()] || 'application/octet-stream'
}

export function rangeForHeader(value, size) {
  return parseRange(value, size)
}

export function createMedia({
  store, root = join(homedir(), '.dsh', 'video-workbench'), home = homedir(),
  tools = null, spawnImpl = spawn, logger = null
}) {
  const directory = join(root, 'proxies')
  const strips = join(root, 'filmstrips')
  const pending = new Set()
  const scheduled = new Set()
  const stripPending = new Set()
  const durations = new Map()

  /** Builds one 720p H.264 proxy in the background; failures leave the source playable. */
  async function build(source, output) {
    if (pending.has(output)) return
    pending.add(output)
    const tmp = `${output}.${process.pid}.${Date.now()}.tmp.mp4`
    try {
      const found = tools ? await tools() : null
      if (!found?.ffmpeg) return
      await mkdir(dirname(output), { recursive: true })
      await new Promise((resolve, reject) => {
        const child = spawnImpl(found.ffmpeg, proxyArgs({ source, output: tmp }), {
          stdio: ['ignore', 'ignore', 'pipe'],
          env: toolEnv(found.ffmpegDir)
        })
        let detail = ''
        child.stderr?.on('data', chunk => { if (detail.length < 4000) detail += chunk })
        child.on('error', reject)
        child.on('close', code => code === 0 ? resolve() : reject(new Error(detail || `ffmpeg exited ${code}`)))
      })
      await rename(tmp, output)
      void sweep()
    } catch (error) {
      logger?.warn?.(`[video-workbench] proxy failed: ${error?.message || error}`)
      void unlink(tmp).catch(() => {})
    } finally {
      pending.delete(output)
    }
  }

  /** Reads a cached duration, asking ffprobe once per distinct file version. */
  async function durationOf(path, info) {
    const key = `${path}|${info.size}|${Math.floor(info.mtimeMs)}`
    const cached = durations.get(key)
    if (cached !== undefined) return cached
    const found = tools ? await tools() : null
    if (!found?.ffprobe) return null
    const text = await new Promise(resolve => {
      let output = ''
      try {
        const child = spawnImpl(found.ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', path], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true })
        child.stdout?.on('data', chunk => { if (output.length < 200_000) output += chunk })
        child.on('error', () => resolve(''))
        child.on('close', () => resolve(output))
      } catch { resolve('') }
    })
    let value = null
    try { value = Number(JSON.parse(text)?.format?.duration) } catch { value = null }
    const duration = Number.isFinite(value) && value > 0 ? value : null
    if (duration !== null) {
      if (durations.size > 200) durations.clear()
      durations.set(key, duration)
    }
    return duration
  }

  /** Renders one filmstrip; a decoded proxy is smaller and much faster than the original. */
  async function buildStrip(source, output, shape) {
    const found = tools ? await tools() : null
    if (!found?.ffmpeg) throw new WorkbenchError('A filmstrip needs ffmpeg.', 503, 'FILMSTRIP_UNAVAILABLE')
    const tmp = `${output}.${process.pid}.${Date.now()}.tmp.jpg`
    await mkdir(dirname(output), { recursive: true })
    try {
      await new Promise((resolve, reject) => {
        const child = spawnImpl(found.ffmpeg, filmArgs({ source, output: tmp, shape }), {
          stdio: ['ignore', 'ignore', 'pipe'],
          env: toolEnv(found.ffmpegDir)
        })
        let detail = ''
        child.stderr?.on('data', chunk => { if (detail.length < 4000) detail += chunk })
        child.on('error', reject)
        child.on('close', code => code === 0 ? resolve() : reject(new Error(detail || `ffmpeg exited ${code}`)))
      })
      await rename(tmp, output)
    } catch (error) {
      void unlink(tmp).catch(() => {})
      throw error
    }
    void sweep()
  }

  /** Cached strip for this file version, built on first request and reused afterwards. */
  async function stripFor(original, info, duration) {
    const shape = filmShape(duration)
    if (!shape) return null
    const preferred = await stat(proxyPath(directory, original, info)).catch(() => null)
    const source = preferred?.isFile() && preferred.size > 0 ? proxyPath(directory, original, info) : original
    const output = filmPath(strips, source, info, shape)
    const cached = await stat(output).catch(() => null)
    if (cached?.isFile() && cached.size > 0) return { path: output, info: cached }
    if (stripPending.has(output)) return null
    stripPending.add(output)
    try {
      await withTimeout(buildStrip(source, output, shape), FILM_TIMEOUT_MS)
      const built = await stat(output).catch(() => null)
      return built?.isFile() && built.size > 0 ? { path: output, info: built } : null
    } catch (error) {
      logger?.warn?.(`[video-workbench] filmstrip failed: ${error?.message || error}`)
      return null
    } finally {
      stripPending.delete(output)
    }
  }

  async function proxyFor(source, info) {
    const output = proxyPath(directory, source, info)
    const cached = await stat(output).catch(() => null)
    if (cached?.isFile() && cached.size > 0) return { path: output, info: cached }
    if (!pending.has(output) && !scheduled.has(output)) {
      scheduled.add(output)
      const timer = setTimeout(() => { scheduled.delete(output); void build(source, output) }, 2000)
      timer.unref?.()
    }
    return null
  }

  async function resolve(params) {
    const kind = params.get('kind')
    const id = params.get('id')
    if (!MEDIA_KINDS.has(kind) || typeof id !== 'string' || !id) {
      throw new WorkbenchError('Invalid media request.', 400, 'MEDIA_INVALID')
    }
    const state = await store.read()
    if (kind === 'cover' || kind === 'project') {
      const rawAt = params.get('at')
      const at = Number(rawAt)
      if (!/^[A-Za-z0-9-]{1,64}$/.test(String(id)) || !/^(?:\d+)(?:\.\d{1,2})?$/.test(String(rawAt || '')) || !Number.isFinite(at) || at < 0 || at > 86400) {
        throw new WorkbenchError('Invalid cover request.', 400, 'COVER_INVALID')
      }
      const original = coverFile(state.settings.downloadDir || defaultDownloadDir(home), id, at)
      const info = await stat(original).catch(() => null)
      if (!info?.isFile()) throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
      return {
        path: original, size: info.size, type: 'image/jpeg',
        etag: `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`,
        lastModified: info.mtime.toUTCString(), transient: false
      }
    }
    if (kind === 'inspiration' || kind === 'inspiration-cover') {
      const item = (state.inspirations || []).find(entry => entry.id === id)
      const original = kind === 'inspiration' ? item?.file : item?.cover
      if (typeof original !== 'string' || !original) {
        throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
      }
      const info = await stat(original).catch(() => null)
      if (!info?.isFile()) throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
      return {
        path: original, size: info.size, type: contentType(original),
        etag: `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`,
        lastModified: info.mtime.toUTCString(), transient: false
      }
    }
    const item = MEDIA_KINDS.get(kind) === 'render'
      ? state.renders.find(entry => entry.id === id)
      : state.downloads.find(entry => entry.id === id)
    const original = MEDIA_KINDS.get(kind) === 'render' ? item?.output : item?.file
    if (item?.status !== 'done' || typeof original !== 'string' || !original) {
      throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
    }
    const sourceInfo = await stat(original).catch(() => null)
    if (!sourceInfo?.isFile()) throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
    if (kind === 'filmstrip') {
      const duration = await durationOf(original, sourceInfo)
      const strip = await stripFor(original, sourceInfo, duration)
      if (!strip) throw new WorkbenchError('The filmstrip is not ready.', 404, 'FILMSTRIP_PENDING')
      return {
        path: strip.path,
        size: strip.info.size,
        type: contentType(strip.path),
        etag: `"${strip.info.size.toString(16)}-${Math.floor(strip.info.mtimeMs).toString(16)}"`,
        lastModified: strip.info.mtime.toUTCString(),
        transient: false
      }
    }
    const proxy = kind === 'proxy' ? await proxyFor(original, sourceInfo) : null
    const path = proxy?.path || original
    const info = proxy?.info || sourceInfo
    return {
      path,
      size: info.size,
      type: contentType(path),
      etag: `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`,
      lastModified: info.mtime.toUTCString(),
      transient: kind === 'proxy' && !proxy
    }
  }

  /** Reclaims abandoned proxies and strips; the files a player currently holds are never candidates. */
  async function sweep() {
    for (const [folder, keep] of [[directory, [...pending]], [strips, [...stripPending]]]) {
      const names = await readdir(folder).catch(() => null)
      if (!names) continue
      const entries = []
      for (const name of names) {
        const info = await stat(join(folder, name)).catch(() => null)
        if (info?.isFile()) entries.push({ name, size: info.size, mtimeMs: info.mtimeMs })
      }
      const drop = prunePlan(entries, { keep: keep.map(path => basename(path)) })
      await Promise.all(drop.map(name => unlink(join(folder, name)).catch(() => {})))
    }
  }

  const sweepTimer = setTimeout(() => { void sweep() }, SWEEP_DELAY_MS)
  sweepTimer.unref?.()
  const sweepInterval = setInterval(() => { void sweep() }, SWEEP_INTERVAL_MS)
  sweepInterval.unref?.()

  async function response(request, params) {
    if (params.get('kind') === 'filmstrip') {
      const media = await resolve(params)
      const responseHeaders = headers(media.type, media.size, media)
      const body = request.method === 'HEAD' ? null : streamBody(media.path, 0, media.size - 1)
      return new Response(body, { status: 200, headers: responseHeaders })
    }
    const media = await resolve(params)
    const range = rangeForHeader(request.headers.get('range'), media.size)
    const baseHeaders = headers(media.type, media.size, media)
    if (media.transient) baseHeaders['cache-control'] = 'no-store'
    if (range?.unsatisfiable) {
      return new Response(null, {
        status: 416,
        headers: { ...headers(media.type, media.size, media), 'cache-control': media.transient ? 'no-store' : 'private, max-age=86400', 'content-length': '0', 'content-range': `bytes */${media.size}` }
      })
    }
    const selected = range || [0, Math.max(0, media.size - 1), media.size]
    const length = selected[1] >= selected[0] ? selected[1] - selected[0] + 1 : 0
    const responseHeaders = range
      ? headers(media.type, length, { ...media, range: [selected[0], selected[1], media.size] })
      : baseHeaders
    if (media.transient) responseHeaders['cache-control'] = 'no-store'
    const body = request.method === 'HEAD' || length === 0 ? null : streamBody(media.path, selected[0], selected[1])
    return new Response(body, { status: range ? 206 : 200, headers: responseHeaders })
  }

  return { response, resolve }
}
