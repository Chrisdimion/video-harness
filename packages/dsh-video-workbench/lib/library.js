import { spawn } from 'node:child_process'
import { realpath, rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { defaultDownloadDir } from './downloads.js'
import { WorkbenchError } from './errors.js'
import { probeArgs, silenceArgs, silenceIntervals } from './renders.js'

const ACTIVE = new Set(['queued', 'running'])
const FAILED = new Set(['failed', 'cancelled', 'interrupted'])
const PROBE_LIMIT = 2
const OUTPUT_LIMIT = 4 * 1024 * 1024
const ERROR_LIMIT = 1024 * 1024

function ratio(value) {
  if (typeof value !== 'string') return null
  const parts = value.split('/')
  if (parts.length !== 2) return null
  const numerator = Number(parts[0])
  const denominator = Number(parts[1])
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null
  const result = numerator / denominator
  return Number.isFinite(result) ? result : null
}

function parseProbe(text) {
  try {
    const info = JSON.parse(text)
    const stream = Array.isArray(info?.streams) ? info.streams.find(item => item?.codec_type === 'video') : null
    const rawDuration = info?.format?.duration
    const rawWidth = stream?.width
    const rawHeight = stream?.height
    const duration = rawDuration === null || rawDuration === undefined ? null : Number(rawDuration)
    const width = rawWidth === null || rawWidth === undefined ? null : Number(rawWidth)
    const height = rawHeight === null || rawHeight === undefined ? null : Number(rawHeight)
    return {
      duration: Number.isFinite(duration) ? duration : null,
      width: Number.isFinite(width) && width > 0 ? width : null,
      height: Number.isFinite(height) && height > 0 ? height : null,
      codec: typeof stream?.codec_name === 'string' ? stream.codec_name : null,
      fps: ratio(stream?.avg_frame_rate) ?? ratio(stream?.r_frame_rate)
    }
  } catch {
    return { duration: null, width: null, height: null, codec: null, fps: null }
  }
}

function fileKey(path, info) {
  return `${path}\0${info.size}\0${info.mtimeMs}`
}

function numericParam(params, key, fallback, minimum, maximum) {
  const raw = params.get(key)
  if (raw === null || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new WorkbenchError(`Invalid ${key}.`, 400, 'PARAMS_INVALID')
  }
  return value
}

function itemMetadata(video, item) {
  return {
    bvid: video?.bvid ?? null,
    title: video?.title ?? item.title ?? null,
    author: video?.author ?? null,
    mid: video?.mid ?? null,
    fans: video?.fans ?? null,
    pic: video?.pic ?? null,
    typename: video?.typename ?? null
  }
}

function normalizeSelection(selection) {
  const items = selection?.items
  if (items === undefined) {
    throw new WorkbenchError('Select at least one library item.', 400, 'LIBRARY_SELECTION_EMPTY')
  }
  if (!Array.isArray(items)) throw new WorkbenchError('Invalid library selection.', 400, 'LIBRARY_SELECTION_INVALID')
  if (!items.length) throw new WorkbenchError('Select at least one library item.', 400, 'LIBRARY_SELECTION_EMPTY')
  if (items.length > 200 || items.some(item => !item || typeof item !== 'object' || Array.isArray(item)
    || !['source', 'render'].includes(item.kind) || typeof item.id !== 'string' || item.id.length > 200)) {
    throw new WorkbenchError('Invalid library selection.', 400, 'LIBRARY_SELECTION_INVALID')
  }
  const unique = []
  const seen = new Set()
  for (const item of items) {
    const key = `${item.kind}\0${item.id}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push({ kind: item.kind, id: item.id })
  }
  return { items: unique, files: selection?.files === true }
}

export function createLibrary({ store, tools, downloads, renders, config = {} }) {
  const clock = config.clock || Date.now
  const probeTimeout = config.probeTimeout ?? 8_000
  const analyzeTimeout = config.analyzeTimeout ?? 60_000
  const spawnImpl = config.spawnImpl || spawn
  const home = config.home || homedir()
  const env = config.env || process.env
  const mediaPrefix = config.mediaPrefix || '/api/video-workbench/media'
  const probeCache = new Map()
  const probeInflight = new Map()
  const probeQueue = []
  const running = new Set()
  const analyzeCache = new Map()
  const analyzeInflight = new Map()
  let probeActive = 0
  let disposed = false

  function runProcess(command, args, timeout, ffmpegDir = config.ffmpegDir) {
    return new Promise(resolve => {
      let child
      try {
        child = spawnImpl(command, args, {
          env: { ...env, PATH: [ffmpegDir, dirname(command), env.PATH || process.env.PATH].filter(Boolean).join(delimiter) },
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true
        })
      } catch (error) {
        resolve({ code: -1, stdout: '', stderr: '', error, timedOut: false })
        return
      }
      running.add(child)
      let settled = false
      let stdout = ''
      let stderr = ''
      const finish = result => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        running.delete(child)
        resolve(result)
      }
      const timer = setTimeout(() => {
        finish({ code: -1, stdout, stderr, timedOut: true })
        child.kill?.('SIGTERM')
      }, timeout)
      child.stdout?.on('data', chunk => { stdout = (stdout + chunk.toString('utf8')).slice(-OUTPUT_LIMIT) })
      child.stderr?.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-ERROR_LIMIT) })
      child.on('error', error => finish({ code: -1, stdout, stderr, error, timedOut: false }))
      child.on('close', code => finish({ code, stdout, stderr, timedOut: false }))
    })
  }

  function pumpProbes() {
    while (!disposed && probeActive < PROBE_LIMIT && probeQueue.length) {
      const job = probeQueue.shift()
      probeActive++
      void runProcess(job.command, job.args, probeTimeout, job.ffmpegDir)
        .then(job.resolve)
        .finally(() => {
          probeActive--
          pumpProbes()
        })
    }
  }

  function probe(path, info, found) {
    const key = fileKey(path, info)
    if (probeCache.has(key)) return Promise.resolve(probeCache.get(key))
    if (probeInflight.has(key)) return probeInflight.get(key)
    const promise = new Promise(resolve => {
      if (!found?.ffprobe || disposed) {
        resolve(null)
        return
      }
      probeQueue.push({
        command: found.ffprobe,
        args: probeArgs(path),
        ffmpegDir: found.ffmpegDir,
        resolve: result => {
          const parsed = result.code === 0 ? parseProbe(result.stdout) : { duration: null, width: null, height: null, codec: null, fps: null }
          probeCache.set(key, parsed)
          resolve(parsed)
        }
      })
      pumpProbes()
    }).finally(() => probeInflight.delete(key))
    probeInflight.set(key, promise)
    return promise
  }

  async function list(state) {
    const current = state || await store.read()
    const found = await tools()
    const downloadViews = new Map((downloads?.list(current) || current.downloads).map(item => [item.id, item]))
    const renderViews = new Map((await (renders?.list(current) || current.renders)).map(item => [item.id, item]))
    const raw = [
      ...current.downloads.map(item => ({ item, kind: 'source', view: downloadViews.get(item.id) || item, download: item })),
      ...current.renders.map(item => {
        const download = current.downloads.find(entry => entry.id === item.downloadId)
        return { item, kind: 'render', view: renderViews.get(item.id) || item, download }
      })
    ]
    const items = await Promise.all(raw.map(async ({ item, kind, view, download }) => {
      const path = kind === 'source' ? item.file : item.output
      const info = typeof path === 'string' && path ? await stat(path).catch(() => null) : null
      const exists = Boolean(info?.isFile())
      const done = item.status === 'done'
      const video = download?.bvid ? current.videos[download.bvid] : null
      const metadata = itemMetadata(video, kind === 'source' ? item : { ...item, title: download?.title || item.title })
      const metadataProbe = done && exists ? await probe(path, info, found) : null
      const duration = metadataProbe?.duration ?? (Number.isFinite(video?.duration) ? video.duration : null)
      const file = done && exists ? path : null
      return {
        id: item.id,
        kind,
        downloadId: kind === 'source' ? item.id : item.downloadId,
        ...metadata,
        status: item.status,
        progress: view.status === 'done' ? 100 : view.progress ?? item.progress ?? 0,
        error: item.error ?? null,
        message: item.message ?? null,
        effects: kind === 'render' ? item.effects ?? null : null,
        trim: kind === 'render' ? item.trim ?? null : null,
        planId: kind === 'render' ? item.planId ?? null : null,
        file,
        exists,
        size: done && exists ? info.size : null,
        duration,
        width: metadataProbe?.width ?? null,
        height: metadataProbe?.height ?? null,
        codec: metadataProbe?.codec ?? null,
        fps: metadataProbe?.fps ?? null,
        createdAt: item.createdAt ?? null,
        finishedAt: item.finishedAt ?? null,
        mediaUrl: file ? `${mediaPrefix}?kind=${kind}&id=${encodeURIComponent(item.id)}` : null,
        _bytes: exists ? info.size : 0
      }
    }))
    items.sort((left, right) => (right.finishedAt || right.createdAt || 0) - (left.finishedAt || left.createdAt || 0))
    const bytes = items.reduce((total, item) => total + item._bytes, 0)
    for (const item of items) delete item._bytes
    return {
      items,
      stats: {
        sources: items.filter(item => item.kind === 'source' && item.status === 'done' && item.exists).length,
        renders: items.filter(item => item.kind === 'render' && item.status === 'done' && item.exists).length,
        active: [...current.downloads, ...current.renders].filter(item => ACTIVE.has(item.status)).length,
        failed: [...current.downloads, ...current.renders].filter(item => FAILED.has(item.status)).length,
        bytes
      },
      dir: current.settings.downloadDir || defaultDownloadDir(home),
      tools: {
        ytDlp: Boolean(found?.ytDlp),
        ffmpeg: Boolean(found?.ffmpeg),
        ffprobe: Boolean(found?.ffprobe)
      }
    }
  }

  async function analyze(downloadId, params) {
    if (typeof downloadId !== 'string' || !downloadId) {
      throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
    }
    const threshold = numericParam(params, 'threshold', 35, 20, 60)
    const minSilence = numericParam(params, 'minSilence', 0.4, 0.1, 3)
    const state = await store.read()
    const download = state.downloads.find(item => item.id === downloadId)
    const path = download?.file
    const info = download?.status === 'done' && typeof path === 'string' ? await stat(path).catch(() => null) : null
    if (!info?.isFile()) throw new WorkbenchError('The media file was not found.', 404, 'MEDIA_NOT_FOUND')
    const key = `${fileKey(path, info)}\0${threshold}\0${minSilence}`
    if (analyzeCache.has(key)) return analyzeCache.get(key)
    if (analyzeInflight.has(key)) return analyzeInflight.get(key)
    const promise = (async () => {
      const found = await tools()
      if (!found?.ffmpeg) throw new WorkbenchError('ffmpeg was not found.', 409, 'FFMPEG_MISSING')
      const metadata = await probe(path, info, found)
      const video = state.videos[download.bvid]
      const duration = metadata?.duration ?? (Number.isFinite(video?.duration) ? video.duration : 0)
      const result = await runProcess(found.ffmpeg, silenceArgs({ source: path, clean: { threshold, minSilence } }), analyzeTimeout, found.ffmpegDir)
      if (result.timedOut) throw new WorkbenchError('Audio analysis timed out.', 504, 'ANALYZE_TIMEOUT')
      if (result.code !== 0) throw new WorkbenchError('Audio analysis failed.', 500, 'ANALYZE_FAILED')
      return { duration, silences: silenceIntervals(result.stderr, duration).map(([start, end]) => ({ start, end })) }
    })()
    analyzeInflight.set(key, promise)
    try {
      const result = await promise
      analyzeCache.set(key, result)
      return result
    } finally {
      analyzeInflight.delete(key)
    }
  }

  async function removeFile(path, root) {
    if (typeof path !== 'string' || !path) return 'kept'
    let canonicalRoot
    try { canonicalRoot = await realpath(root) }
    catch { canonicalRoot = resolve(root) }
    let canonicalPath
    try { canonicalPath = await realpath(path) }
    catch (error) {
      if (error?.code === 'ENOENT') return 'removed'
      return 'kept'
    }
    const pathFromRoot = relative(canonicalRoot, canonicalPath)
    if (!pathFromRoot || pathFromRoot === '..' || pathFromRoot.startsWith(`..${sep}`) || isAbsolute(pathFromRoot)) {
      return 'outside'
    }
    try {
      await rm(path, { force: true })
      return 'removed'
    } catch (error) {
      return error?.code === 'ENOENT' ? 'removed' : 'kept'
    }
  }

  async function deleteLibrary(selection) {
    const normalized = normalizeSelection(selection)
    const result = { removed: 0, cascade: 0, removedFiles: 0, keptFiles: 0, skipped: [] }
    const filesToRemove = []
    const stillUsed = new Set()
    let root = defaultDownloadDir(home)
    await store.update(async draft => {
      const sourceById = new Map(draft.downloads.map(item => [item.id, item]))
      const renderById = new Map(draft.renders.map(item => [item.id, item]))
      const selectedSources = normalized.items.filter(item => item.kind === 'source')
      const selectedRenders = normalized.items.filter(item => item.kind === 'render')
      const sourceDeletes = new Set()
      const renderDeletes = new Set()
      const cascadeRenders = new Set()
      const skipped = new Set()
      const skip = (item, reason) => {
        const key = `${item.kind}\0${item.id}\0${reason}`
        if (skipped.has(key)) return
        skipped.add(key)
        result.skipped.push({ ...item, reason })
      }

      for (const selected of selectedSources) {
        const item = sourceById.get(selected.id)
        if (!item) {
          skip(selected, 'MISSING')
          continue
        }
        if (ACTIVE.has(item.status)) {
          skip(selected, 'ACTIVE')
          continue
        }
        if (draft.renders.some(render => render.downloadId === item.id && ACTIVE.has(render.status))) {
          skip(selected, 'ACTIVE')
          continue
        }
        sourceDeletes.add(item.id)
        result.removed++
        filesToRemove.push({ kind: 'source', id: item.id, path: item.file })
      }

      for (const sourceId of sourceDeletes) {
        for (const render of draft.renders.filter(item => item.downloadId === sourceId)) {
          if (renderDeletes.has(render.id)) continue
          renderDeletes.add(render.id)
          cascadeRenders.add(render.id)
          result.cascade++
          filesToRemove.push({ kind: 'render', id: render.id, path: render.output })
        }
      }

      for (const selected of selectedRenders) {
        const item = renderById.get(selected.id)
        if (!item) {
          skip(selected, 'MISSING')
          continue
        }
        if (cascadeRenders.has(item.id)) continue
        if (ACTIVE.has(item.status)) {
          skip(selected, 'ACTIVE')
          continue
        }
        renderDeletes.add(item.id)
        result.removed++
        filesToRemove.push({ kind: 'render', id: item.id, path: item.output })
      }

      draft.downloads = draft.downloads.filter(item => !sourceDeletes.has(item.id))
      draft.renders = draft.renders.filter(item => !renderDeletes.has(item.id))
      const removedDownloadIds = sourceDeletes
      const removedRenderIds = renderDeletes
      for (const project of draft.projects) {
        if (Array.isArray(project.downloadIds)) project.downloadIds = project.downloadIds.filter(id => !removedDownloadIds.has(id))
        if (Array.isArray(project.renderIds)) project.renderIds = project.renderIds.filter(id => !removedRenderIds.has(id))
      }
      for (const plan of draft.plans) if (removedRenderIds.has(plan.lastRenderId)) plan.lastRenderId = null
      for (const item of draft.downloads) if (item.file) stillUsed.add(item.file)
      for (const item of draft.renders) if (item.output) stillUsed.add(item.output)
      root = draft.settings.downloadDir || defaultDownloadDir(home)
    })
    if (normalized.files) {
      const handled = new Set()
      for (const file of filesToRemove) {
        if (file.path && handled.has(file.path)) continue
        if (file.path) handled.add(file.path)
        if (file.path && stillUsed.has(file.path)) {
          result.keptFiles++
          continue
        }
        const outcome = await removeFile(file.path, root)
        if (outcome === 'removed') result.removedFiles++
        else {
          result.keptFiles++
          if (outcome === 'outside') result.skipped.push({ kind: file.kind, id: file.id, reason: 'OUTSIDE_ROOT' })
        }
      }
    } else {
      result.keptFiles += filesToRemove.length
    }
    return result
  }

  return {
    list,
    analyze,
    delete: deleteLibrary,
    dispose() {
      disposed = true
      for (const child of running) child.kill?.('SIGTERM')
      probeQueue.splice(0).forEach(job => job.resolve({ code: -1, stdout: '', stderr: '', timedOut: false }))
    }
  }
}
