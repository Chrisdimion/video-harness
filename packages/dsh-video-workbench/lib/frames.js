import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WorkbenchError } from './errors.js'
import { runTool } from './asr.js'

export const FRAME_COUNT = 4
export const FRAMES_TIMEOUT_MS = 90_000
const SCENE_THRESHOLD = 0.3
/** Scene detection decodes the whole file, so long videos fall back to evenly spaced samples. */
const SCENE_MAX_SECONDS = 600
const SETTLE_SECONDS = 0.4
const FRAME_WIDTH = 512
const MAX_FRAME_BYTES = 400_000

export function sceneArgs(file) {
  return ['-nostdin', '-v', 'error', '-i', file, '-an', '-sn', '-vf', `scale=320:-2,select='gt(scene,${SCENE_THRESHOLD})',metadata=print:file=-`, '-f', 'null', '-']
}

export function frameArgs(file, seconds, output) {
  return ['-nostdin', '-v', 'error', '-y', '-ss', seconds.toFixed(2), '-i', file, '-frames:v', '1', '-vf', `scale=${FRAME_WIDTH}:-2`, '-q:v', '5', output]
}

/** `metadata=print` emits `frame:… pts_time:T` followed by `lavfi.scene_score=S`. */
export function sceneCuts(output) {
  const cuts = []
  let time = null
  for (const line of String(output).split('\n')) {
    const stamp = line.match(/pts_time:([\d.]+)/)
    if (stamp) { time = Number(stamp[1]); continue }
    const score = line.match(/lavfi\.scene_score=([\d.]+)/)
    if (score && Number.isFinite(time)) { cuts.push({ t: time, score: Number(score[1]) }); time = null }
  }
  return cuts
}

/** One frame per equal slice of the video: the strongest cut inside the slice (just after it settles), else the slice middle. */
export function frameTimes(cuts, duration, count = FRAME_COUNT) {
  if (!(duration > 0)) return []
  const slots = Math.max(1, Math.min(count, Math.floor(duration / 2) || 1))
  const width = duration / slots
  const last = Math.max(0, duration - 0.5)
  const times = []
  for (let slot = 0; slot < slots; slot += 1) {
    const start = slot * width
    const end = start + width
    const best = cuts.filter(cut => cut.t >= start && cut.t < end).sort((left, right) => right.score - left.score)[0]
    const time = best ? Math.min(best.t + SETTLE_SECONDS, end - 0.05) : start + width / 2
    times.push(Math.round(Math.min(last, Math.max(0, time)) * 100) / 100)
  }
  return [...new Set(times)]
}

/** JPEG keyframes from a downloaded file; the scratch directory is always removed. */
export async function extractFrames({ file, ffmpeg, duration, spawnImpl = spawn, signal, scratch = tmpdir(), count = FRAME_COUNT }) {
  if (!file || !ffmpeg) throw new WorkbenchError('Frames need ffmpeg and a downloaded file.', 503, 'FRAMES_UNAVAILABLE')
  let cuts = []
  if (duration > 0 && duration <= SCENE_MAX_SECONDS) {
    try { cuts = sceneCuts(await runTool(spawnImpl, ffmpeg, sceneArgs(file), signal, { stdout: true })) }
    catch (error) { if (signal.aborted) throw error }
  }
  const directory = await mkdtemp(join(scratch, 'vwb-frames-'))
  try {
    const frames = []
    for (const [index, seconds] of frameTimes(cuts, duration, count).entries()) {
      const output = join(directory, `frame-${index}.jpg`)
      try { await runTool(spawnImpl, ffmpeg, frameArgs(file, seconds, output), signal) }
      catch (error) { if (signal.aborted) throw error; continue }
      const data = await readFile(output).catch(() => null)
      if (data?.length && data.length <= MAX_FRAME_BYTES) frames.push({ t: seconds, data: new Uint8Array(data), mediaType: 'image/jpeg' })
    }
    if (!frames.length) throw new WorkbenchError('No frames could be read.', 502, 'FRAMES_FAILED')
    return { frames, scenes: cuts.length }
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => {})
  }
}
