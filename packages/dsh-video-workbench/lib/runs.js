import { randomUUID } from 'node:crypto'
import { WorkbenchError } from './errors.js'
import { applyScan, scanWatch } from './radar.js'

const RUN_TIMEOUT_MS = 10 * 60 * 1000

export function politePause(ranges = { search: [700, 1300], fans: [250, 550], stats: [300, 700] }) {
  return (kind, signal) => new Promise((resolve, reject) => {
    const [low, high] = ranges[kind] || [300, 600]
    const timer = setTimeout(done, low + Math.random() * (high - low))
    function done() { signal?.removeEventListener('abort', abort); resolve() }
    function abort() { clearTimeout(timer); reject(signal.reason) }
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
  })
}

/** One scan at a time keeps traffic to Bilibili low; repeated requests for a queued watch are ignored. */
export function createRunner({ store, bili, clock = Date.now, pause = politePause(), logger, scan = scanWatch }) {
  const queue = []
  let active = null
  let scheduled = false
  let disposed = false

  function status() {
    return {
      active: active ? { watchId: active.watchId, trigger: active.trigger, startedAt: active.startedAt, progress: active.progress } : null,
      queued: queue.map(job => job.watchId)
    }
  }

  function enqueue(watchIds, trigger = 'manual') {
    for (const watchId of watchIds) {
      if (active?.watchId === watchId || queue.some(job => job.watchId === watchId)) continue
      queue.push({ watchId, trigger })
    }
    schedule()
  }

  function schedule() {
    if (scheduled || disposed) return
    scheduled = true
    queueMicrotask(() => { scheduled = false; pump() })
  }

  function cancel(watchId) {
    const index = queue.findIndex(job => job.watchId === watchId)
    if (index >= 0) queue.splice(index, 1)
    if (active?.watchId === watchId) active.controller.abort(new WorkbenchError('Cancelled.', 499, 'CANCELLED'))
  }

  function pump() {
    if (active || disposed || !queue.length) return
    const job = queue.shift()
    const controller = new AbortController()
    active = { ...job, controller, startedAt: clock(), progress: { phase: 'search', done: 0, total: 0 } }
    const finished = execute(job, controller).catch(error => logger?.warn?.('video-workbench: scan bookkeeping failed: %s', error?.message || error))
      .finally(() => { active = null; pump() })
    active.done = finished
  }

  async function execute(job, controller) {
    const state = await store.read()
    const watch = state.watches.find(item => item.id === job.watchId)
    if (!watch) return
    const timer = setTimeout(() => controller.abort(new WorkbenchError('The scan took too long.', 504, 'RUN_TIMEOUT')), RUN_TIMEOUT_MS)
    active.progress = {
      phase: 'search', done: 0,
      total: watch.kind === 'channel' ? watch.pages : watch.keywords.length * watch.pages
    }
    const record = { id: randomUUID(), watchId: job.watchId, trigger: job.trigger, startedAt: active.startedAt }
    let result = null
    let failure = null
    try {
      result = await scanOnce(watch, state.fans, controller.signal)
    } catch (error) {
      failure = controller.signal.aborted ? controller.signal.reason : error
    } finally { clearTimeout(timer) }
    await store.update(draft => {
      const target = draft.watches.find(item => item.id === job.watchId)
      const finishedAt = clock()
      if (result && target) {
        const stats = applyScan(draft, job.watchId, result, finishedAt)
        target.lastAttempt = { at: finishedAt, status: 'done', warnings: result.warnings }
        draft.runs.push({ ...record, finishedAt, status: 'done', stats, warnings: result.warnings, source: result.source || null })
        return
      }
      const code = !failure ? 'WATCH_NOT_FOUND' : typeof failure.code === 'string' ? failure.code : 'RUN_FAILED'
      const status = code === 'CANCELLED' ? 'cancelled' : 'failed'
      if (status === 'failed') logger?.warn?.('video-workbench: scan failed; code=%s message=%s', code, failure?.message || failure)
      if (target) target.lastAttempt = { at: finishedAt, status, error: code }
      draft.runs.push({ ...record, finishedAt, status, error: code })
    })
  }

  function scanOnce(watch, fansCache, signal) {
    return scan({ watch, bili, fansCache, clock, signal, pause, onProgress: progress => { if (active) active.progress = progress } })
  }

  return {
    status,
    enqueue,
    cancel,
    async settled() {
      while (active || queue.length || scheduled) await new Promise(resolve => setTimeout(resolve, 2))
    },
    dispose() {
      disposed = true
      queue.length = 0
      active?.controller.abort(new WorkbenchError('Cancelled.', 499, 'CANCELLED'))
    }
  }
}
