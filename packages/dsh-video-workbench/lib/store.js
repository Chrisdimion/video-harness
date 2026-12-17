import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { isAbsolute, join, parse } from 'node:path'
import { WorkbenchError } from './errors.js'
import { normalizeEffects, normalizeTrim } from './renders.js'

export const LIMITS = { watches: 30, keywords: 8, tags: 12, exclude: 12, word: 40, name: 40, videos: 4000, runs: 60, downloads: 300, renders: 200, plans: 60, projects: 50, seen: 3000, history: 48, topics: 10, topicCenter: 12, breakdowns: 60, inspirations: 200, xCandidates: 300, xSeen: 1500 }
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

export function xSyncDefault() {
  return { handle: null, theme: '萌宠', last: { likes: null, bookmarks: null }, candidates: [], seen: { likes: [], bookmarks: [] } }
}

export function emptyState() {
  return { version: 1, revision: 0, settings: defaultSettings(), watches: [], videos: {}, fans: {}, runs: [], downloads: [], renders: [], plans: [], projects: [], activeProject: null, topics: [], topicCenter: null, inspirations: [], xSync: xSyncDefault(), lastScheduledDate: null }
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

const INSPIRATION_STATUSES = new Set(['queued', 'downloading', 'analyzing', 'done', 'failed', 'cancelled'])
const INSPIRATION_TEXT = (value, limit) => typeof value === 'string' ? value.replace(/[\0-\x1f\x7f]/g, ' ').slice(0, limit) : ''
const INSPIRATION_NUMBER = value => typeof value === 'number' && Number.isFinite(value) ? value : null
const X_SOURCES = new Set(['likes', 'bookmarks'])
const X_HANDLE = /^[A-Za-z0-9_]{1,15}$/
const X_ID = /^\d{1,30}$/

function xLast(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return {
    at: INSPIRATION_NUMBER(value.at) ?? 0,
    fetched: INSPIRATION_NUMBER(value.fetched) ?? 0,
    videos: INSPIRATION_NUMBER(value.videos) ?? 0,
    added: INSPIRATION_NUMBER(value.added) ?? 0,
    skipped: INSPIRATION_NUMBER(value.skipped) ?? 0,
    error: typeof value.error === 'string' && value.error ? value.error.slice(0, 60) : null,
    message: typeof value.message === 'string' && value.message ? value.message.slice(0, 240) : null,
    cancelled: value.cancelled === true
  }
}

function xCandidate(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return []
  const id = typeof item.id === 'string' ? item.id : ''
  if (!X_ID.test(id) || !X_SOURCES.has(item.source)) return []
  const rawMetrics = item.metrics && typeof item.metrics === 'object' && !Array.isArray(item.metrics) ? item.metrics : {}
  const metrics = {
    play: INSPIRATION_NUMBER(rawMetrics.play),
    like: INSPIRATION_NUMBER(rawMetrics.like),
    repost: INSPIRATION_NUMBER(rawMetrics.repost),
    reply: INSPIRATION_NUMBER(rawMetrics.reply)
  }
  const thumbnail = typeof item.thumbnail === 'string' && /^https:\/\/pbs\.twimg\.com\//.test(item.thumbnail) && item.thumbnail.length <= 1000
    ? item.thumbnail : null
  const tags = Array.isArray(item.tags)
    ? [...new Set(item.tags.filter(tag => typeof tag === 'string').map(tag => tag.slice(0, 30)).filter(Boolean))].slice(0, 10) : []
  const themeTerms = Array.isArray(item.themeTerms)
    ? [...new Set(item.themeTerms.filter(term => typeof term === 'string').map(term => term.slice(0, 30)).filter(Boolean))].slice(0, 10) : []
  const authorHandle = typeof item.authorHandle === 'string' ? item.authorHandle.replace(/^@/, '').slice(0, 30) : ''
  return [{
    id,
    url: `https://x.com/i/status/${id}`,
    source: item.source,
    text: INSPIRATION_TEXT(item.text, 500),
    author: INSPIRATION_TEXT(item.author, 100),
    authorHandle: X_HANDLE.test(authorHandle) ? authorHandle : '',
    authorDescription: INSPIRATION_TEXT(item.authorDescription, 240),
    publishedAt: INSPIRATION_NUMBER(item.publishedAt),
    duration: INSPIRATION_NUMBER(item.duration),
    width: INSPIRATION_NUMBER(item.width),
    height: INSPIRATION_NUMBER(item.height),
    thumbnail,
    mediaCount: Math.max(1, Math.min(10, INSPIRATION_NUMBER(item.mediaCount) ?? 1)),
    metrics,
    tags,
    sensitive: item.sensitive === true,
    theme: INSPIRATION_TEXT(item.theme, 40),
    themeMatched: item.themeMatched === true,
    themeTerms,
    addedAt: INSPIRATION_NUMBER(item.addedAt) ?? 0,
    ignoredAt: INSPIRATION_NUMBER(item.ignoredAt),
    importedAt: INSPIRATION_NUMBER(item.importedAt),
    isNew: item.isNew === true
  }]
}

export function sanitizeXSync(value) {
  const next = xSyncDefault()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return next
  const handle = typeof value.handle === 'string' ? value.handle.replace(/^@/, '').trim() : ''
  if (X_HANDLE.test(handle)) next.handle = handle
  if (typeof value.theme === 'string') next.theme = INSPIRATION_TEXT(value.theme, 40).trim()
  if (value.last && typeof value.last === 'object' && !Array.isArray(value.last)) {
    next.last.likes = xLast(value.last.likes)
    next.last.bookmarks = xLast(value.last.bookmarks)
  }
  next.candidates = Array.isArray(value.candidates) ? value.candidates.flatMap(xCandidate).slice(0, LIMITS.xCandidates) : []
  if (value.seen && typeof value.seen === 'object' && !Array.isArray(value.seen)) {
    for (const source of X_SOURCES) {
      const list = Array.isArray(value.seen[source]) ? value.seen[source] : []
      next.seen[source] = [...new Set(list.filter(id => typeof id === 'string' && X_ID.test(id)))].slice(-LIMITS.xSeen)
    }
  }
  return next
}

/** Tolerant reader for stored inspiration records; a newer or older field never drops the whole item. */
function inspirationItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return []
  if (typeof item.id !== 'string' || !item.id || typeof item.url !== 'string' || !item.url) return []
  const rawAnalysis = item.analysis && typeof item.analysis === 'object' && !Array.isArray(item.analysis) ? item.analysis : null
  let analysis = null
  if (rawAnalysis) {
    const points = (Array.isArray(rawAnalysis.funnyPoints) ? rawAnalysis.funnyPoints : []).flatMap(point => {
      if (!point || typeof point !== 'object' || Array.isArray(point)) return []
      const moment = INSPIRATION_TEXT(point.moment, 200).trim()
      if (!moment) return []
      return [{
        t: INSPIRATION_TEXT(point.t, 16).trim(), moment,
        why: INSPIRATION_TEXT(point.why, 200).trim(), craft: INSPIRATION_TEXT(point.craft, 200).trim()
      }]
    }).slice(0, 8)
    analysis = {
      pet: INSPIRATION_TEXT(rawAnalysis.pet, 20) || '未知',
      genre: INSPIRATION_TEXT(rawAnalysis.genre, 30) || '其他',
      tags: Array.isArray(rawAnalysis.tags) ? rawAnalysis.tags.filter(tag => typeof tag === 'string').map(tag => tag.slice(0, 30)).slice(0, 10) : [],
      summary: INSPIRATION_TEXT(rawAnalysis.summary, 400),
      hook: INSPIRATION_TEXT(rawAnalysis.hook, 160),
      idea: INSPIRATION_TEXT(rawAnalysis.idea, 240),
      funnyPoints: points,
      ...(typeof rawAnalysis.model === 'string' ? { model: rawAnalysis.model.slice(0, 80) } : {}),
      ...(Array.isArray(rawAnalysis.basis) ? { basis: rawAnalysis.basis.filter(value => typeof value === 'string').slice(0, 6) } : {}),
      ...(INSPIRATION_NUMBER(rawAnalysis.generatedAt) !== null ? { generatedAt: rawAnalysis.generatedAt } : {}),
      ...(INSPIRATION_NUMBER(rawAnalysis.elapsedMs) !== null ? { elapsedMs: rawAnalysis.elapsedMs } : {}),
      ...(rawAnalysis.asr && typeof rawAnalysis.asr === 'object' ? {
        asr: {
          status: INSPIRATION_TEXT(rawAnalysis.asr.status, 20),
          ...(INSPIRATION_TEXT(rawAnalysis.asr.reason, 40) ? { reason: INSPIRATION_TEXT(rawAnalysis.asr.reason, 40) } : {}),
          ...(INSPIRATION_TEXT(rawAnalysis.asr.model, 80) ? { model: INSPIRATION_TEXT(rawAnalysis.asr.model, 80) } : {}),
          ...(INSPIRATION_NUMBER(rawAnalysis.asr.ms) !== null ? { ms: rawAnalysis.asr.ms } : {})
        }
      } : {}),
      ...(rawAnalysis.frames && typeof rawAnalysis.frames === 'object' ? {
        frames: {
          status: INSPIRATION_TEXT(rawAnalysis.frames.status, 20),
          ...(INSPIRATION_NUMBER(rawAnalysis.frames.count) !== null ? { count: rawAnalysis.frames.count } : {}),
          ...(INSPIRATION_NUMBER(rawAnalysis.frames.scenes) !== null ? { scenes: rawAnalysis.frames.scenes } : {}),
          ...(Array.isArray(rawAnalysis.frames.at) ? { at: rawAnalysis.frames.at.filter(value => typeof value === 'string').slice(0, 8) } : {})
        }
      } : {})
    }
  }
  const rawMetrics = item.metrics && typeof item.metrics === 'object' && !Array.isArray(item.metrics) ? item.metrics : null
  const metrics = rawMetrics ? {
    play: INSPIRATION_NUMBER(rawMetrics.play), like: INSPIRATION_NUMBER(rawMetrics.like),
    comment: INSPIRATION_NUMBER(rawMetrics.comment), share: INSPIRATION_NUMBER(rawMetrics.share)
  } : null
  return [{
    id: item.id.slice(0, 80),
    url: item.url.slice(0, 1000),
    platform: INSPIRATION_TEXT(item.platform, 24) || 'other',
    title: INSPIRATION_TEXT(item.title, 200),
    author: INSPIRATION_TEXT(item.author, 100),
    description: INSPIRATION_TEXT(item.description, 1000),
    duration: INSPIRATION_NUMBER(item.duration),
    width: INSPIRATION_NUMBER(item.width),
    height: INSPIRATION_NUMBER(item.height),
    size: INSPIRATION_NUMBER(item.size),
    ...(metrics && Object.values(metrics).some(value => value !== null) ? { metrics } : {}),
    file: typeof item.file === 'string' && item.file ? item.file : null,
    cover: typeof item.cover === 'string' && item.cover ? item.cover : null,
    status: INSPIRATION_STATUSES.has(item.status) ? item.status : 'failed',
    error: typeof item.error === 'string' && item.error ? item.error.slice(0, 60) : null,
    message: typeof item.message === 'string' && item.message ? item.message.slice(0, 300) : null,
    analysis,
    createdAt: INSPIRATION_NUMBER(item.createdAt) ?? 0,
    updatedAt: INSPIRATION_NUMBER(item.updatedAt) ?? INSPIRATION_NUMBER(item.createdAt) ?? 0,
    finishedAt: INSPIRATION_NUMBER(item.finishedAt)
  }]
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
  state.inspirations = Array.isArray(raw.inspirations) ? raw.inspirations.flatMap(inspirationItem).slice(-LIMITS.inspirations) : []
  state.xSync = sanitizeXSync(raw.xSync)
  state.renders = Array.isArray(raw.renders) ? raw.renders.filter(item => item && typeof item.id === 'string' && typeof item.downloadId === 'string' && Array.isArray(item.effects)) : []
  state.plans = Array.isArray(raw.plans) ? raw.plans.flatMap(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || typeof item.downloadId !== 'string') return []
    try {
      const effects = Array.isArray(item.effects) && item.effects.length ? normalizeEffects(item.effects) : []
      const trim = item.trim === null || item.trim === undefined ? null : normalizeTrim(item.trim)
      const aspect = ['source', '9:16', '16:9'].includes(item.aspect) ? item.aspect : 'source'
      const fit = ['pad', 'crop'].includes(item.fit) ? item.fit : 'pad'
      return [{
        id: item.id,
        downloadId: item.downloadId,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.replace(/\s+/g, ' ').trim().slice(0, 60) : '未命名方案',
        effects,
        trim,
        aspect,
        fit,
        lastRenderId: typeof item.lastRenderId === 'string' ? item.lastRenderId : null,
        ...(typeof item.projectId === 'string' ? { projectId: item.projectId } : {}),
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0,
        updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : Number.isFinite(item.createdAt) ? item.createdAt : 0
      }]
    } catch { return [] }
  }).slice(-LIMITS.plans) : []
  state.projects = Array.isArray(raw.projects) ? raw.projects.flatMap(project => {
    try { return [projectInput(project, { partial: false, preserve: true })] } catch { return [] }
  }).slice(0, LIMITS.projects) : []
  state.activeProject = typeof raw.activeProject === 'string' && state.projects.some(project => project.id === raw.activeProject) ? raw.activeProject : null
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
    const breakdowns = {}
    if (value.breakdowns && typeof value.breakdowns === 'object' && !Array.isArray(value.breakdowns)) {
      for (const [url, item] of Object.entries(value.breakdowns)) {
        if (typeof url !== 'string' || url.length > 500 || !item || typeof item !== 'object') continue
        breakdowns[url] = {
          ...item,
          hook: typeof item.hook === 'string' ? item.hook.slice(0, 200) : '',
          visual: typeof item.visual === 'string' ? item.visual.slice(0, 240) : '',
          why: typeof item.why === 'string' ? item.why.slice(0, 240) : '',
          timeline: Array.isArray(item.timeline) ? item.timeline.slice(0, 8) : [],
          highlights: Array.isArray(item.highlights) ? item.highlights.slice(0, 4) : [],
          shoot: Array.isArray(item.shoot) ? item.shoot.slice(0, 6) : [],
          basis: Array.isArray(item.basis) ? item.basis.slice(0, 5) : []
        }
      }
      const entries = Object.entries(breakdowns)
      if (entries.length > LIMITS.breakdowns) {
        entries.sort((left, right) => (Number(right[1]?.generatedAt) || 0) - (Number(left[1]?.generatedAt) || 0))
        for (const [url] of entries.slice(LIMITS.breakdowns)) delete breakdowns[url]
      }
    }
    state.topicCenter = { ...value, scanning: false, topics, breakdowns }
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
  if (state.projects.length > LIMITS.projects) state.projects = state.projects.slice(-LIMITS.projects)
  if (state.plans.length > LIMITS.plans) state.plans = state.plans.slice(-LIMITS.plans)
  if (state.inspirations.length > LIMITS.inspirations) {
    let removable = state.inspirations.length - LIMITS.inspirations
    state.inspirations = state.inspirations.filter(item => !(removable > 0 && !['queued', 'downloading', 'analyzing'].includes(item.status) && removable--))
  }
  if (state.xSync.candidates.length > LIMITS.xCandidates) state.xSync.candidates = state.xSync.candidates.slice(0, LIMITS.xCandidates)
  for (const source of X_SOURCES) {
    if (state.xSync.seen[source].length > LIMITS.xSeen) state.xSync.seen[source] = state.xSync.seen[source].slice(-LIMITS.xSeen)
  }
  if (!state.projects.some(project => project.id === state.activeProject)) state.activeProject = null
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

const PROJECT_TARGETS = ['youtube', 'tiktok']
const cleanText = (value, maximum) => typeof value === 'string'
  ? value.replace(/[\0-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim().slice(0, maximum)
  : ''

function projectTopic(value) {
  if (value === null || value === undefined) return null
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid project topic.', 400, 'PROJECT_INVALID')
  const topic = {
    id: cleanText(value.id, 200),
    title: cleanText(value.title, 1000),
    why: cleanText(value.why, 2000),
    platforms: Array.isArray(value.platforms) ? [...new Set(value.platforms.filter(item => typeof item === 'string').map(item => item.slice(0, 40)))].slice(0, 8) : [],
    url: typeof value.url === 'string' && /^https:\/\//.test(value.url) ? value.url.slice(0, 2000) : null
  }
  if (!topic.id && !topic.title) throw new WorkbenchError('Invalid project topic.', 400, 'PROJECT_INVALID')
  return topic
}

export function projectInput(value, { partial = false, preserve = false } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid project.', 400, 'PROJECT_INVALID')
  const result = {}
  if (!partial || Object.hasOwn(value, 'title')) {
    if (value.title !== undefined && typeof value.title !== 'string') throw new WorkbenchError('Invalid project title.', 400, 'PROJECT_INVALID')
    const rawTitle = typeof value.title === 'string' ? value.title.replace(/[\0-\x1f\x7f]/g, '') : value.title
    if (typeof rawTitle === 'string' && rawTitle.length > 60) {
      throw new WorkbenchError('Invalid project title.', 400, 'PROJECT_INVALID')
    }
    const title = cleanText(rawTitle, 60)
    if (!partial && !title) throw new WorkbenchError('A project title is required.', 400, 'PROJECT_INVALID')
    if (title) result.title = title
  }
  if (!partial || Object.hasOwn(value, 'targets')) {
    if (!Array.isArray(value.targets)) throw new WorkbenchError('Choose one or two target platforms.', 400, 'PROJECT_INVALID')
    const targets = [...new Set(value.targets)]
    if (!targets.length || targets.length > 2 || targets.some(item => !PROJECT_TARGETS.includes(item))) {
      throw new WorkbenchError('Choose one or two target platforms.', 400, 'PROJECT_INVALID')
    }
    result.targets = targets
  }
  if (!partial || Object.hasOwn(value, 'topic')) result.topic = projectTopic(value.topic)
  if (!partial || Object.hasOwn(value, 'watchId')) result.watchId = value.watchId === null || value.watchId === undefined ? null : typeof value.watchId === 'string' ? value.watchId : (() => { throw new WorkbenchError('Invalid project watch.', 400, 'PROJECT_INVALID') })()
  if (!partial || Object.hasOwn(value, 'downloadIds')) result.downloadIds = Array.isArray(value.downloadIds) ? [...new Set(value.downloadIds.filter(item => typeof item === 'string'))] : []
  if (!partial || Object.hasOwn(value, 'renderIds')) result.renderIds = Array.isArray(value.renderIds) ? [...new Set(value.renderIds.filter(item => typeof item === 'string'))] : []
  if (!partial || Object.hasOwn(value, 'publish')) {
    if (value.publish === undefined || value.publish === null) result.publish = undefined
    else if (!value.publish || typeof value.publish !== 'object' || Array.isArray(value.publish)) throw new WorkbenchError('Invalid project package.', 400, 'PROJECT_INVALID')
    else {
      const publish = { ...value.publish }
      publish.ytTitle = cleanText(publish.ytTitle, 100)
      publish.tkTitle = cleanText(publish.tkTitle, 100)
      publish.description = cleanText(publish.description, 1200)
      publish.transform = cleanText(publish.transform, 300)
      publish.tagsYt = Array.isArray(publish.tagsYt) ? publish.tagsYt.filter(item => typeof item === 'string').map(item => cleanText(item, 30)).filter(Boolean).slice(0, 15) : []
      publish.tagsTk = Array.isArray(publish.tagsTk) ? publish.tagsTk.filter(item => typeof item === 'string').map(item => cleanText(item, 20)).filter(Boolean).slice(0, 10) : []
      publish.sources = Array.isArray(publish.sources) ? publish.sources.filter(item => item && typeof item === 'object' && typeof item.url === 'string').slice(0, 8).map(item => ({
        url: item.url.slice(0, 2000), title: cleanText(item.title, 300), author: cleanText(item.author, 120), license: cleanText(item.license, 120)
      })) : []
      publish.coverAt = Number.isFinite(publish.coverAt) ? publish.coverAt : null
      publish.coverFile = typeof publish.coverFile === 'string' ? publish.coverFile.slice(0, 2000) : null
      publish.checks = publish.checks && typeof publish.checks === 'object' ? { ...publish.checks } : {}
      publish.links = publish.links && typeof publish.links === 'object' ? { youtube: publish.links.youtube || null, tiktok: publish.links.tiktok || null } : { youtube: null, tiktok: null }
      publish.at = Number.isFinite(publish.at) ? publish.at : null
      result.publish = publish
    }
  }
  if (preserve) {
    result.id = typeof value.id === 'string' ? value.id : ''
    result.createdAt = Number.isFinite(value.createdAt) ? value.createdAt : 0
    result.updatedAt = Number.isFinite(value.updatedAt) ? value.updatedAt : result.createdAt
    if (!result.id || !result.title || !Array.isArray(result.targets)) throw new WorkbenchError('Invalid project.', 400, 'PROJECT_INVALID')
    result.downloadIds ||= []
    result.renderIds ||= []
    result.watchId ??= null
    if (value.publish === undefined) delete result.publish
  }
  return result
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
