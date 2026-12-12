import { localDate } from './summaries.js'

export { localDate }

export function minutesOf(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/** Whether a daily plan is enabled and its time has passed today without a run yet. */
export function planDue(plan, lastDate, now) {
  if (!plan?.enabled) return false
  const date = new Date(now)
  return date.getHours() * 60 + date.getMinutes() >= minutesOf(plan.time) && lastDate !== localDate(now)
}

/** The retired profile-wide plan; kept so older saved states and callers still read. */
export function scheduleDue(settings, lastDate, now) {
  return planDue(settings?.schedule, lastDate, now)
}

/** Whether an interval plan has waited long enough since its last run. */
export function intervalDue(plan, lastAt, now) {
  if (!plan?.enabled || plan.mode !== 'interval') return false
  return !lastAt || now - lastAt >= plan.intervalMinutes * 60_000
}

/** Only a watch's own plan counts; a watch without one is scanned by hand. */
export function watchDue(watch, now) {
  const plan = watch.schedule
  if (!plan?.enabled) return false
  if (plan.mode === 'interval') return intervalDue(plan, watch.lastScheduledAt, now)
  return planDue(plan, watch.lastScheduledDate, now)
}

/** Daily and interval triggers; a missed daily run is caught up once while Harness is running later that day. */
export function createSchedule({ store, trigger, clock = Date.now, intervalMs = 60_000, logger, extra = null }) {
  let timer = null
  let ticking = false
  async function tick() {
    if (ticking) return
    ticking = true
    try {
      const state = await store.read()
      const now = clock()
      const due = state.watches.filter(watch => watchDue(watch, now))
      try { await extra?.(now) } catch (error) {
        logger?.warn?.('video-workbench: extra schedule check failed: %s', error?.message || error)
      }
      if (!due.length) return
      const date = localDate(now)
      const ids = new Set(due.map(watch => watch.id))
      await store.update(draft => {
        for (const watch of draft.watches) {
          if (!ids.has(watch.id)) continue
          if (watch.schedule?.mode === 'interval') watch.lastScheduledAt = now
          else watch.lastScheduledDate = date
        }
      })
      trigger([...ids])
    } catch (error) {
      logger?.warn?.('video-workbench: daily schedule check failed: %s', error?.message || error)
    } finally { ticking = false }
  }
  return {
    tick,
    start() {
      timer = setInterval(tick, intervalMs)
      timer.unref?.()
    },
    stop() { clearInterval(timer); timer = null }
  }
}
