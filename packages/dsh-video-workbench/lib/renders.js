import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { access, copyFile, mkdir, readdir, rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { defaultDownloadDir } from './downloads.js'
import { WorkbenchError } from './errors.js'

const ACTIVE = new Set(['queued', 'running'])
const RETRYABLE = new Set(['failed', 'cancelled'])
const TYPES = new Set(['clean', 'jump', 'decimate', 'sweep'])
const ACTIONS = new Set(['cancel', 'retry', 'reveal', 'clear'])
const STDOUT_LIMIT = 4 * 1024 * 1024
const STDERR_LIMIT = 1024 * 1024
const SWEEP_SIZE = '480x270'
const SWEEP_RATE = 30
const MIN_TRIM = 0.5
const ASPECTS = new Set(['source', '9:16', '16:9'])
const FITS = new Set(['pad', 'crop'])

export function canvasSize(aspect) {
  return aspect === '9:16' ? { width: 1080, height: 1920 }
    : aspect === '16:9' ? { width: 1920, height: 1080 }
      : null
}

function num(value, digits = 3) {
  const factor = 10 ** digits
  return String(Math.round(value * factor) / factor)
}

function bounded(raw, key, fallback, minimum, maximum, { integer = false } = {}) {
  const value = raw?.[key]
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'number' || !Number.isFinite(value) || (integer && !Number.isInteger(value))) {
    throw new WorkbenchError(`Invalid ${key} for ${raw?.type}.`, 400, 'EFFECT_PARAMS')
  }
  if (value < minimum || value > maximum) throw new WorkbenchError(`Invalid ${key} for ${raw.type}.`, 400, 'EFFECT_PARAMS')
  return value
}

/** Strictly validated effect list; only the known parameters survive, with defaults applied. */
export function normalizeEffects(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 4) throw new WorkbenchError('Choose 1–4 effects.', 400, 'EFFECT_PARAMS')
  const seen = new Set()
  const effects = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new WorkbenchError('Invalid effect.', 400, 'EFFECT_PARAMS')
    if (typeof raw.type !== 'string' || !TYPES.has(raw.type)) throw new WorkbenchError('Unknown effect.', 400, 'EFFECT_UNKNOWN')
    if (seen.has(raw.type)) throw new WorkbenchError('Each effect can be used once.', 400, 'EFFECT_PARAMS')
    seen.add(raw.type)
    if (raw.type === 'clean') {
      effects.push({
        type: 'clean',
        threshold: bounded(raw, 'threshold', 35, 20, 60, { integer: true }),
        minSilence: bounded(raw, 'minSilence', 0.4, 0.1, 3),
        padding: bounded(raw, 'padding', 0.12, 0, 0.5)
      })
    } else if (raw.type === 'jump') {
      const every = bounded(raw, 'every', 3, 1, 10, { integer: true })
      const drop = bounded(raw, 'drop', 0.6, 0.2, 2)
      if (!(drop < every)) throw new WorkbenchError('drop must be shorter than every.', 400, 'EFFECT_PARAMS')
      effects.push({ type: 'jump', every, drop })
    } else if (raw.type === 'decimate') {
      effects.push({ type: 'decimate', fps: bounded(raw, 'fps', 12, 5, 30) })
    } else {
      effects.push({
        type: 'sweep',
        period: bounded(raw, 'period', 4, 2, 12),
        intensity: bounded(raw, 'intensity', 0.55, 0.1, 1),
        slope: bounded(raw, 'slope', 0.78, 0, 2),
        warmth: bounded(raw, 'warmth', 0.85, 0, 1)
      })
    }
  }
  if (seen.has('clean') && seen.has('jump')) throw new WorkbenchError('Clean and jump cannot be combined.', 400, 'EFFECTS_CONFLICT')
  return effects
}

export function effectSummary(effects) {
  return effects.map(effect => effect.type === 'decimate' ? `${num(effect.fps)}fps` : effect.type).join('+')
}

function round3(value) {
  return Math.round(value * 1000) / 1000
}

/**
 * Optional in/out window. Existence is checked at enqueue time; the bounds are
 * only clamped once the real duration is known, so a short probe never rejects.
 */
export function normalizeTrim(value, duration = null, { clamp = duration > 0 } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid trim range.', 400, 'TRIM_INVALID')
  const start = value.start
  const end = value.end
  if (typeof start !== 'number' || !Number.isFinite(start) || typeof end !== 'number' || !Number.isFinite(end)) {
    throw new WorkbenchError('Invalid trim range.', 400, 'TRIM_INVALID')
  }
  if (start < 0 || end < 0) throw new WorkbenchError('Invalid trim range.', 400, 'TRIM_INVALID')
  if (!(end - start >= MIN_TRIM)) throw new WorkbenchError('The trim range is too short.', 400, 'TRIM_INVALID')
  if (!clamp) return { start: round3(start), end: round3(end) }
  const from = Math.min(round3(start), Math.max(0, round3(duration) - MIN_TRIM))
  const to = Math.min(round3(duration), Math.max(from + MIN_TRIM, round3(end)))
  if (!(to > from)) throw new WorkbenchError('The trim range is outside the video.', 400, 'TRIM_INVALID')
  return { start: from, end: to }
}

/** Silence timestamps are relative to the trimmed range once ffmpeg only reads that window. */
export function trimSilences(silences, trim) {
  if (!trim) return silences
  return mergeRanges(silences
    .map(([start, end]) => [Math.max(trim.start, start), Math.min(trim.end, end)])
    .filter(([start, end]) => end - start > 0.001)
    .map(([start, end]) => [start - trim.start, end - trim.start]))
}

function stem(file) {
  return String(file).split(/[/\\]/).pop().replace(/\.[^.]+$/, '') || 'video'
}

export function outputName({ file, effects, id, trim = null, aspect = 'source' }) {
  const suffix = aspect === '9:16' ? '-9x16' : aspect === '16:9' ? '-16x9' : ''
  const name = `${stem(file)}-${effectSummary(effects)}${suffix}${trim ? `-${num(trim.start)}s-${num(trim.end)}s` : ''}-${String(id).replace(/-/g, '').slice(0, 8)}.mp4`
  return name
}

function mergeRanges(ranges) {
  const sorted = ranges.map(range => [...range]).sort((left, right) => left[0] - right[0])
  const merged = []
  for (const range of sorted) {
    const last = merged.at(-1)
    if (last && range[0] <= last[1] + 0.001) last[1] = Math.max(last[1], range[1])
    else merged.push(range)
  }
  return merged
}

/** Silence intervals from ffmpeg's stderr; a start without an end means silence to EOF. */
export function silenceIntervals(stderr, duration) {
  const intervals = []
  let open = null
  for (const line of String(stderr || '').split(/\r?\n/)) {
    const start = /silence_start:\s*(-?(?:\d+\.?\d*|\.\d+))/.exec(line)
    if (start) { open = Math.max(0, Number(start[1])); continue }
    const end = /silence_end:\s*(-?(?:\d+\.?\d*|\.\d+))/.exec(line)
    if (end && open !== null) { intervals.push([open, Math.min(duration, Number(end[1]))]); open = null }
  }
  if (open !== null) intervals.push([open, duration])
  return mergeRanges(intervals.filter(([start, end]) => Number.isFinite(start) && Number.isFinite(end) && end > start))
}

/** Keep ranges around the silence, padded into the silence on both sides so cuts do not pop. */
export function keepRanges(silences, duration, padding = 0.12) {
  if (!(duration > 0)) return []
  const muted = mergeRanges(silences.map(([start, end]) => [Math.max(0, start), Math.min(duration, end)]).filter(([start, end]) => end > start))
  if (!muted.length) return [[0, duration]]
  const keeps = []
  let cursor = 0
  let before = null
  for (const gap of muted) {
    if (gap[0] > cursor) keeps.push({ start: cursor, end: gap[0], before, after: gap })
    cursor = Math.max(cursor, gap[1])
    before = gap
  }
  if (cursor < duration) keeps.push({ start: cursor, end: duration, before, after: null })
  return keeps.map(keep => {
    let start = keep.start
    let end = keep.end
    if (keep.before) {
      const room = Math.max(0, keep.before[1] - keep.before[0])
      start = Math.max(keep.before[0], start - Math.min(padding, room / 2))
    }
    if (keep.after) {
      const room = Math.max(0, keep.after[1] - keep.after[0])
      end = Math.min(keep.after[1], end + Math.min(padding, room / 2))
    }
    return [start, end]
  }).filter(([start, end]) => end - start > 0.02)
}

export function selectExpression(ranges) {
  return ranges.map(([start, end]) => `between(t,${num(start)},${num(end)})`).join('+')
}

function jumpExpression(jump) {
  return `lt(mod(t,${num(jump.every)}),${num(jump.every - jump.drop)})`
}

/** Fixed pipeline: scale → time select → fps → (sweep in the caller) → yuv420p. */
export function renderFilters({ effects, duration, silences = [], trim = null, aspect = 'source', fit = 'pad' }) {
  const window = isWholeRange(trim, duration) ? null : trim
  const span = window ? window.end - window.start : duration
  const clean = effects.find(effect => effect.type === 'clean')
  const jump = effects.find(effect => effect.type === 'jump')
  const decimate = effects.find(effect => effect.type === 'decimate')
  const video = ['scale=trunc(iw/2)*2:trunc(ih/2)*2']
  const audio = []
  let trimmed = false
  if (clean) {
    const ranges = keepRanges(trimSilences(silences, window), span, clean.padding)
    const whole = ranges.length === 1 && ranges[0][0] <= 0.001 && ranges[0][1] >= span - 0.001
    if (ranges.length && !whole) {
      const expression = selectExpression(ranges)
      video.push(`select='${expression}'`, 'setpts=N/FRAME_RATE/TB')
      audio.push(`aselect='${expression}'`, 'asetpts=N/SR/TB')
      trimmed = true
    }
  } else if (jump) {
    const expression = jumpExpression(jump)
    video.push(`select='${expression}'`, 'setpts=N/FRAME_RATE/TB')
    audio.push(`aselect='${expression}'`, 'asetpts=N/SR/TB')
    trimmed = true
  }
  if (decimate) video.push(`fps=${num(decimate.fps)}`)
  const canvas = canvasSize(aspect)
  if (canvas) {
    video.push(fit === 'crop'
      ? `scale=${canvas.width}:${canvas.height}:force_original_aspect_ratio=increase,crop=${canvas.width}:${canvas.height}`
      : `scale=${canvas.width}:${canvas.height}:force_original_aspect_ratio=decrease,pad=${canvas.width}:${canvas.height}:(ow-iw)/2:(oh-ih)/2:color=black`)
  }
  return { video: video.join(','), audio: audio.join(','), trimmed, trim: window }
}

export function probeArgs(source) {
  return ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', source]
}

export function silenceArgs({ source, clean }) {
  const args = [
    '-hide_banner', '-nostats', '-progress', 'pipe:1',
  ]
  if (clean.trim) args.push('-ss', num(clean.trim.start), '-t', num(clean.trim.end - clean.trim.start))
  args.push(
    '-i', source, '-af', `silencedetect=n=-${clean.threshold}dB:d=${num(clean.minSilence)}`,
    '-f', 'null', '-')
  return args
}

/** Rendering a whole clip keeps the stream copy path; a window always re-encodes its audio. */
export function isWholeRange(trim, duration) {
  if (!trim) return true
  return trim.start <= 0.001 && trim.end >= duration - 0.001
}

/** Looping light band, baked once per parameter hash. Values follow the verified real-machine recipe. */
export function sweepLavfi({ period, intensity, slope, warmth }) {
  const phase = `(mod(T,${num(period)})/${num(period)}*1250-330)`
  const offset = `(X-${num(slope)}*(Y-135)-${phase})`
  const shape = `(0.35*exp(-pow((${offset})/52,2))+0.85*exp(-pow((${offset})/8,2)))`
  const red = `255*(${num(intensity)}*${shape})`
  const green = num(0.55 + 0.35 * warmth, 4)
  const blue = num(0.35 + 0.42 * warmth, 4)
  return `color=c=black:s=${SWEEP_SIZE}:r=${SWEEP_RATE}:d=${num(period)},format=gbrp,geq=r='${red}':g='${green}*(${red})':b='${blue}*(${red})'`
}

export function sweepCacheName(sweep) {
  const key = JSON.stringify(['sweep-v1', sweep.period, sweep.intensity, sweep.slope, sweep.warmth])
  return `sweep-${createHash('sha1').update(key).digest('hex').slice(0, 12)}.mp4`
}

export function sweepBakeArgs({ sweep, path }) {
  return [
    '-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', sweepLavfi(sweep),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', path
  ]
}

export function renderCacheKey({ downloadId, source, sourceInfo, effects, trim = null, aspect = 'source', fit = 'pad', silences = [] }) {
  const key = JSON.stringify({
    version: 1,
    downloadId,
    source,
    sourceSize: sourceInfo?.size ?? null,
    sourceMtime: sourceInfo?.mtimeMs ?? null,
    effects,
    trim,
    aspect,
    fit,
    silences
  })
  return createHash('sha256').update(key).digest('hex')
}

export function renderCacheName(key) {
  return `render-${String(key).slice(0, 48)}.mp4`
}

function even(value) {
  return Math.max(2, Math.floor(value / 2) * 2)
}

export function renderArgs({ source, output, filters, sweep, sweepPath, width, height }) {
  const args = ['-n', '-hide_banner', '-loglevel', 'error']
  if (filters.trim) args.push('-ss', num(filters.trim.start), '-t', num(filters.trim.end - filters.trim.start))
  args.push('-i', source)
  if (sweep) args.push('-stream_loop', '-1', '-i', sweepPath)
  args.push('-progress', 'pipe:1', '-nostats')
  if (sweep) {
    const graph = [
      `[0:v]${filters.video},format=gbrp[b]`,
      `[1:v]scale=${even(width)}:${even(height)}:flags=bicubic,format=gbrp[sw]`,
      '[b][sw]blend=all_mode=screen:shortest=1,format=yuv420p[v]'
    ].join(';')
    args.push('-filter_complex', graph, '-map', '[v]')
  } else {
    args.push('-vf', `${filters.video},format=yuv420p`, '-map', '0:v:0')
  }
  args.push('-map', '0:a?')
  if (filters.trimmed) args.push('-af', filters.audio, '-c:a', 'aac', '-b:a', '192k')
  else args.push('-c:a', 'copy')
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-g', '30', '-movflags', '+faststart', output)
  return args
}

function parseProgress(line) {
  const text = String(line).trim()
  const index = text.indexOf('=')
  if (index <= 0) return null
  const key = text.slice(0, index)
  const value = text.slice(index + 1)
  if (key === 'out_time_us' || key === 'out_time_ms') {
    const microseconds = Number(value)
    return Number.isFinite(microseconds) ? { microseconds } : null
  }
  if (key === 'speed') return value.trim() ? { speed: value.trim() } : null
  return null
}

function tail(text, limit = 300) {
  const lines = String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  return (lines.at(-1) || '').replace(/\s+/g, ' ').slice(0, limit)
}

async function exists(path) {
  try { await access(path); return true } catch { return false }
}

function parseProbe(text) {
  const info = JSON.parse(text)
  const stream = Array.isArray(info?.streams) ? info.streams.find(item => item?.codec_type === 'video') : null
  return {
    duration: Number(info?.format?.duration),
    width: Number(stream?.width) || 0,
    height: Number(stream?.height) || 0
  }
}

export function createRenders({ store, downloads, tools, config = {} }) {
  const clock = config.clock || Date.now
  const platform = config.platform || process.platform
  const spawnImpl = config.spawnImpl || spawn
  const logger = config.logger
  const home = config.home || homedir()
  const env = config.env || process.env
  const cacheDir = config.cacheDir || join(env.DSH_HOME || join(home, '.dsh'), 'video-workbench', 'cache')
  const cacheMaxBytes = config.cacheMaxBytes ?? 512 * 1024 * 1024
  const cacheMaxFiles = config.cacheMaxFiles ?? 60
  const live = new Map()
  let running = null
  let current = null
  let disposed = false
  let recovered = false

  async function recover() {
    if (recovered) return
    recovered = true
    const state = await store.read()
    if (!state.renders.some(item => ACTIVE.has(item.status))) return
    const interrupted = state.renders.filter(item => ACTIVE.has(item.status)).map(item => item.id)
    await store.update(draft => {
      for (const item of draft.renders) {
        if (ACTIVE.has(item.status)) Object.assign(item, { status: 'failed', error: 'INTERRUPTED', message: 'The render was interrupted.', finishedAt: clock() })
      }
      for (const plan of draft.plans) if (interrupted.includes(plan.lastRenderId)) plan.lastRenderId = null
    })
  }

  async function list(state) {
    const source = state ? state.renders : (await store.read()).renders
    return [...source].reverse().map(item => ({
      ...item,
      progress: item.status === 'done' ? 100 : live.get(item.id) ?? item.progress ?? 0
    }))
  }

  async function change(id, patch) {
    await store.update(draft => {
      const item = draft.renders.find(entry => entry.id === id)
      if (item) Object.assign(item, patch)
    })
  }

  /** Claims a queued render; a cancel that lands during setup must win, not be overwritten. */
  async function start(id, patch) {
    let attempt = 0
    await store.update(draft => {
      const item = draft.renders.find(entry => entry.id === id)
      if (!item || item.status !== 'queued') return
      item.attempt = (item.attempt || 0) + 1
      attempt = item.attempt
      Object.assign(item, patch)
    })
    return attempt
  }

  /** `attempt` guards against a cancelled child writing into the attempt that replaced it. */
  async function fail(id, code, message, attempt = null) {
    const latest = (await store.read()).renders.find(item => item.id === id)
    // A retry or cancel may have re-armed this id while the old child was
    // unwinding; only the owner of the current state may report a failure.
    if (attempt === null ? latest?.status !== 'queued' : (latest?.attempt !== attempt || latest.status !== 'running')) return
    if (code === 'RENDER_FAILED' || code === 'PROBE_FAILED' || code === 'INTERRUPTED') {
      logger?.warn?.('video-workbench: render failed; id=%s code=%s', id, code)
    }
    await change(id, { status: 'failed', error: code, message: message ? String(message).slice(0, 300) : undefined, finishedAt: clock() })
    await releasePlan(id)
  }

  /** A plan must not point at a render that produced no file, or it reads as up to date. */
  async function releasePlan(id) {
    await store.update(draft => {
      for (const plan of draft.plans) if (plan.lastRenderId === id) plan.lastRenderId = null
    })
  }

  async function stopped(id, attempt) {
    const latest = (await store.read()).renders.find(item => item.id === id)
    return !latest || latest.attempt !== attempt || latest.status !== 'running'
  }

  function execute({ command, args, id, ffmpegDir, onLine, env: extra = {} }) {
    return new Promise(resolve => {
      let child
      try {
        child = spawnImpl(command, args, {
          env: { ...env, ...extra, PATH: [ffmpegDir, dirname(command), env.PATH || process.env.PATH].filter(Boolean).join(delimiter) },
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true
        })
      } catch (error) { resolve({ code: -1, stdout: '', stderr: '', error }); return }
      current = { id, child }
      let settled = false
      let stdout = ''
      let stderr = ''
      let outBuffer = ''
      let errBuffer = ''
      const finish = result => {
        if (settled) return
        settled = true
        if (current?.child === child) current = null
        resolve(result)
      }
      const drain = (chunk, buffer, limit, consume) => {
        const text = buffer + chunk.toString('utf8')
        const lines = text.split('\n')
        const rest = lines.pop()
        for (const line of lines) consume(line.replace(/\r$/, ''))
        return rest.slice(-limit)
      }
      child.stdout?.on('data', chunk => {
        outBuffer = drain(chunk, outBuffer, STDOUT_LIMIT, line => {
          stdout = (stdout + line + '\n').slice(-STDOUT_LIMIT)
          onLine?.(line)
        })
      })
      child.stderr?.on('data', chunk => {
        errBuffer = drain(chunk, errBuffer, STDERR_LIMIT, line => {
          stderr = (stderr + line + '\n').slice(-STDERR_LIMIT)
        })
      })
      child.on('error', error => finish({ code: -1, stdout, stderr, error }))
      child.on('close', code => {
        if (outBuffer) {
          stdout = (stdout + outBuffer).slice(-STDOUT_LIMIT)
          onLine?.(outBuffer)
          outBuffer = ''
        }
        if (errBuffer) {
          stderr = (stderr + errBuffer).slice(-STDERR_LIMIT)
          errBuffer = ''
        }
        finish({ code, stdout, stderr })
      })
    })
  }

  function pump() {
    if (running || disposed) return
    running = (async () => {
      while (!disposed) {
        const state = await store.read()
        const next = state.renders.find(item => item.status === 'queued')
        if (!next) return
        await runOne(next.id, next.downloadId)
      }
    })().catch(error => logger?.warn?.('video-workbench: render queue stopped: %s', error?.message || error))
      .finally(() => {
        running = null
        // A retry can land in the gap between the last read and this reset.
        void store.read()
          .then(state => { if (!disposed && state.renders.some(item => item.status === 'queued')) pump() })
          .catch(() => {})
      })
  }

  async function ensureSweep(sweep, found, id) {
    await mkdir(cacheDir, { recursive: true })
    const path = join(cacheDir, sweepCacheName(sweep))
    const cached = await stat(path).catch(() => null)
    if (cached?.isFile() && cached.size > 0) return path
    const result = await execute({ command: found.ffmpeg, args: sweepBakeArgs({ sweep, path }), id, ffmpegDir: found.ffmpegDir })
    if (result.code !== 0) {
      await rm(path, { force: true }).catch(() => {})
      throw Object.assign(new Error('The light band could not be prepared.'), { detail: tail(result.stderr) })
    }
    return path
  }

  async function pruneRenderCache() {
    const entries = await readdir(cacheDir, { withFileTypes: true }).catch(() => [])
    const files = []
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.startsWith('render-') || !entry.name.endsWith('.mp4')) continue
      const path = join(cacheDir, entry.name)
      const info = await stat(path).catch(() => null)
      if (info?.isFile()) files.push({ path, size: info.size, mtimeMs: info.mtimeMs })
    }
    files.sort((left, right) => right.mtimeMs - left.mtimeMs)
    let bytes = 0
    for (const [index, file] of files.entries()) {
      if (index >= cacheMaxFiles || bytes + file.size > cacheMaxBytes) await rm(file.path, { force: true }).catch(() => {})
      else bytes += file.size
    }
  }

  async function freeOutput(base) {
    if (!(await exists(base))) return base
    const stem = base.replace(/\.mp4$/, '')
    for (let index = 2; index <= 99; index++) {
      const candidate = `${stem}-${index}.mp4`
      if (!(await exists(candidate))) return candidate
    }
    throw new WorkbenchError('Too many files share this name.', 409, 'OUTPUT_CONFLICT')
  }

  /**
   * Removes the half-written file a cancelled attempt leaves behind. Guarded by
   * attempt so a retry that already picked the same name is never touched.
   */
  async function discard(path, id, attempt) {
    const latest = (await store.read()).renders.find(item => item.id === id)
    if (latest?.attempt !== attempt || latest.status !== 'cancelled') return
    await rm(path, { force: true }).catch(() => {})
  }

  async function runOne(id, downloadId) {
    try {
      const state = await store.read()
      const render = state.renders.find(item => item.id === id)
      if (!render || render.status !== 'queued') return
      const download = state.downloads.find(item => item.id === downloadId)
      if (!download) return fail(id, 'DOWNLOAD_NOT_FOUND', 'The download no longer exists.')
      if (download.status !== 'done' || !download.file) return fail(id, 'DOWNLOAD_NOT_READY', 'The download is not ready yet.')
      const found = await tools()
      if (!found.ffmpeg) return fail(id, 'FFMPEG_MISSING', 'ffmpeg was not found.')
      if (!found.ffprobe) return fail(id, 'FFPROBE_MISSING', 'ffprobe was not found.')
      const source = download.file
      const directory = state.settings.downloadDir || defaultDownloadDir(home)
      const outputDir = join(directory, '剪辑')
      try { await mkdir(outputDir, { recursive: true }) }
      catch { return fail(id, 'OUTPUT_DIR_UNAVAILABLE', 'The output folder is not writable.') }
      let output = join(outputDir, outputName({ file: source, effects: render.effects, id, trim: render.trim || null, aspect: render.aspect || 'source' }))
      try { output = await freeOutput(output) }
      catch (error) { return fail(id, error.code || 'OUTPUT_CONFLICT', error.message) }
      const info = await stat(source).catch(() => null)
      if (!info?.isFile()) return fail(id, 'FILE_MISSING', 'The downloaded file was moved or deleted.')
      const attempt = await start(id, { status: 'running', startedAt: clock(), source, output, progress: 0, error: undefined, message: undefined })
      if (!attempt) return
      if (disposed) return

      const probe = await execute({ command: found.ffprobe, args: probeArgs(source), id, ffmpegDir: found.ffmpegDir })
      if (await stopped(id, attempt)) return discard(output, id, attempt)
      if (probe.code !== 0) return fail(id, 'PROBE_FAILED', tail(probe.stderr) || probe.error?.message, attempt)
      let probed
      try { probed = parseProbe(probe.stdout) }
      catch { return fail(id, 'PROBE_FAILED', 'The video metadata was unreadable.', attempt) }
      if (!(probed.duration > 0)) return fail(id, 'PROBE_FAILED', 'The video duration was unavailable.', attempt)

      let trim = null
      try { trim = render.trim ? normalizeTrim(render.trim, probed.duration) : null }
      catch (error) { return fail(id, error.code || 'TRIM_INVALID', error.message, attempt) }
      const window = isWholeRange(trim, probed.duration) ? null : trim
      const span = window ? window.end - window.start : probed.duration

      const sweep = render.effects.find(effect => effect.type === 'sweep')
      let sweepPath = null
      if (sweep) {
        try { sweepPath = await ensureSweep(sweep, found, id) }
        catch (error) { return fail(id, 'RENDER_FAILED', error.detail || error.message, attempt) }
        if (await stopped(id, attempt)) return discard(output, id, attempt)
      }

      const clean = render.effects.find(effect => effect.type === 'clean')
      let silences = []
      let phase = clean ? 'silence' : 'render'
      let lastPercent = -1
      let lastSpeed = null
      const publish = percent => {
        live.set(id, percent)
        if (percent === lastPercent) return
        lastPercent = percent
        void change(id, { progress: percent, ...(lastSpeed ? { message: lastSpeed } : {}) }).catch(() => {})
      }
      const onLine = line => {
        const parsed = parseProgress(line)
        if (!parsed) return
        if (parsed.speed) { lastSpeed = parsed.speed; return }
        const fraction = Math.min(1, Math.max(0, parsed.microseconds / 1e6 / span))
        const percent = phase === 'silence' ? Math.round(fraction * 10)
          : phase === 'clean' ? 10 + Math.round(fraction * 90)
            : Math.round(fraction * 99)
        publish(Math.min(99, percent))
      }

      if (clean) {
        const result = await execute({ command: found.ffmpeg, args: silenceArgs({ source, clean: { ...clean, trim: window } }), id, ffmpegDir: found.ffmpegDir, onLine })
        if (await stopped(id, attempt)) return discard(output, id, attempt)
        if (result.code !== 0) return fail(id, 'RENDER_FAILED', tail(result.stderr), attempt)
        silences = silenceIntervals(result.stderr, span)
        phase = 'clean'
      }

      const filters = renderFilters({ effects: render.effects, duration: probed.duration, silences, trim: window, aspect: render.aspect || 'source', fit: render.fit || 'pad' })
      if (sweep && (!probed.width || !probed.height)) return fail(id, 'PROBE_FAILED', 'The video size was unavailable.', attempt)
      const canvas = canvasSize(render.aspect || 'source')
      const cachePath = join(cacheDir, renderCacheName(renderCacheKey({
        downloadId,
        source,
        sourceInfo: info,
        effects: render.effects,
        trim: window,
        aspect: render.aspect || 'source',
        fit: render.fit || 'pad',
        silences
      })))
      const cached = await stat(cachePath).catch(() => null)
      if (cached?.isFile() && cached.size > 0) {
        try {
          await copyFile(cachePath, output)
          const finished = await execute({ command: found.ffprobe, args: probeArgs(output), id, ffmpegDir: found.ffmpegDir })
          let length = window ? window.end - window.start : probed.duration
          if (finished.code === 0) {
            try {
              const measured = parseProbe(finished.stdout).duration
              if (measured > 0) length = measured
            } catch {}
          }
          if (await stopped(id, attempt)) return discard(output, id, attempt)
          await change(id, { status: 'done', progress: 100, duration: length, finishedAt: clock(), message: 'cache' })
          await store.update(draft => {
            const plan = render.planId && draft.plans.find(item => item.id === render.planId)
            if (plan) plan.lastRenderId = id
          })
          await pruneRenderCache()
          return
        } catch (error) {
          await rm(cachePath, { force: true }).catch(() => {})
          logger?.warn?.('video-workbench: render cache was unusable; rebuilding: %s', error?.message || error)
        }
      }
      const outcome = await execute({
        command: found.ffmpeg, id, ffmpegDir: found.ffmpegDir, onLine,
        args: renderArgs({ source, output, filters, sweep, sweepPath, width: canvas?.width || probed.width, height: canvas?.height || probed.height })
      })
      const latest = (await store.read()).renders.find(item => item.id === id)
      // A cancel followed by a retry can re-queue this id while the old child is
      // still winding down. Only the attempt that still owns 'running' may finish.
      if (latest?.attempt !== attempt || latest.status !== 'running') {
        if (latest?.status === 'cancelled') await discard(output, id, attempt)
        return
      }
      if (outcome.code === 0) {
        const finished = await execute({ command: found.ffprobe, args: probeArgs(output), id, ffmpegDir: found.ffmpegDir })
        let length = window ? window.end - window.start : probed.duration
        if (finished.code === 0) {
          try {
            const measured = parseProbe(finished.stdout).duration
            if (measured > 0) length = measured
          } catch {}
        }
        // Probing the output takes time; a cancel that lands meanwhile still wins.
        if (await stopped(id, attempt)) return discard(output, id, attempt)
        await mkdir(cacheDir, { recursive: true }).catch(() => {})
        await copyFile(output, cachePath).catch(() => {})
        await pruneRenderCache()
        await change(id, { status: 'done', progress: 100, duration: length, finishedAt: clock(), message: lastSpeed || undefined })
        await store.update(draft => {
          const plan = render.planId && draft.plans.find(item => item.id === render.planId)
          if (plan) plan.lastRenderId = id
        })
        return
      }
      return fail(id, 'RENDER_FAILED', tail(outcome.stderr) || outcome.error?.message, attempt)
    } catch (error) {
      logger?.warn?.('video-workbench: render crashed; id=%s message=%s', id, error?.message || error)
      await fail(id, 'RENDER_FAILED', error?.message).catch(() => {})
    } finally {
      live.delete(id)
    }
  }

  async function enqueue(body) {
    await recover()
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkbenchError('Invalid render request.', 400, 'RENDER_INVALID')
    const downloadId = body.downloadId
    if (typeof downloadId !== 'string' || !downloadId) throw new WorkbenchError('A download id is required.', 404, 'DOWNLOAD_NOT_FOUND')
    const state = await store.read()
    const download = state.downloads.find(item => item.id === downloadId)
    if (!download) throw new WorkbenchError('The download no longer exists.', 404, 'DOWNLOAD_NOT_FOUND')
    if (download.status !== 'done' || !download.file) throw new WorkbenchError('The download is not ready yet.', 409, 'DOWNLOAD_NOT_READY')
    const effects = body.planId && Array.isArray(body.effects) && body.effects.length === 0
      ? []
      : normalizeEffects(body.effects)
    const trim = body.trim === undefined || body.trim === null ? null : normalizeTrim(body.trim)
    const aspect = body.aspect === undefined ? 'source' : body.aspect
    const fit = body.fit === undefined ? 'pad' : body.fit
    if (!ASPECTS.has(aspect) || !FITS.has(fit)) throw new WorkbenchError('Invalid render request.', 400, 'RENDER_INVALID')
    const projectId = body.projectId === undefined || body.projectId === null ? null : typeof body.projectId === 'string' ? body.projectId : (() => { throw new WorkbenchError('Invalid render request.', 400, 'RENDER_INVALID') })()
    const planId = body.planId === undefined || body.planId === null ? null : typeof body.planId === 'string' ? body.planId : (() => { throw new WorkbenchError('Invalid render request.', 400, 'RENDER_INVALID') })()
    const id = randomUUID()
    const directory = state.settings.downloadDir || defaultDownloadDir(home)
    const item = {
      id,
      downloadId,
      title: download.title || stem(download.file),
      effects,
      aspect,
      fit,
      ...(projectId ? { projectId } : {}),
      ...(planId ? { planId } : {}),
      ...(trim ? { trim } : {}),
      status: 'queued',
      progress: 0,
      source: download.file,
      output: join(directory, '剪辑', outputName({ file: download.file, effects, id, trim, aspect })),
      createdAt: clock()
    }
    await store.update(draft => {
      draft.renders.push(item)
      if (projectId) {
        const project = draft.projects.find(entry => entry.id === projectId)
        if (project) project.renderIds = [...new Set([...(project.renderIds || []), id])]
      }
    })
    pump()
    return item
  }

  async function action({ id, action: name } = {}) {
    if (!ACTIONS.has(name)) throw new WorkbenchError('Unknown render action.', 404, 'NOT_FOUND')
    if (name === 'clear') {
      await store.update(draft => {
        const kept = new Set(draft.renders.filter(item => ACTIVE.has(item.status)).map(item => item.id))
        draft.renders = draft.renders.filter(item => kept.has(item.id))
        for (const plan of draft.plans) if (plan.lastRenderId && !kept.has(plan.lastRenderId)) plan.lastRenderId = null
      })
      return list()
    }
    if (typeof id !== 'string' || !id) throw new WorkbenchError('A render id is required.', 400, 'RENDER_NOT_FOUND')
    const item = (await store.read()).renders.find(entry => entry.id === id)
    if (!item) throw new WorkbenchError('The render no longer exists.', 404, 'RENDER_NOT_FOUND')
    if (name === 'cancel') {
      if (!ACTIVE.has(item.status)) return list()
      await change(id, { status: 'cancelled', finishedAt: clock(), message: undefined })
      await releasePlan(id)
      if (current?.id === id) current.child.kill('SIGTERM')
      return list()
    }
    if (name === 'retry') {
      if (!RETRYABLE.has(item.status)) return list()
      if (current?.id === id) current.child.kill('SIGTERM')
      await change(id, { status: 'queued', progress: 0, error: undefined, message: undefined, startedAt: undefined, finishedAt: undefined })
      pump()
      return list()
    }
    if (item.status !== 'done' || !item.output) throw new WorkbenchError('The file is not available.', 409, 'FILE_MISSING')
    const info = await stat(item.output).catch(() => null)
    if (!info?.isFile()) throw new WorkbenchError('The file was moved or deleted.', 409, 'FILE_MISSING')
    const [command, args] = platform === 'darwin' ? ['open', ['-R', item.output]]
      : platform === 'win32' ? ['explorer.exe', ['/select,', item.output]]
        : ['xdg-open', [dirname(item.output)]]
    const child = spawnImpl(command, args, { stdio: 'ignore', detached: true, windowsHide: true })
    child.on?.('error', error => logger?.warn?.('video-workbench: render reveal failed: %s', error?.message || error))
    child.unref?.()
    return list()
  }

  return {
    list,
    enqueue,
    action,
    recover,
    dispose() {
      disposed = true
      current?.child.kill('SIGTERM')
    }
  }
}
