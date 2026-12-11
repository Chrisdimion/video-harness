import { Worker } from 'node:worker_threads'

export const PINIA_MARKER = 'window.__pinia='
export const PAGE_TIMEOUT_MS = 20_000
export const DECODE_CONFLICT = 'PAGE_CONFLICT'
export const DECODE_FAILED = 'PAGE_DECODE_FAILED'

const WORKER_SOURCE = `
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parentPort, workerData } = require('node:worker_threads')
const vm = require('node:vm')
try {
  const payload = { window: Object.create(null) }
  const code = workerData.code
  const context = vm.createContext(payload, { codeGeneration: { strings: false, wasm: false } })
  vm.runInContext('window.__pinia=' + code, context, { timeout: 2000 })
  const store = payload.window.__pinia
  const response = store?.searchResponse
  const all = response?.searchAllResponse
  if (!all || typeof all !== 'object') parentPort.postMessage({ ok: false })
  else parentPort.postMessage({ ok: true, value: { result: all.result, numPages: all.numPages, numResults: all.numResults } })
} catch (error) {
  parentPort.postMessage({ ok: false, message: String(error?.message || error) })
}
`

/** Extract the SSR payload source without trusting anything else on the page. */
export function extractPiniaSource(html) {
  if (typeof html !== 'string') return null
  const mark = html.indexOf(PINIA_MARKER)
  if (mark < 0) return null
  const start = mark + PINIA_MARKER.length
  const end = html.indexOf('</script>', start)
  if (end < 0) return null
  const code = html.slice(start, end).trim().replace(/;\s*$/, '')
  return code && code !== 'null' ? code : null
}

/** Decode real values through an isolated VM so the page's packed references resolve correctly. */
export function decodePinia(code) {
  const promise = new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_SOURCE, { eval: true, workerData: { code }, resourceLimits: { maxOldGenerationSizeMb: 64 } })
    const timer = setTimeout(() => { worker.terminate(); reject(new Error('decode timed out')) }, 5000)
    worker.once('message', message => {
      clearTimeout(timer)
      worker.terminate()
      if (message.ok) resolve(message.value)
      else reject(new Error(message.message || 'no payload'))
    })
    worker.once('error', error => { clearTimeout(timer); reject(error) })
  })
  return promise
}

/** Map one group row onto the same shape the WBI endpoint returns. */
export function pageVideo(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.bvid !== 'string') return null
  return {
    ...raw,
    play: raw.play,
    favorites: raw.favorites,
    review: raw.review,
    video_review: raw.video_review ?? raw.danmaku
  }
}
