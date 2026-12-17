import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { access, mkdtemp, readFile, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { WorkbenchError } from './errors.js'
import { locate } from './tools.js'

export const MODEL_ENV = 'DSH_WHISPER_MODEL'
/** Preferred first: multilingual turbo models are fast on Apple silicon and accurate for Mandarin dialogue. */
export const MODEL_FILES = ['ggml-large-v3-turbo-q5_0.bin', 'ggml-large-v3-turbo.bin', 'ggml-large-v3-turbo-q8_0.bin', 'ggml-large-v3.bin', 'ggml-medium.bin', 'ggml-small.bin', 'ggml-base.bin']
const PROMPT = '以下是普通话的句子，使用简体中文。'
const MAX_SEGMENTS = 4000
const SEGMENT_CHARS = 300
const HALLUCINATIONS = [/字幕由.*(提供|制作)/, /amara\.org/i, /请不吝点赞/, /(点赞|订阅|转发|打赏).*(支持|栏目)/, /^(谢谢(大家)?(观看|收看)|感谢(您的)?(观看|收看))[。！!]*$/, /^优优独播剧场/, /^明镜与点点/]

/** Whisper runs well past real time on Apple silicon; the floor covers model loading, the cap bounds very long videos. */
export function asrTimeout(durationSeconds) {
  const seconds = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 600
  return Math.min(15 * 60_000, 60_000 + Math.round(seconds * 500))
}

export function modelCandidates({ configured, env = process.env, home = homedir() } = {}) {
  const directories = [join(home, '.cache', 'whisper'), join(home, '.cache', 'whisper.cpp'), '/opt/homebrew/share/whisper-cpp', '/usr/local/share/whisper-cpp']
  return [...new Set([configured, env[MODEL_ENV], ...directories.flatMap(directory => MODEL_FILES.map(file => join(directory, file)))].filter(value => typeof value === 'string' && value.trim()))]
}

/** whisper-cli (whisper.cpp) plus a ggml model; either missing means ASR is unavailable rather than an error. */
export async function locateWhisper(options = {}) {
  const { accessImpl = access } = options
  const cli = await locate('whisper-cli', options) || await locate('whisper-cpp', options)
  let model = null
  for (const candidate of modelCandidates(options)) {
    try { await accessImpl(candidate, constants.R_OK); model = candidate; break } catch {}
  }
  return { cli, model }
}

export function createWhisperLocator(options = {}) {
  let cached = null
  return async function whisper(force = false) {
    if (!force && cached && Date.now() - cached.at < 60_000) return cached.value
    const value = await locateWhisper(options)
    cached = { at: Date.now(), value }
    return value
  }
}

export function audioArgs(file, wav) {
  return ['-nostdin', '-v', 'error', '-y', '-i', file, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]
}

export function whisperArgs({ model, wav, output, threads = 4, language = 'zh', prompt = PROMPT }) {
  const args = ['-m', model, '-l', language, '-t', String(threads), '-f', wav, '-oj', '-of', output, '-np']
  if (prompt) args.push('--prompt', prompt)
  return args
}

export function hallucination(text) {
  return HALLUCINATIONS.some(pattern => pattern.test(text))
}

/** whisper.cpp JSON: `transcription[].offsets` in milliseconds. Known silence hallucinations and repeats are dropped. */
export function whisperLines(body) {
  const segments = Array.isArray(body?.transcription) ? body.transcription.slice(0, MAX_SEGMENTS) : []
  const lines = []
  for (const segment of segments) {
    const from = Number(segment?.offsets?.from)
    const to = Number(segment?.offsets?.to)
    const content = typeof segment?.text === 'string' ? segment.text.replace(/\s+/g, ' ').trim().slice(0, SEGMENT_CHARS) : ''
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || !content || hallucination(content)) continue
    if (lines.at(-1)?.content === content) { lines.at(-1).to = to / 1000; continue }
    lines.push({ from: from / 1000, to: to / 1000, content })
  }
  return lines
}

export function runTool(spawnImpl, command, args, signal, { stdout = false } = {}) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return }
    let child
    try { child = spawnImpl(command, args, { stdio: ['ignore', stdout ? 'pipe' : 'ignore', 'pipe'], windowsHide: true }) }
    catch { reject(new WorkbenchError('A local tool could not start.', 502, 'ASR_FAILED')); return }
    let stderr = ''
    let output = ''
    child.stderr?.on('data', chunk => { stderr = (stderr + chunk).slice(-2000) })
    if (stdout) child.stdout?.on('data', chunk => { if (output.length < 1_000_000) output += chunk })
    const stop = () => child.kill('SIGTERM')
    signal.addEventListener('abort', stop, { once: true })
    child.on('error', () => { signal.removeEventListener('abort', stop); reject(new WorkbenchError('A local tool could not start.', 502, 'ASR_FAILED')) })
    child.on('close', code => {
      signal.removeEventListener('abort', stop)
      if (signal.aborted) reject(signal.reason)
      else if (code === 0) resolve(output)
      else reject(Object.assign(new WorkbenchError('A local tool failed.', 502, 'ASR_FAILED'), { detail: stderr.trim().split('\n').at(-1) || '' }))
    })
  })
}

/**
 * Local speech-to-text for an already downloaded file: ffmpeg extracts 16 kHz mono PCM, whisper.cpp writes JSON
 * segments. The temporary directory is always removed; aborting kills the running child.
 */
export async function transcribeFile({ file, ffmpeg, cli, model, spawnImpl = spawn, signal, scratch = tmpdir(), language = 'zh', prompt = PROMPT }) {
  if (!file || !ffmpeg || !cli || !model) throw new WorkbenchError('Local transcription is not set up.', 503, 'ASR_UNAVAILABLE')
  const directory = await mkdtemp(join(scratch, 'vwb-asr-'))
  try {
    const wav = join(directory, 'audio.wav')
    const output = join(directory, 'transcript')
    await runTool(spawnImpl, ffmpeg, audioArgs(file, wav), signal)
    await runTool(spawnImpl, cli, whisperArgs({ model, wav, output, language, prompt }), signal)
    let body
    try { body = JSON.parse(await readFile(`${output}.json`, 'utf8')) }
    catch { throw new WorkbenchError('The transcriber wrote no result.', 502, 'ASR_FAILED') }
    const lines = whisperLines(body)
    if (!lines.length) throw new WorkbenchError('No speech was recognized.', 422, 'ASR_EMPTY')
    return { lines, model: model.split(/[\\/]/).pop() }
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => {})
  }
}
