import { WorkbenchError } from './errors.js'
import { channelFormula, splitBuckets, titlePatterns } from './channel.js'

export const DAY_MS = 86_400_000
export const FANS_TTL_MS = 3 * DAY_MS
export const MAX_CANDIDATES = 80
export const HISTORY_LIMIT = 48
export const HEAT_WEIGHTS = { ratio: 0.3, velocity: 0.3, engagement: 0.25, favorite: 0.15 }
const HOUR_MS = 3_600_000
const SNAPSHOT_GAP_MS = 10 * 60_000
const MIN_SPAN_MS = 30 * 60_000
const DAY_SPAN_MS = 20 * HOUR_MS
const RETRY_LATER = new Set(['BILIBILI_RATE_LIMITED', 'BILIBILI_VERIFY'])

const folded = value => String(value || '').toLocaleLowerCase()
const finite = value => Number.isFinite(value) && value >= 0
const optional = value => Number.isFinite(value) && value >= 0 ? value : null

export function mentions(video, list, includeDescription = false, every = false) {
  const haystack = folded([video.title, ...(video.tags || []), includeDescription ? video.description : ''].join('\n'))
  const hit = word => haystack.includes(folded(word))
  return every ? list.every(hit) : list.some(hit)
}

/**
 * A ratio the board can rank on. Coin and share are filled in later, so missing counters fall back to the ones
 * every payload has; an engagement rate is never invented from a zero play count.
 */
export function engagementOf(video) {
  if (!(video.play > 0)) return null
  const like = finite(video.like) ? video.like : 0
  const favorite = finite(video.favorite) ? video.favorite : 0
  const comment = finite(video.comment) ? video.comment : 0
  const coin = finite(video.coin) ? video.coin : 0
  const share = finite(video.share) ? video.share : 0
  const danmaku = finite(video.danmaku) ? video.danmaku : 0
  return (like + coin + favorite + share + comment + danmaku) / video.play
}

export function favoriteRateOf(video) {
  return video.play > 0 && finite(video.favorite) ? video.favorite / video.play : null
}

/** Extra watch conditions. Every unset condition passes, so an old watch keeps its previous hit set exactly. */
export function matches(video, watch, now = Date.now()) {
  if (watch.minEngagement > 0) {
    const value = engagementOf(video)
    if (value === null || value < watch.minEngagement) return false
  }
  if (watch.minFavoriteRate > 0) {
    const value = favoriteRateOf(video)
    if (value === null || value < watch.minFavoriteRate) return false
  }
  if (watch.minPlayFan > 0) {
    if (!Number.isFinite(video.fans) || video.play / Math.max(video.fans, 1) < watch.minPlayFan) return false
  }
  if (watch.minDuration > 0 && !(video.duration >= watch.minDuration)) return false
  if (watch.maxDuration > 0 && !(video.duration > 0 && video.duration <= watch.maxDuration)) return false
  if (watch.copyright === 'original' && video.copyright !== 1) return false
  if (watch.copyright === 'repost' && !(Number.isFinite(video.copyright) && video.copyright !== 1)) return false
  if (watch.minFans > 0 && !(Number.isFinite(video.fans) && video.fans >= watch.minFans)) return false
  if (watch.excludeOrg && video.official === 'org') return false
  if (watch.maxAgeHours > 0 && !(video.pubdate > 0 && video.pubdate >= now - watch.maxAgeHours * HOUR_MS)) return false
  return true
}

/** Filters that only need search data; follower limits are checked after enrichment. */
export function preFilter(video, watch, now) {
  if (video.play < watch.minPlay) return false
  if (video.pubdate && video.pubdate < now - watch.days * DAY_MS - 3_600_000) return false
  if (watch.tags.length && !mentions(video, watch.tags, false, watch.tagMode === 'all')) return false
  if (watch.exclude.length && mentions(video, watch.exclude, true)) return false
  if (watch.minDuration > 0 && !(video.duration >= watch.minDuration)) return false
  if (watch.maxDuration > 0 && !(video.duration > 0 && video.duration <= watch.maxDuration)) return false
  if (watch.maxAgeHours > 0 && !(video.pubdate > 0 && video.pubdate >= now - watch.maxAgeHours * HOUR_MS)) return false
  return true
}

/**
 * Keep one point per scan; rescans within ten minutes replace the latest point but never the first anchor.
 * Only counters that are actually present are stored, so a null coin is absent rather than a fake zero.
 */
export function addSnapshot(history, point, limit = HISTORY_LIMIT) {
  const list = (Array.isArray(history) ? history : []).filter(item => Number.isFinite(item?.at) && Number.isFinite(item?.play))
  const last = list.at(-1)
  const clean = { at: point.at, play: point.play }
  for (const key of ['like', 'coin', 'favorite', 'share', 'comment', 'danmaku', 'rank']) {
    if (!Number.isFinite(point[key]) || point[key] < 0) continue
    if (key === 'rank' && point[key] === 0) continue
    clean[key] = point[key]
  }
  if (last && point.at - last.at < SNAPSHOT_GAP_MS) {
    if (list.length > 1) list[list.length - 1] = clean
  } else list.push(clean)
  return list.slice(-limit)
}

/**
 * Plays per hour from observed snapshots (up to the last 24 hours); without two snapshots at least 30 minutes
 * apart, the lifetime average since publication stands in and is labelled as such.
 */
export function velocityOf(video, now) {
  const history = Array.isArray(video.history) ? video.history : []
  const latest = history.at(-1) || { at: now, play: video.play }
  const older = history.filter(point => point.at <= latest.at - MIN_SPAN_MS)
  const reference = older.find(point => point.at >= latest.at - DAY_MS) || older.at(-1)
  if (reference) {
    const hours = (latest.at - reference.at) / HOUR_MS
    return { perHour: Math.max(0, latest.play - reference.play) / hours, basis: 'observed', hours: Math.round(hours * 10) / 10 }
  }
  if (!video.pubdate) return null
  const hours = Math.max(1, (latest.at - video.pubdate) / HOUR_MS)
  return { perHour: latest.play / hours, basis: 'average', hours: Math.round(hours * 10) / 10 }
}

export function growth24h(video) {
  const history = Array.isArray(video.history) ? video.history : []
  const latest = history.at(-1)
  if (!latest) return null
  const reference = history.filter(point => point.at <= latest.at - DAY_SPAN_MS).at(-1)
  if (!reference) return null
  return { plays: Math.max(0, latest.play - reference.play), hours: Math.round((latest.at - reference.at) / HOUR_MS) }
}

/** Latest known global rank plus how far it moved since the previous scan; no rank means no badge. */
export function rankOf(video) {
  const history = Array.isArray(video.history) ? video.history : []
  const latest = video.rank?.now ?? [...history].reverse().find(point => Number.isFinite(point.rank))?.rank ?? null
  if (!Number.isFinite(latest) || latest <= 0) return null
  const previous = history.filter(point => Number.isFinite(point.rank) && point.at < (history.at(-1)?.at ?? 0)).at(-1)?.rank
  return { now: latest, his: video.rank?.his ?? null, delta: Number.isFinite(previous) && previous > 0 ? previous - latest : null }
}

export function videoMetrics(video, now = Date.now()) {
  const fans = Number.isFinite(video.fans) ? video.fans : null
  return {
    playFanRatio: fans === null ? null : video.play / Math.max(fans, 1),
    engagement: engagementOf(video),
    favoriteRate: favoriteRateOf(video),
    velocity: velocityOf(video, now),
    growth: growth24h(video),
    rank: rankOf(video)
  }
}

/** Percentile rank in 0–1; a null metric gets 0 so one missing counter cannot lift a video above a measured one. */
export function percentiles(values) {
  const present = values.filter(value => Number.isFinite(value)).sort((left, right) => left - right)
  return value => {
    if (!Number.isFinite(value) || !present.length) return 0
    if (present.length === 1) return 1
    return present.filter(item => item < value).length / (present.length - 1)
  }
}

/**
 * Heat score: each signal is turned into a percentile inside the current board so a 300k play count cannot drown
 * out a 3% engagement rate, then the four percentiles are weighted (see HEAT_WEIGHTS). Only signals the board can
 * still measure count towards the denominator, which keeps a fresh board from being penalised for missing history.
 */
export function heatScores(items) {
  const ratio = percentiles(items.map(item => item.playFanRatio))
  const velocity = percentiles(items.map(item => item.velocity?.perHour ?? null))
  const engagement = percentiles(items.map(item => item.engagement))
  const favorite = percentiles(items.map(item => item.favoriteRate))
  return items.map(item => {
    const parts = {
      ratio: item.playFanRatio,
      velocity: item.velocity?.perHour ?? null,
      engagement: item.engagement,
      favorite: item.favoriteRate
    }
    let weight = 0
    let score = 0
    const contributions = {}
    for (const [key, value] of Object.entries(parts)) {
      if (!Number.isFinite(value)) { contributions[key] = null; continue }
      const share = HEAT_WEIGHTS[key]
      weight += share
      const part = share * ({ ratio, velocity, engagement, favorite }[key])(value)
      contributions[key] = Math.round(part * 1000) / 1000
      score += part
    }
    return { score: weight > 0 ? Math.round(score / weight * 1000) / 10 : null, parts: contributions }
  })
}

/** Merge a freshly scanned video with what the board already knew; a null never overwrites a real value. */
export function mergeVideo(previous, video) {
  const merged = { ...previous, ...video }
  for (const key of ['coin', 'share', 'copyright', 'rank', 'official', 'officialTitle', 'fans']) {
    if (video[key] === null || video[key] === undefined) merged[key] = previous?.[key] ?? null
  }
  return merged
}

/** Deltas against the previous finished run of the same watch, for the arrows beside the header stats. */
export function boardStats(items, previous) {
  const engagement = items.map(item => item.engagement).filter(value => Number.isFinite(value))
  const velocity = items.map(item => item.velocity?.perHour ?? null).filter(value => Number.isFinite(value))
  return {
    matched: items.length,
    fresh: items.filter(item => item.fresh).length,
    engagement: engagement.length ? engagement.reduce((sum, value) => sum + value, 0) / engagement.length : null,
    velocity: velocity.length ? Math.max(...velocity) : null,
    previous: previous ? {
      matched: previous.stats?.matched ?? null, fresh: previous.stats?.fresh ?? null,
      engagement: previous.stats?.engagement ?? null, velocity: previous.stats?.velocity ?? null
    } : null
  }
}

/** Search every keyword, filter, and enrich uploader cards plus video counts. Partial results survive rate limits. */
export async function scanWatch({ watch, bili, fansCache = {}, clock = Date.now, signal, pause = async () => {}, onProgress }) {
  if (watch.kind === 'channel' && watch.channel?.mid) {
    return scanChannel({ watch, bili, fansCache, clock, signal, pause, onProgress })
  }
  const now = clock()
  const found = new Map()
  const warnings = new Set()
  const total = watch.keywords.length * watch.pages
  let requests = 0
  let succeeded = 0
  let viaPage = false
  let source = null
  search: for (const keyword of watch.keywords) {
    const cap = viaPage ? Math.min(watch.pages, 2) : watch.pages
    for (let page = 1; page <= cap; page++) {
      if (requests++) await pause('search', signal)
      let result
      try { result = await bili.search({ keyword, page, begin: now - watch.days * DAY_MS, end: now }, signal) }
      catch (error) {
        if (signal?.aborted || !RETRY_LATER.has(error?.code) || !succeeded) throw error
        warnings.add(error.code === 'BILIBILI_VERIFY' ? 'SEARCH_VERIFY' : 'SEARCH_PARTIAL')
        break search
      }
      succeeded++
      if (result.via === 'page') { viaPage = true; warnings.add('PAGE_COVERAGE') }
      source = { via: viaPage ? 'page' : 'api', identity: result.identity || 'guest', account: result.account || null }
      onProgress?.({ phase: 'search', done: requests, total })
      for (const item of result.items) {
        const previous = found.get(item.bvid)
        found.set(item.bvid, { ...item, keywords: previous ? [...new Set([...previous.keywords, keyword])] : [keyword] })
      }
      if (!result.items.length || page >= result.pages) break
    }
  }
  return finishScan({ found, warnings, source, watch, bili, fansCache, clock, signal, pause, onProgress, now, total })
}

/**
 * An uploader watch: pages of `spaceVideos`, newest first, stopping at the time window. Everything after collection
 * (pre-filters, follower lookups, batch stats, the final match) is shared with keyword scans.
 */
async function scanChannel({ watch, bili, fansCache, clock, signal, pause, onProgress }) {
  if (typeof bili.spaceVideos !== 'function') throw new WorkbenchError('Uploader scans are unavailable.', 501, 'CHANNEL_UNAVAILABLE')
  const now = clock()
  const found = new Map()
  const warnings = new Set()
  const total = watch.pages
  const cutoff = now - watch.days * DAY_MS
  let requests = 0
  let stopped = false
  for (let page = 1; page <= watch.pages && !stopped; page++) {
    if (requests++) await pause('search', signal)
    let result
    try { result = await bili.spaceVideos(watch.channel.mid, page, signal) }
    catch (error) {
      if (signal?.aborted) throw error
      warnings.add(error?.code === 'BILIBILI_RATE_LIMITED' ? 'SEARCH_PARTIAL' : 'CHANNEL_PARTIAL')
      if (!found.size) throw error
      break
    }
    onProgress?.({ phase: 'search', done: requests, total })
    const items = Array.isArray(result?.items) ? result.items : []
    if (!items.length) break
    for (const item of items) {
      if (item.pubdate && item.pubdate < cutoff) { stopped = true; continue }
      const previous = found.get(item.bvid)
      found.set(item.bvid, { ...item, keywords: previous ? previous.keywords : [watch.channel.name || String(watch.channel.mid)] })
    }
  }
  const result = await finishScan({
    found, warnings, source: { via: 'api', identity: 'channel', account: null },
    watch, bili, fansCache, clock, signal, pause, onProgress, now, total
  })
  /** The channel's own pattern notes: only meaningful once there is more than a couple of videos. */
  if (result.matched.length >= 3) {
    result.analysis = {
      buckets: splitBuckets(result.matched),
      patterns: titlePatterns(result.matched),
      formula: channelFormula(result.matched)
    }
  }
  return result
}

async function finishScan({ found, warnings, source, watch, bili, fansCache, clock, signal, pause, onProgress, now }) {
  const candidates = [...found.values()].filter(video => preFilter(video, watch, now))
    .sort((left, right) => right.play - left.play).slice(0, MAX_CANDIDATES)
  const fans = {}
  const mids = [...new Set(candidates.map(video => video.mid).filter(mid => mid > 0))]
  let fetched = 0
  for (const [index, mid] of mids.entries()) {
    const cached = fansCache[mid]
    if (Number.isFinite(cached?.follower) && now - cached.fetchedAt < FANS_TTL_MS) { fans[mid] = cached; continue }
    if (fetched++) await pause('fans', signal)
    try {
      const card = await bili.uploader(mid, signal)
      fans[mid] = { ...card, fetchedAt: clock() }
    }
    catch (error) {
      if (signal?.aborted) throw error
      warnings.add('FANS_PARTIAL')
      if (error?.code === 'BILIBILI_RATE_LIMITED') break
    }
    onProgress?.({ phase: 'fans', done: index + 1, total: mids.length })
  }
  let enriched = candidates.map(video => ({
    ...video,
    fans: fans[video.mid]?.follower ?? null,
    official: fans[video.mid]?.official ?? null,
    officialTitle: fans[video.mid]?.title ?? null
  }))
  const fansFiltered = enriched.filter(video => watch.maxFans <= 0 || (video.fans !== null && video.fans <= watch.maxFans))
  const withStats = await enrichStats(fansFiltered, { bili, signal, pause, warnings, now })
  const matched = withStats.filter(video => matches(video, watch, now))
  return { searched: found.size, candidates: enriched.length, matched, fans, warnings: [...warnings], source }
}

/** One batch call for the videos that already passed every search filter, plus the global ranking list. */
async function enrichStats(videos, { bili, signal, pause, warnings, now }) {
  if (!videos.length) return videos
  const stats = {}
  const ranking = {}
  if (bili.stats) {
    try {
      Object.assign(stats, await bili.stats(videos.map(video => ({ aid: video.aid, bvid: video.bvid })), signal))
    } catch (error) {
      if (signal?.aborted) throw error
      warnings.add('STATS_PARTIAL')
    }
  }
  if (bili.ranking) {
    try { Object.assign(ranking, await bili.ranking(signal)) } catch (error) {
      if (signal?.aborted) throw error
      warnings.add('RANK_PARTIAL')
    }
  }
  await pause('stats', signal)
  return videos.map(video => {
    const extra = stats[video.bvid] || {}
    return {
      ...video,
      coin: extra.coin ?? video.coin ?? null,
      share: extra.share ?? video.share ?? null,
      favorite: extra.favorite ?? video.favorite ?? 0,
      like: extra.like ?? video.like ?? 0,
      comment: extra.comment ?? video.comment ?? 0,
      danmaku: extra.danmaku ?? video.danmaku ?? 0,
      copyright: extra.copyright ?? video.copyright ?? null,
      rank: ranking[video.bvid] || video.rank || null
    }
  })
}

/** Merge one scan into persistent state and return the run statistics. */
export function applyScan(state, watchId, scan, now) {
  const watch = state.watches.find(item => item.id === watchId)
  if (!watch) throw new WorkbenchError('The watch was removed.', 404, 'WATCH_NOT_FOUND')
  Object.assign(state.fans, scan.fans)
  const seen = new Set(watch.seen || [])
  const fresh = []
  for (const video of scan.matched) {
    const previous = state.videos[video.bvid]
    if (!seen.has(video.bvid)) fresh.push(video.bvid)
    const merged = mergeVideo(previous, video)
    const history = addSnapshot(previous?.history, {
      at: now, play: video.play, like: video.like, coin: video.coin, favorite: video.favorite,
      share: video.share, comment: video.comment, danmaku: video.danmaku, rank: video.rank?.now
    })
    state.videos[video.bvid] = {
      ...merged, history, firstSeenAt: previous?.firstSeenAt ?? now, lastSeenAt: now,
      ...(previous?.summary ? { summary: previous.summary } : {})
    }
  }
  watch.seen = [...seen, ...fresh]
  const stored = scan.matched.map(video => state.videos[video.bvid]).filter(Boolean)
  const engagement = stored.map(video => engagementOf(video)).filter(value => Number.isFinite(value))
  const speeds = stored.map(video => velocityOf(video, now)?.perHour ?? null).filter(value => Number.isFinite(value))
  const stats = {
    searched: scan.searched,
    candidates: scan.candidates,
    matched: scan.matched.length,
    fresh: fresh.length,
    engagement: engagement.length ? Math.round(engagement.reduce((sum, value) => sum + value, 0) / engagement.length * 10000) / 10000 : null,
    velocity: speeds.length ? Math.round(Math.max(...speeds)) : null
  }
  watch.lastRun = {
    at: now, matched: scan.matched.map(video => video.bvid), fresh, stats, warnings: scan.warnings, source: scan.source || null,
    ...(scan.analysis ? { analysis: scan.analysis } : {})
  }
  return stats
}
