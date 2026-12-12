import { spawn } from 'node:child_process'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import { isAbort, WorkbenchError } from './errors.js'
import { USER_AGENT } from './bilibili.js'

export const PLATFORMS = ['youtube', 'tiktok', 'reddit', 'x']
export const PLATFORM_LABELS = { youtube: 'YouTube', tiktok: 'TikTok', reddit: 'Reddit', x: 'X' }
/** Monid's free tier is shared by all four platforms: 50 calls an hour, 200 a day. */
export const FREE_QUOTA = { hour: 50, day: 200 }
/**
 * Monid's Reddit lane takes a subreddit, not a query. These three cover rural life, farming and
 * small towns closely enough that a Chinese 赶集 query still gets a useful overseas comparison.
 */
export const DEFAULT_SUBREDDITS = ['homesteading', 'farming', 'urbanhomestead']
export const MAX_ITEMS = 12
/**
 * Each Monid lane caps `limit` on its own side and rejects anything larger with a 400,
 * so the request body is clamped per platform instead of using MAX_ITEMS everywhere.
 */
export const LANE_LIMIT = { youtube: 10, tiktok: 20, reddit: 25, x: 10 }
export const MONID_RECORD = credentialKey('dsh-video-workbench', 'monid')
/** Records carry their own kind and payload; a bare `{ key }` is rejected on load as missing a kind. */
export const monidRecord = key => ({ kind: 'grant', payload: { key } })
const MONID_API = 'https://api.monid.ai'
const PROVIDER = 'sft'
const ENDPOINTS = {
  youtube: '/free/youtube/search',
  tiktok: '/free/tiktok/search',
  reddit: '/free/reddit/subreddit-posts',
  x: '/free/x/search'
}
const POLL_GAP_MS = 1500
const RUN_TIMEOUT_MS = 120_000
/** Six free lanes run at once and Monid queues them, so a lane can legitimately wait past 20s. */
const HTTP_TIMEOUT_MS = 35_000
const STDOUT_LIMIT = 4_000_000
const YTDLP_TIMEOUT_MS = 45_000
const OVERFLOW_KEYS = new Set(['download_link', 'content_type', 'link_expires_at', 'file_expires_at'])

const number = value => Number.isFinite(value) && value >= 0 ? Math.round(value) : null
/**
 * Views, likes and comments arrive as `0` when the lane could not read them, which the UI would otherwise
 * print as a real "0 赞" next to a 200k-view video. A true zero is not worth showing anyway.
 */
const count = value => Number.isFinite(value) && value > 0 ? Math.round(value) : null
const text = (value, maximum) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maximum) : ''
const httpsUrl = value => typeof value === 'string' && /^https:\/\/[^\s]+$/.test(value) ? value : ''

/**
 * Monid wraps each answer differently per endpoint, so the list is found by shape rather than by a fixed path.
 * Only the first non-empty array of objects is taken; anything else is treated as no results.
 */
export function firstRows(payload, depth = 0) {
  if (depth > 6 || !payload || typeof payload !== 'object') return []
  if (Array.isArray(payload)) return payload.length && typeof payload[0] === 'object' && payload[0] ? payload : []
  for (const value of Object.values(payload)) {
    const rows = firstRows(value, depth + 1)
    if (rows.length) return rows
  }
  return []
}

export function sortByPlay(items) {
  return items.slice().sort((left, right) => {
    /** Reddit has no play count; its score is the only comparable number. */
    const a = left.play === null || left.play === undefined ? left.likes === null || left.likes === undefined ? -1 : left.likes : left.play
    const b = right.play === null || right.play === undefined ? right.likes === null || right.likes === undefined ? -1 : right.likes : right.play
    if (a !== b) return b - a
    return left.title.localeCompare(right.title)
  })
}

/** Monid returns some handles percent-encoded; showing %E5%86%9C would just look broken. */
function readable(value) {
  const clean = text(value, 200)
  if (!clean.includes('%')) return text(clean, 80)
  try { return text(decodeURIComponent(clean), 80) } catch { return text(clean, 80) }
}

function authorOf(raw) {
  const author = raw?.author
  if (author && typeof author === 'object') return readable(author.handle || author.displayName || author.name)
  if (typeof author === 'string') return readable(author)
  return readable(raw?.channel?.name || raw?.channel)
}

/** A YouTube or TikTok row. `play` stays null when the platform did not report views. */
export function normalizeVideo(raw, platform) {
  if (!raw || typeof raw !== 'object') return null
  const url = httpsUrl(raw.url)
  const title = text(platform === 'tiktok' ? raw.text || raw.title : raw.title, 200)
  if (!url || !title) return null
  return {
    platform,
    id: text(raw.id || raw.videoId, 64) || url,
    title,
    author: authorOf(raw),
    play: count(raw.views ?? raw.viewCount ?? raw.playCount),
    likes: count(raw.likes ?? raw.likeCount),
    duration: number(raw.durationSeconds ?? raw.duration),
    comments: count(raw.comments ?? raw.commentCount),
    publishedAt: typeof raw.postedAt === 'string' && Number.isFinite(Date.parse(raw.postedAt)) ? Date.parse(raw.postedAt) : null,
    thumbnail: httpsUrl(raw.thumbnailUrl),
    url
  }
}

export function normalizePost(raw) {
  if (!raw || typeof raw !== 'object') return null
  const url = httpsUrl(raw.url)
  const title = text(raw.title, 200)
  if (!url || !title) return null
  const score = count(raw.likes ?? raw.score ?? raw.ups)
  return {
    platform: 'reddit',
    id: text(raw.id, 64) || url,
    title,
    author: text(raw.subreddit ? `r/${raw.subreddit}`.replace(/^r\/r\//, 'r/') : '', 80),
    /** Reddit reports a score, not plays; leaving `play` empty keeps the two from being summed twice. */
    play: null,
    likes: score,
    duration: null,
    comments: count(raw.comments ?? raw.numComments ?? raw.num_comments),
    publishedAt: null,
    thumbnail: '',
    url
  }
}

export function normalizeXPost(raw) {
  if (!raw || typeof raw !== 'object') return null
  const url = httpsUrl(raw.url)
  const source = typeof raw.text === 'string' ? raw.text.replace(/\s+/g, ' ').trim() : ''
  const title = source.replace(/(?:^|\s)https:\/\/t\.co\/\S+$/i, '').trim().slice(0, 200)
  if (!url || !title) return null
  const handle = readable(raw.author?.handle)
  const displayName = readable(raw.author?.displayName)
  const author = handle ? `@${handle.replace(/^@/, '')}` : displayName
  return {
    platform: 'x',
    id: text(raw.id, 64) || url,
    title,
    author,
    play: count(raw.views),
    likes: count(raw.likes),
    duration: null,
    comments: count(raw.comments),
    publishedAt: typeof raw.postedAt === 'string' && Number.isFinite(Date.parse(raw.postedAt)) ? Date.parse(raw.postedAt) : null,
    thumbnail: httpsUrl(raw.thumbnailUrl),
    url,
    reposts: count(raw.reposts)
  }
}

export function normalize(platform, payload) {
  if (platform === 'reddit') return firstRows(payload).map(normalizePost).filter(Boolean)
  if (platform === 'x') return firstRows(payload).map(normalizeXPost).filter(Boolean)
  return firstRows(payload).map(raw => normalizeVideo(raw, platform)).filter(Boolean)
}

function mergeRows(lists) {
  const seen = new Set()
  const out = []
  for (const item of lists.flat()) {
    if (seen.has(item.url)) continue
    seen.add(item.url)
    out.push(item)
  }
  return out
}

function quotaError(message) {
  if (/rate limited\.?\s*retry after (\d+)/i.test(message)) {
    const seconds = Number(RegExp.$1)
    const wait = seconds >= 60 ? `约 ${Math.ceil(seconds / 60)} 分钟` : `${seconds} 秒`
    return new WorkbenchError(`免费额度暂时用完（每小时 50 次），${wait}后恢复。`, 429, 'CROSS_QUOTA')
  }
  return null
}

export function createCross({ ctx = null, settings = async () => ({}), tools = null, fetchImpl = fetch, spawnImpl = spawn, clock = Date.now, logger } = {}) {
  let cached = { at: 0, value: null }

  async function monidKey() {
    if (!ctx?.credentials?.readRecord) return ''
    try {
      const record = await ctx.credentials.readRecord(MONID_RECORD)
      const key = record?.payload?.key ?? record?.key
      return typeof key === 'string' ? key.trim() : ''
    } catch { return '' }
  }

  async function ytDlp() {
    if (typeof tools !== 'function') return null
    try { return (await tools())?.ytDlp || null } catch { return null }
  }

  function request(path, init, signal) {
    return fetchImpl(`${MONID_API}${path}`, {
      ...init,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(HTTP_TIMEOUT_MS)]) : AbortSignal.timeout(HTTP_TIMEOUT_MS)
    })
  }

  async function bearer(signal) {
    const key = await monidKey()
    if (!key) throw new WorkbenchError('Add a Monid key in settings to benchmark.', 409, 'CROSS_KEY_REQUIRED')
    return { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'user-agent': 'dsh-video-workbench/1.0' }
  }

  /** Monid answers 202 with a run id, then the result has to be polled; the caller never sees that detail. */
  async function monidRun(endpoint, input, { using = null, wait = true } = {}) {
    const headers = using
      ? { authorization: `Bearer ${using}`, 'content-type': 'application/json', 'user-agent': 'dsh-video-workbench/1.0' }
      : await bearer()
    const started = await request('/v1/run', {
      method: 'POST',
      headers,
      body: JSON.stringify({ provider: PROVIDER, endpoint, input: { body: input } })
    }, null)
    const start = await started.json().catch(() => null)
    if (!wait) {
      if (!started.ok || !start?.runId) {
        const message = text(start?.error?.message || start?.message, 300)
        throw quotaError(message) || new WorkbenchError(
          started.status === 401 ? 'Monid rejected the key.' : message || 'Monid could not start the call.',
          started.status === 401 ? 409 : 502,
          started.status === 401 ? 'CROSS_KEY_INVALID' : 'CROSS_FAILED'
        )
      }
      /** The run is left to finish on Monid's side; a smoke test only needs the accepted start. */
      return { runId: start.runId, status: start.status || 'QUEUED' }
    }
    if (!started.ok || !start?.runId) {
      const message = text(start?.error?.message || start?.message, 300)
      throw quotaError(message) || new WorkbenchError(
        started.status === 401 ? 'Monid rejected the key.' : message || 'Monid could not start the call.',
        started.status === 401 ? 409 : 502,
        started.status === 401 ? 'CROSS_KEY_INVALID' : 'CROSS_FAILED'
      )
    }
    const deadline = clock() + RUN_TIMEOUT_MS
    let run = start
    while (!['COMPLETED', 'FAILED'].includes(run?.status) && clock() < deadline) {
      await new Promise(resolve => setTimeout(resolve, POLL_GAP_MS))
      /** Polling gets its own budget: a long lane must not be judged by the caller's signal. */
      const polled = await request(`/v1/runs/${encodeURIComponent(start.runId)}`, { headers }, null)
      const body = await polled.json().catch(() => null)
      if (body?.runId) run = body
      else if (!polled.ok) throw new WorkbenchError('Monid stopped responding.', 502, 'CROSS_FAILED')
    }
    if (run?.status !== 'COMPLETED') throw new WorkbenchError('The benchmark call timed out.', 502, 'CROSS_TIMEOUT')
    const response = run.providerResponse || {}
    const output = response.data ?? run.output ?? null
    if ((response.httpStatus || 0) >= 400) {
      const message = text(output?.message || output?.error?.message || (typeof output?.error === 'string' ? output.error : ''), 300)
      throw quotaError(message) || new WorkbenchError(message || 'The platform returned an error.', 502, 'CROSS_FAILED')
    }
    /** Large payloads come back as a signed file link instead of inline JSON. */
    const values = output && typeof output === 'object' && !Array.isArray(output) ? Object.values(output) : []
    if (values.length === 1 && values[0] && typeof values[0] === 'object' && Object.keys(values[0]).every(key => OVERFLOW_KEYS.has(key)) && httpsUrl(values[0].download_link)) {
      const file = await fetchImpl(values[0].download_link)
      if (!file.ok) throw new WorkbenchError('The benchmark payload could not be downloaded.', 502, 'CROSS_FAILED')
      return file.json()
    }
    return output
  }

  function run(bin, args, signal) {
    const child = spawnImpl(bin, args, { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true })
    const timer = setTimeout(() => child.kill?.(), YTDLP_TIMEOUT_MS)
    const abort = () => child.kill?.()
    signal?.addEventListener?.('abort', abort, { once: true })
    return new Promise((resolve, reject) => {
      let out = ''
      let settled = false
      const done = (error, value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener?.('abort', abort)
        if (error) reject(error)
        else resolve(value)
      }
      child.stdout?.setEncoding?.('utf8')
      child.stdout?.on?.('data', chunk => {
        out += chunk
        if (out.length > STDOUT_LIMIT) {
          child.kill?.()
          done(new WorkbenchError('The benchmark output is too large.', 502, 'CROSS_TOO_LARGE'))
        }
      })
      child.on('error', error => done(error))
      child.on('close', code => done(null, { code, out }))
    })
  }

  /** No key fallback: yt-dlp can still search YouTube for free, which keeps the panel useful on first run. */
  async function localYouTube(query, limit, signal) {
    const bin = await ytDlp()
    if (!bin) throw new WorkbenchError('yt-dlp is missing.', 503, 'YTDLP_MISSING')
    const { code, out } = await run(bin, [
      '--no-update', '--no-warnings', '--flat-playlist', '--dump-single-json',
      '--socket-timeout', '20', `ytsearch${Math.min(limit * 2, 24)}:${query}`
    ], signal)
    if (code !== 0 && !out.trim()) throw new WorkbenchError('YouTube search failed.', 502, 'CROSS_FAILED')
    let data
    try { data = JSON.parse(out) } catch { return [] }
    const entries = Array.isArray(data?.entries) ? data.entries : []
    return sortByPlay(entries.flatMap(entry => {
      if (!entry || typeof entry.id !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(entry.id)) return []
      const title = text(entry.title, 200)
      if (!title) return []
      return [{
        platform: 'youtube',
        id: entry.id,
        title,
        author: text(entry.channel || entry.uploader, 80),
        play: number(entry.view_count),
        likes: null,
        duration: number(entry.duration),
        comments: null,
        publishedAt: null,
        thumbnail: '',
        url: `https://www.youtube.com/watch?v=${entry.id}`
      }]
    })).slice(0, limit)
  }

  async function searchPlatform(platform, query, subreddits, limit, hasKey, signal) {
    const cap = LANE_LIMIT[platform] || MAX_ITEMS
    const want = Math.max(1, Math.min(limit, cap))
    if (platform === 'reddit') {
      if (!hasKey) throw new WorkbenchError('Reddit needs a Monid key.', 409, 'CROSS_KEY_REQUIRED')
      const list = (subreddits.length ? subreddits : DEFAULT_SUBREDDITS).slice(0, 3)
      /** A subreddit Monid cannot find answers 404 for that lane only; the others must still come back. */
      const pages = await Promise.all(list.map(async subreddit => {
        try {
          return await monidRun(ENDPOINTS.reddit, {
            subreddit: subreddit.replace(/^r\//i, ''), sort: 'top', postedWithin: 'this-month', limit: want
          })
        } catch (error) {
          if (error?.code === 'CROSS_QUOTA' || error?.code === 'CROSS_KEY_INVALID') throw error
          logger?.warn?.('video-workbench: subreddit skipped; subreddit=%s message=%s', subreddit, error?.message || error)
          return []
        }
      }))
      return sortByPlay(mergeRows(pages.map(page => normalize('reddit', page)))).slice(0, want)
    }
    if (!hasKey) {
      if (platform === 'youtube') return localYouTube(query, want, signal)
      throw new WorkbenchError(`${platform === 'x' ? 'X' : 'TikTok'} needs a Monid key.`, 409, 'CROSS_KEY_REQUIRED')
    }
    const body = platform === 'tiktok'
      ? { query, limit: want, sortBy: 'most-liked', postedWithin: 'this-month' }
      : { query, limit: want }
    return sortByPlay(normalize(platform, await monidRun(ENDPOINTS[platform], body))).slice(0, want)
  }

  return {
    /** Whether each lane can run, so the panel can ask for a key before pressing search. */
    async status(force = false) {
      if (!force && cached.value && clock() - cached.at < 30_000) return cached.value
      const [key, bin] = await Promise.all([monidKey(), ytDlp()])
      const value = { monid: Boolean(key), ytdlp: Boolean(bin), quota: FREE_QUOTA }
      cached = { at: clock(), value }
      return value
    },

      /** Saving a key runs one tiny YouTube query first, so a typo never gets stored as "configured". */
      async verify(key) {
        const clean = typeof key === 'string' ? key.trim() : ''
        if (!clean) throw new WorkbenchError('Paste a Monid key first.', 400, 'CROSS_KEY_INVALID')
        await monidRun(ENDPOINTS.youtube, { query: 'cooking', limit: 1 }, { using: clean, wait: false })
        return true
      },

    /** Every platform runs in parallel; one failure is reported beside the others instead of sinking the batch. */
    async search({ query, queries = {}, platforms = PLATFORMS, subreddits = [], limit = MAX_ITEMS } = {}, signal) {
      const wanted = platforms.filter(name => PLATFORMS.includes(name))
      const requested = wanted.length ? wanted : PLATFORMS
      const clean = text(query, 120)
      const overrides = requested.map(platform => text(queries?.[platform], 120))
      if (!clean && overrides.some(value => !value)) throw new WorkbenchError('Type what to benchmark.', 400, 'CROSS_QUERY_REQUIRED')
      const hasKey = Boolean(await monidKey())
      const groups = await Promise.all(requested.map(async (platform, index) => {
        try {
          return { platform, items: await searchPlatform(platform, overrides[index] || clean, subreddits, limit, hasKey, signal) }
        } catch (error) {
          /** A cancelled scan and a slow lane are different: only the caller's own signal means cancelled. */
          if (signal?.aborted) return { platform, items: [], error: 'CROSS_ABORTED' }
          if (isAbort(error)) return { platform, items: [], error: 'CROSS_TIMEOUT' }
          if (error instanceof WorkbenchError) return { platform, items: [], error: error.code, message: error.message }
          logger?.warn?.('video-workbench: benchmark failed; platform=%s message=%s', platform, error?.message || error)
          return { platform, items: [], error: 'CROSS_FAILED' }
        }
      }))
      return { at: clock(), query: clean, monid: hasKey, groups }
    }
  }
}

/** A compact block for the topic model: only numbers the platform reported, so nothing can be invented. */
export function benchmarkDigest(groups, limit = 4) {
  const lines = []
  for (const group of groups || []) {
    const label = PLATFORM_LABELS[group?.platform]
    if (!label) continue
    const items = Array.isArray(group.items) ? group.items.slice(0, limit) : []
    if (!items.length) continue
    const unit = group.platform === 'reddit' || group.platform === 'x' ? '赞' : '播放'
    /** Reddit's score lives in `likes`; falling back keeps the digest from reading 未显示 for every post. */
    const amount = item => {
      const value = unit === '赞' && item.play === null ? item.likes : item.play ?? item.likes
      return Number.isFinite(value) ? `${value} ${unit}` : '未显示'
    }
    lines.push(`${label}：${items.map(item => `${item.title}（${amount(item)}）`).join('；')}`)
  }
  return lines.length ? `【跨平台对标】\n${lines.join('\n')}` : ''
}
