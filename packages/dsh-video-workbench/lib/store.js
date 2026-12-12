import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { isAbsolute, join, parse } from 'node:path'
import { WorkbenchError } from './errors.js'

export const LIMITS = { watches: 30, keywords: 8, tags: 12, exclude: 12, word: 40, name: 40, videos: 4000, runs: 60, downloads: 300, renders: 200, seen: 3000, history: 48, topics: 10, topicCenter: 12 }
export const DAY_OPTIONS = [1, 3, 7, 14, 30]
export const COOKIE_BROWSERS = ['none', 'chrome', 'edge', 'safari', 'firefox']
export const TAG_MODES = ['any', 'all']
export const COPYRIGHT_MODES = ['any', 'original', 'repost']
export const SEEN_MODES = ['skip', 'show']
export const SCHEDULE_MODES = ['daily', 'interval']
export const WATCH_KINDS = ['keyword', 'channel']
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const FINISHED = new Set(['done', 'failed', 'cancelled', 'interrupted'])
const RENDER_FINISHED = new Set(['done', 'failed', 'cancelled'])

const defaultSettings = () => ({ downloadDir: null, schedule: { enabled: false, time: '09:00' }, browserCookies: 'none', pageFallback: false })

export function emptyState() {
  return { version: 1, revision: 0, settings: defaultSettings(), watches: [], videos: {}, fans: {}, runs: [], downloads: [], renders: [], topics: [], topicCenter: null, lastScheduledDate: null }
}

export function words(value, maximum) {
  const parts = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,，、\n]/) : []
  const seen = new Set()
  const result = []
  for (const part of parts) {
    if (typeof part !== 'string') throw new WorkbenchError('Words must be text.', 400, 'WATCH_INVALID')
    const word = part.replace(/\s+/g, ' ').trim()
    if (!word) continue
    if (word.length > LIMITS.word || /[\0-\x1f\x7f]/.test(word)) throw new WorkbenchError('A word is too long or contains control characters.', 400, 'WATCH_INVALID')
    const key = word.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(word)
  }
  if (result.length > maximum) throw new WorkbenchError('Too many words.', 400, 'WATCH_INVALID')
  return result
}

function integer(value, minimum, maximum, fallback) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback
    throw new WorkbenchError('A number is required.', 400, 'WATCH_INVALID')
  }
  const number = typeof value === 'string' ? Number(value) : value
  if (!Number.isInteger(number) || number < minimum || number > maximum) throw new WorkbenchError('A number is out of range.', 400, 'WATCH_INVALID')
  return number
}

/** A ratio entered as a percentage (0–100) and stored as a fraction; 0 means the condition is off. */
function rate(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback
  const number = typeof value === 'string' ? Number(value) : value
  if (typeof number !== 'number' || !Number.isFinite(number) || number < 0 || number > 100) {
    throw new WorkbenchError('A percentage must be between 0 and 100.', 400, 'WATCH_INVALID')
  }
  return Math.round(number * 100) / 10000
}

function choice(value, options, fallback) {
  if (value === undefined || value === null || value === '') return fallback
  if (!options.includes(value)) throw new WorkbenchError('Unsupported option.', 400, 'WATCH_INVALID')
  return value
}

/** A per-watch scan plan; null inherits the profile-level daily default. */
function watchSchedule(value) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object' || Array.isArray(value) || typeof value.enabled !== 'boolean') {
    throw new WorkbenchError('Invalid scan schedule.', 400, 'WATCH_INVALID')
  }
  const mode = value.mode === undefined ? 'daily' : value.mode
  if (!SCHEDULE_MODES.includes(mode)) throw new WorkbenchError('Invalid scan plan mode.', 400, 'WATCH_INVALID')
  const time = value.time === undefined ? '09:00' : value.time
  if (typeof time !== 'string' || !TIME.test(time)) throw new WorkbenchError('Invalid scan time.', 400, 'WATCH_INVALID')
  const intervalMinutes = integer(value.intervalMinutes, 30, 1440, 120)
  if (intervalMinutes % 30 !== 0) throw new WorkbenchError('The scan interval must be a multiple of 30 minutes.', 400, 'WATCH_INVALID')
  return { enabled: value.enabled, mode, time, intervalMinutes }
}

/** Validated watch fields; identity and timestamps are owned by the store. */
/** An uploader reference: `mid` is the only identity that survives a rename; the name is for display. */
export function channelInput(value) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid uploader.', 400, 'WATCH_INVALID')
  const mid = integer(value.mid, 1, 1e12)
  const name = typeof value.name === 'string' ? value.name.replace(/\s+/g, ' ').trim().slice(0, LIMITS.name) : ''
  const face = typeof value.face === 'string' && /^https:\/\//.test(value.face) ? value.face.slice(0, 500) : null
  return { mid, name, face }
}

export function watchInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid watch.', 400, 'WATCH_INVALID')
  if (value.name !== undefined && typeof value.name !== 'string') throw new WorkbenchError('Invalid watch name.', 400, 'WATCH_INVALID')
  const kind = choice(value.kind, WATCH_KINDS, 'keyword')
  const channel = channelInput(value.channel)
  if (kind === 'channel' && !channel) throw new WorkbenchError('Choose an uploader.', 400, 'WATCH_CHANNEL_REQUIRED')
  const keywords = words(value.keywords, LIMITS.keywords)
  if (!keywords.length && kind === 'keyword') throw new WorkbenchError('Add at least one keyword.', 400, 'WATCH_KEYWORDS_REQUIRED')
  const name = (value.name || '').replace(/\s+/g, ' ').trim()
  if (name.length > LIMITS.name || /[\0-\x1f\x7f]/.test(name)) throw new WorkbenchError('Invalid watch name.', 400, 'WATCH_INVALID')
  if (value.tagMode !== undefined && !TAG_MODES.includes(value.tagMode)) throw new WorkbenchError('Invalid tag mode.', 400, 'WATCH_INVALID')
  const days = integer(value.days, 1, 30, 7)
  if (!DAY_OPTIONS.includes(days)) throw new WorkbenchError('Unsupported time range.', 400, 'WATCH_INVALID')
  const minDuration = integer(value.minDuration, 0, 86400, 0)
  const maxDuration = integer(value.maxDuration, 0, 86400, 0)
  if (minDuration && maxDuration && maxDuration < minDuration) throw new WorkbenchError('The duration range is inverted.', 400, 'WATCH_INVALID')
  const minFans = integer(value.minFans, 0, 1e10, 0)
  const maxFans = integer(value.maxFans, 0, 1e10, 0)
  if (minFans && maxFans && maxFans < minFans) throw new WorkbenchError('The follower range is inverted.', 400, 'WATCH_INVALID')
  return {
    kind,
    channel: kind === 'channel' ? channel : null,
    name: name || (kind === 'channel' ? channel.name : keywords.join(' / ')).slice(0, LIMITS.name) || (kind === 'channel' ? `UP ${channel.mid}` : ''),
    keywords,
    minPlay: integer(value.minPlay, 0, 1e10, 0),
    maxFans,
    days,
    tags: words(value.tags, LIMITS.tags),
    tagMode: value.tagMode || 'any',
    exclude: words(value.exclude, LIMITS.exclude),
    pages: integer(value.pages, 1, 5, 2),
    minEngagement: rate(value.minEngagement),
    minFavoriteRate: rate(value.minFavoriteRate),
    minPlayFan: integer(value.minPlayFan, 0, 100000, 0),
    minDuration,
    maxDuration,
    copyright: choice(value.copyright, COPYRIGHT_MODES, 'any'),
    minFans,
    excludeOrg: value.excludeOrg === true,
    maxAgeHours: integer(value.maxAgeHours, 0, 720, 0),
    seenMode: choice(value.seenMode, SEEN_MODES, 'show'),
    schedule: watchSchedule(value.schedule)
  }
}

export function downloadDirectory(value) {
  if (value === null) return null
  if (typeof value !== 'string' || !isAbsolute(value) || value.length > 1000 || value.includes('\0') || parse(value).root === value) {
    throw new WorkbenchError('Choose a specific download folder.', 400, 'DOWNLOAD_DIR_INVALID')
  }
  return value
}

export function settingsPatch(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid settings.', 400, 'SETTINGS_INVALID')
  const patch = {}
  if (Object.hasOwn(value, 'downloadDir')) patch.downloadDir = downloadDirectory(value.downloadDir)
  if (Object.hasOwn(value, 'browserCookies')) {
    if (!COOKIE_BROWSERS.includes(value.browserCookies)) throw new WorkbenchError('Unsupported browser.', 400, 'SETTINGS_INVALID')
    patch.browserCookies = value.browserCookies
  }
  if (Object.hasOwn(value, 'pageFallback')) {
    if (typeof value.pageFallback !== 'boolean') throw new WorkbenchError('Invalid settings.', 400, 'SETTINGS_INVALID')
    patch.pageFallback = value.pageFallback
  }
  if (Object.hasOwn(value, 'schedule')) {
    const schedule = value.schedule
    if (!schedule || typeof schedule.enabled !== 'boolean' || typeof schedule.time !== 'string' || !TIME.test(schedule.time)) {
      throw new WorkbenchError('Invalid schedule.', 400, 'SETTINGS_INVALID')
    }
    patch.schedule = { enabled: schedule.enabled, time: schedule.time }
  }
  return patch
}

function sanitize(raw) {
  const state = emptyState()
  if (!raw || typeof raw !== 'object') return state
  state.revision = Number.isInteger(raw.revision) ? raw.revision : 0
  try { Object.assign(state.settings, settingsPatch({ ...raw.settings })) } catch {}
  state.watches = Array.isArray(raw.watches) ? raw.watches.flatMap(watch => {
    if (!watch || typeof watch.id !== 'string') return []
    try {
      const input = watchInput(watch)
      return [{ ...watch, ...input, seen: Array.isArray(watch.seen) ? watch.seen : [] }]
    } catch { return [] }
  }).slice(0, LIMITS.watches) : []
  state.videos = raw.videos && typeof raw.videos === 'object' ? raw.videos : {}
  state.fans = raw.fans && typeof raw.fans === 'object' ? raw.fans : {}
  state.runs = Array.isArray(raw.runs) ? raw.runs : []
  state.downloads = Array.isArray(raw.downloads) ? raw.downloads.filter(item => item && typeof item.id === 'string' && typeof item.bvid === 'string') : []
  state.renders = Array.isArray(raw.renders) ? raw.renders.filter(item => item && typeof item.id === 'string' && typeof item.downloadId === 'string' && Array.isArray(item.effects)) : []
  state.topics = Array.isArray(raw.topics) ? raw.topics.filter(item => item && typeof item.id === 'string' && Array.isArray(item.items)).slice(0, LIMITS.topics) : []
  if (raw.topicCenter && typeof raw.topicCenter === 'object' && !Array.isArray(raw.topicCenter)) {
    const value = raw.topicCenter
    const topics = Array.isArray(value.topics) ? value.topics.flatMap(topic => {
      if (!topic || typeof topic !== 'object' || typeof topic.id !== 'string' || typeof topic.title !== 'string') return []
      return [{
        ...topic,
        tags: Array.isArray(topic.tags) ? topic.tags.slice(0, 3) : [],
        representative: Array.isArray(topic.representative) ? topic.representative.slice(0, 16) : [],
        angles: Array.isArray(topic.angles) ? topic.angles.slice(0, 4) : [],
        questions: Array.isArray(topic.questions) ? topic.questions.slice(0, 4) : [],
        related: Array.isArray(topic.related) ? topic.related.slice(0, 6) : []
      }]
    }).slice(0, LIMITS.topicCenter) : []
    state.topicCenter = { ...value, scanning: false, topics }
  }
  state.lastScheduledDate = typeof raw.lastScheduledDate === 'string' ? raw.lastScheduledDate : null
  return state
}

export function prune(state) {
  state.runs = state.runs.slice(-LIMITS.runs)
  const extra = state.downloads.length - LIMITS.downloads
  if (extra > 0) {
    let removable = extra
    state.downloads = state.downloads.filter(item => !(removable > 0 && FINISHED.has(item.status) && removable--))
  }
  const extraRenders = state.renders.length - LIMITS.renders
  if (extraRenders > 0) {
    let removable = extraRenders
    state.renders = state.renders.filter(item => !(removable > 0 && RENDER_FINISHED.has(item.status) && removable--))
  }
  for (const watch of state.watches) if (Array.isArray(watch.seen)) watch.seen = watch.seen.slice(-LIMITS.seen)
  if (state.topics.length > LIMITS.topics) state.topics = state.topics.slice(0, LIMITS.topics)
  if (state.topicCenter && Array.isArray(state.topicCenter.topics) && state.topicCenter.topics.length > LIMITS.topicCenter) {
    state.topicCenter.topics = state.topicCenter.topics.slice(0, LIMITS.topicCenter)
  }
  for (const video of Object.values(state.videos)) {
    if (Array.isArray(video?.history) && video.history.length > LIMITS.history) video.history = video.history.slice(-LIMITS.history)
  }
  const bvids = Object.keys(state.videos)
  if (bvids.length <= LIMITS.videos) return
  const kept = new Set(state.downloads.map(item => item.bvid))
  for (const watch of state.watches) for (const bvid of watch.lastRun?.matched || []) kept.add(bvid)
  const candidates = bvids.filter(bvid => !kept.has(bvid)).sort((left, right) => (state.videos[left].lastSeenAt || 0) - (state.videos[right].lastSeenAt || 0))
  for (const bvid of candidates.slice(0, bvids.length - LIMITS.videos)) delete state.videos[bvid]
}

/** JSON state with serialized, atomic writes. A damaged file is kept aside instead of being overwritten. */
export function createStore(root, { logger } = {}) {
  const file = join(root, 'state.json')
  let cache = null
  let loading = null
  let chain = Promise.resolve()

  async function load() {
    let text
    try { text = await readFile(file, 'utf8') }
    catch (error) {
      if (error?.code === 'ENOENT') return emptyState()
      throw error
    }
    try { return sanitize(JSON.parse(text)) }
    catch {
      const aside = `${file}.damaged-${Date.now()}`
      await rename(file, aside).catch(() => {})
      logger?.warn?.('video-workbench: state file was unreadable and was moved to %s', aside)
      return emptyState()
    }
  }

  async function read() {
    if (cache) return cache
    loading ||= load().then(state => { cache = state; return state }).finally(() => { loading = null })
    return loading
  }

  async function persist(state) {
    await mkdir(root, { recursive: true })
    const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`
    await writeFile(temporary, JSON.stringify(state))
    await rename(temporary, file)
  }

  function update(mutator) {
    const operation = chain.then(async () => {
      const current = await read()
      const draft = structuredClone(current)
      await mutator(draft)
      draft.revision = current.revision + 1
      prune(draft)
      await persist(draft)
      cache = draft
      return draft
    })
    chain = operation.catch(() => {})
    return operation
  }

  return { read, update, file }
}
