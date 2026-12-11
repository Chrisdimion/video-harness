import { localDate } from './summaries.js'

export { localDate }

export function minutesOf(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function scheduleDue(settings, lastDate, now) {
  if (!settings?.schedule?.enabled) return false
  const date = new Date(now)
  return date.getHours() * 60 + date.getMinutes() >= minutesOf(settings.schedule.time) && lastDate !== localDate(now)
}

/** Local-time daily trigger; a missed time is caught up once while Harness is running later that day. */
export function createSchedule({ store, trigger, clock = Date.now, intervalMs = 60_000, logger }) {
  let timer = null
  let ticking = false
  async function tick() {
    if (ticking) return
    ticking = true
    try {
      const state = await store.read()
      const now = clock()
      if (!state.watches.length || !scheduleDue(state.settings, state.lastScheduledDate, now)) return
      await store.update(draft => { draft.lastScheduledDate = localDate(now) })
      trigger(state.watches.map(watch => watch.id))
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
