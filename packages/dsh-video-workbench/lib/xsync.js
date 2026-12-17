import { spawn } from 'node:child_process'
import { WorkbenchError } from './errors.js'
import { failureMessage } from './downloads.js'
import { LIMITS } from './store.js'

export const X_SOURCES = ['likes', 'bookmarks']
export const DEFAULT_THEME = '萌宠'
export const SYNC_LIMITS = { min: 10, max: 500, default: 100 }

const TIMEOUT_MS = 5 * 60_000
const OUTPUT_LIMIT = 32 * 1024 * 1024
const ERROR_LIMIT = 8192
const HANDLE = /^[A-Za-z0-9_]{1,15}$/
const TWEET_ID = /^\d{1,30}$/
const RESERVED_HANDLES = new Set(['home', 'explore', 'search', 'settings', 'notifications', 'messages', 'i', 'intent', 'share', 'login', 'signup'])

const CAT_TERMS = ['猫', '猫咪', '猫猫', '小猫', '橘猫', '三花', '狸花', '喵', '喵星人', 'cat', 'cats', 'kitten', 'kittens', 'kitty', 'meow']
const DOG_TERMS = ['狗', '狗狗', '小狗', '狗子', '柯基', '柴犬', '金毛', '哈士奇', '边牧', '汪', '汪星人', 'dog', 'dogs', 'puppy', 'puppies', 'bark']
const PET_TERMS = ['萌宠', '宠物', ...CAT_TERMS, ...DOG_TERMS, 'pet', 'pets', 'paw', 'paws']
const FUNNY_TERMS = ['搞笑', '爆笑', '笑死', '沙雕', '整活', 'funny', 'comedy', 'meme', 'hilarious', 'lol']

const clean = (value, limit = 240) => typeof value === 'string'
  ? value.replace(/[\0-\x1f\x7f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit)
  : ''
const finite = value => {
  const number = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN
  return Number.isFinite(number) ? number : null
}
const count = value => {
  const number = finite(value)
  return number !== null && number >= 0 ? Math.round(number) : null
}
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const unique = list => [...new Set(list.filter(Boolean))]

export function normalizeXHandle(value) {
  if (typeof value !== 'string') return null
  let text = value.trim()
  if (!text) return null
  try {
    if (/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\//i.test(text)) {
      const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
      text = url.pathname.split('/').filter(Boolean)[0] || ''
    }
  } catch { return null }
  text = text.replace(/^@+/, '').split(/[/?#]/)[0].trim()
  if (!HANDLE.test(text) || RESERVED_HANDLES.has(text.toLowerCase())) return null
  return text
}

function themeTokens(theme) {
  const raw = clean(theme, 40)
  if (!raw) return []
  const words = raw.split(/[,，、\s/|]+/).map(word => word.trim()).filter(Boolean)
  const terms = new Set(words.map(word => word.toLocaleLowerCase()))
  const lower = raw.toLocaleLowerCase()
  if (/萌宠|宠物|猫狗|pet/.test(lower)) for (const term of PET_TERMS) terms.add(term)
  if (/猫|cat|kitty|kitten|meow/.test(lower)) for (const term of CAT_TERMS) terms.add(term)
  if (/狗|dog|puppy|bark|汪/.test(lower)) for (const term of DOG_TERMS) terms.add(term)
  if (/搞笑|爆笑|笑死|funny|comedy|meme|lol/.test(lower)) for (const term of FUNNY_TERMS) terms.add(term)
  return [...terms].slice(0, 60)
}

function hasTerm(haystack, term) {
  const needle = term.toLocaleLowerCase()
  if (/^[a-z0-9]+$/.test(needle)) {
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegex(needle)}(?:$|[^a-z0-9])`).test(haystack)
  }
  return haystack.includes(needle)
}

export function matchTheme(text, theme) {
  const terms = themeTokens(theme)
  if (!terms.length) return { matched: true, terms: [] }
  const haystack = clean(text, 2000).toLocaleLowerCase()
  const hits = terms.filter(term => hasTerm(haystack, term)).slice(0, 10)
  return { matched: hits.length > 0, terms: hits }
}

function hashtags(text) {
  const tags = []
  for (const match of String(text || '').matchAll(/#([\p{L}\p{N}_]+)/gu)) {
    const tag = clean(match[1], 30)
    if (tag && !tags.includes(tag)) tags.push(tag)
    if (tags.length >= 10) break
  }
  return tags
}

function tweetedAt(id) {
  if (!TWEET_ID.test(id)) return null
  try {
    const value = (BigInt(id) >> 22n) + 1288834974657n
    const number = Number(value)
    return Number.isFinite(number) && number > 0 ? number : null
  } catch { return null }
}

function publishedAt(value, id) {
  if (typeof value === 'string' && value.trim()) {
    const normalized = value.trim().replace(' ', 'T')
    const parsed = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(normalized) ? normalized : `${normalized}Z`)
    if (Number.isFinite(parsed)) return parsed
  }
  return tweetedAt(id)
}

function candidateFor(post, theme) {
  const meta = post.meta
  const best = [...post.videos].sort((left, right) => (right.bitrate || 0) - (left.bitrate || 0) || (right.width || 0) * (right.height || 0) - (left.width || 0) * (left.height || 0))[0]
  const handle = clean(meta.author?.name || meta.user?.name || '', 30).replace(/^@/, '')
  const text = clean(meta.content || meta.description || best.description || '', 500)
  const tags = hashtags(text)
  const preview = post.previews.find(item => typeof item.url === 'string' && /^https:\/\/pbs\.twimg\.com\//.test(item.url))
  const sensitive = meta.sensitive === true || (Array.isArray(meta.sensitive_flags) && meta.sensitive_flags.length > 0)
  const base = {
    id: post.id,
    url: `https://x.com/i/status/${post.id}`,
    text,
    author: clean(meta.author?.nick || meta.user?.nick || handle, 100),
    authorHandle: HANDLE.test(handle) ? handle : '',
    authorDescription: clean(meta.author?.description || meta.user?.description || '', 240),
    publishedAt: publishedAt(meta.date, post.id),
    duration: finite(best.duration),
    width: finite(best.width),
    height: finite(best.height),
    thumbnail: preview?.url || null,
    mediaCount: post.videos.length,
    metrics: {
      play: count(meta.view_count),
      like: count(meta.favorite_count),
      repost: count(meta.retweet_count),
      reply: count(meta.reply_count)
    },
    tags,
    sensitive
  }
  const themeResult = matchTheme([text, tags.join(' '), base.authorDescription].filter(Boolean).join('\n'), theme)
  return { ...base, theme: clean(theme, 40), themeMatched: !sensitive && themeResult.matched, themeTerms: themeResult.terms }
}

export function parseGalleryOutput(raw, { theme = DEFAULT_THEME, limit = SYNC_LIMITS.default } = {}) {
  let data
  try {
    if (typeof raw !== 'string') data = raw
    else {
      const text = raw.trim() || '[]'
      const safe = text.replace(/("(?:tweet_id|conversation_id|quote_id|quoted_id|reply_id|retweet_id|source_id)"\s*:\s*)(\d{16,})|"(?:\\.|[^"\\])*"/g,
        (match, key, digits) => key ? `${key}"${digits}"` : match)
      data = JSON.parse(safe)
    }
  }
  catch { throw new WorkbenchError('gallery-dl returned unreadable metadata.', 502, 'X_PARSE_FAILED') }
  if (!Array.isArray(data)) throw new WorkbenchError('gallery-dl returned unreadable metadata.', 502, 'X_PARSE_FAILED')
  const posts = new Map()
  const ensure = (meta) => {
    const id = String(meta?.tweet_id ?? '').trim()
    if (!TWEET_ID.test(id)) return null
    let post = posts.get(id)
    if (!post) {
      post = { id, meta: { ...meta }, videos: [], previews: [] }
      posts.set(id, post)
    } else {
      for (const [key, value] of Object.entries(meta)) if (value !== null && value !== undefined) post.meta[key] = value
    }
    return post
  }
  for (const entry of data) {
    if (!Array.isArray(entry)) continue
    const [kind, first, second] = entry
    if (kind < 0 && first && typeof first === 'object' && (first.error || first.message)) {
      const message = clean(first.message || first.error || 'X could not read this timeline.', 240)
      const code = /401|403|login|cookie|unauth/i.test(message) ? 'X_AUTH_REQUIRED' : 'X_TIMELINE_UNAVAILABLE'
      throw new WorkbenchError(message, 502, code)
    }
    if (kind === 2 && first && typeof first === 'object') {
      ensure(first)
      continue
    }
    if (kind !== 3 || typeof first !== 'string' || !second || typeof second !== 'object') continue
    const post = ensure(second)
    if (!post) continue
    const type = clean(second.type, 24)
    const media = {
      url: first,
      type,
      bitrate: finite(second.bitrate),
      duration: finite(second.duration),
      width: finite(second.width),
      height: finite(second.height),
      extension: clean(second.extension, 12),
      description: clean(second.description, 240)
    }
    if (type === 'video' || type === 'animated_gif' || (withoutType(second) && media.extension === 'mp4')) post.videos.push(media)
    else if (type === 'preview') post.previews.push(media)
  }
  const candidates = []
  for (const post of posts.values()) {
    if (!post.videos.length) continue
    candidates.push(candidateFor(post, theme))
    if (candidates.length >= limit) break
  }
  return { fetched: posts.size, videos: candidates.length, candidates }
}

function withoutType(meta) {
  return !meta.type || meta.type === 'video' || meta.type === 'animated_gif'
}

export function xTargetUrl(source, handle) {
  return source === 'likes'
    ? `https://x.com/${encodeURIComponent(normalizeXHandle(handle) || '')}/likes`
    : 'https://x.com/i/bookmarks'
}

export function galleryArgs({ url, browser, limit }) {
  return [
    '--simulate', '--dump-json',
    '--cookies-from-browser', browser,
    '--option', 'extractor.twitter.previews=true',
    '--option', 'extractor.twitter.videos=true',
    '--option', 'extractor.twitter.retweets=false',
    '--option', 'extractor.twitter.articles=false',
    '--option', 'extractor.twitter.showreplies=false',
    '--option', 'extractor.twitter.showmore=false',
    '--post-range', `1-${limit}`,
    '--sleep-request', '1',
    '--sleep-429', '30',
    '--http-timeout', '30',
    url
  ]
}

export function resyncTheme(candidates, theme) {
  return candidates.map(candidate => {
    const result = matchTheme([candidate.text, ...(candidate.tags || []), candidate.authorDescription].filter(Boolean).join('\n'), theme)
    return { ...candidate, theme: clean(theme, 40), themeMatched: !candidate.sensitive && result.matched, themeTerms: result.terms }
  })
}

export function createXSync({ store, tools = async () => ({}), spawnImpl = spawn, clock = Date.now, logger, timeoutMs = TIMEOUT_MS, outputLimit = OUTPUT_LIMIT, errorLimit = ERROR_LIMIT }) {
  let job = null
  let disposed = false

  function libraryUrls(state) {
    return new Set((Array.isArray(state.inspirations) ? state.inspirations : [])
      .map(item => item?.url)
      .filter(url => typeof url === 'string' && url))
  }

  function tally(list) {
    return {
      total: list.length,
      matched: list.filter(item => item.themeMatched).length,
      pending: list.filter(item => item.status === 'pending').length,
      pendingMatched: list.filter(item => item.status === 'pending' && item.themeMatched).length,
      imported: list.filter(item => item.status === 'imported').length,
      ignored: list.filter(item => item.status === 'ignored').length
    }
  }

  function parseIds(ids, maximum = LIMITS.xCandidates) {
    const wanted = new Set(Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && TWEET_ID.test(id)) : [])
    if (!wanted.size) throw new WorkbenchError('Select at least one X video.', 400, 'X_SELECTION_EMPTY')
    if (wanted.size > maximum) throw new WorkbenchError('Too many X videos were selected.', 400, 'X_SELECTION_TOO_MANY')
    return wanted
  }

  async function view(state) {
    const x = state.xSync
    const library = libraryUrls(state)
    const candidates = (Array.isArray(x.candidates) ? x.candidates : []).map(item => {
      const imported = library.has(item.url)
      const status = imported ? 'imported' : item.ignoredAt ? 'ignored' : 'pending'
      return { ...item, status, inLibrary: imported }
    })
    let found = await Promise.resolve(tools()).catch(() => ({}))
    if (!found?.galleryDl) found = await Promise.resolve(tools(true)).catch(() => ({}))
    return {
      handle: x.handle,
      theme: x.theme,
      last: x.last,
      browser: state.settings?.browserCookies || 'none',
      available: Boolean(found?.galleryDl),
      running: job ? { source: job.source, startedAt: job.startedAt } : null,
      candidates,
      counts: {
        ...tally(candidates),
        bySource: {
          likes: tally(candidates.filter(item => item.source === 'likes')),
          bookmarks: tally(candidates.filter(item => item.source === 'bookmarks'))
        }
      },
      limits: { candidates: LIMITS.xCandidates, import: 50, min: SYNC_LIMITS.min, max: SYNC_LIMITS.max }
    }
  }

  async function writeLast(source, patch) {
    await store.update(draft => {
      draft.xSync.last[source] = {
        at: clock(), fetched: 0, videos: 0, added: 0, skipped: 0, error: null, message: null, cancelled: false,
        ...patch
      }
    })
  }

  function runGallery(command, args, controller) {
    return new Promise(resolve => {
      let child
      try { child = spawnImpl(command, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }) }
      catch (error) { resolve({ code: -1, stdout: '', stderr: '', error }); return }
      if (job) job.child = child
      let stdout = ''
      let stderr = ''
      let size = 0
      let settled = false
      let timer = null
      const kill = () => {
        child.kill?.('SIGTERM')
        const hard = setTimeout(() => child.kill?.('SIGKILL'), 2000)
        hard.unref?.()
      }
      const finish = value => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        controller.signal.removeEventListener('abort', onAbort)
        if (job?.child === child) job.child = null
        resolve(value)
      }
      const onAbort = () => {
        kill()
        finish({ code: -1, stdout, stderr, aborted: true })
      }
      if (controller.signal.aborted) onAbort()
      else controller.signal.addEventListener('abort', onAbort, { once: true })
      timer = setTimeout(() => { kill(); finish({ code: -1, stdout, stderr, timedOut: true }) }, timeoutMs)
      timer.unref?.()
      child.stdout?.on('data', chunk => {
        size += chunk.length
        if (size > outputLimit) {
          kill()
          finish({ code: -1, stdout, stderr, tooLarge: true })
          return
        }
        stdout += chunk.toString('utf8')
      })
      child.stderr?.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-errorLimit) })
      child.on('error', error => finish({ code: -1, stdout, stderr, error }))
      child.on('close', code => finish({ code, stdout, stderr }))
    })
  }

  function failureOf(outcome) {
    if (outcome.timedOut) return ['X_SYNC_TIMEOUT', 'The X sync took too long.']
    if (outcome.tooLarge) return ['X_SYNC_TOO_LARGE', 'X returned too much data for one sync.']
    if (outcome.error) return ['X_SYNC_FAILED', clean(outcome.error.message || String(outcome.error), 240)]
    const stderr = String(outcome.stderr || '')
    if (/401|403|login|cookie|auth_token|not logged|unauthori[sz]ed/i.test(stderr)) {
      return ['X_AUTH_REQUIRED', 'X login cookies are missing or expired.']
    }
    if (/429|too many requests|rate.?limit/i.test(stderr)) return ['X_RATE_LIMITED', 'X rate limited this sync. Try again later.']
    return ['X_SYNC_FAILED', clean(failureMessage(stderr) || 'gallery-dl could not read this list.', 240)]
  }

  async function runJob({ source, handle, theme, limit, browser, galleryDl, controller }) {
    try {
      const args = galleryArgs({ url: xTargetUrl(source, handle), browser, limit })
      const outcome = await runGallery(galleryDl, args, controller)
      if (disposed) return
      if (job?.cancelled || outcome.aborted) {
        await writeLast(source, { cancelled: true, error: 'X_SYNC_CANCELLED' })
        return
      }
      if (outcome.code !== 0) {
        const [error, message] = failureOf(outcome)
        logger?.warn?.('video-workbench: X sync failed; code=%s', error)
        await writeLast(source, { error, message })
        return
      }
      const parsed = parseGalleryOutput(outcome.stdout, { theme, limit })
      const now = clock()
      await store.update(draft => {
        const x = draft.xSync
        const library = libraryUrls(draft)
        const existing = new Map(x.candidates.map(item => [item.id, item]))
        const seen = new Set(x.seen[source] || [])
        const fresh = []
        let added = 0
        let skipped = 0
        for (const [index, item] of parsed.candidates.entries()) {
          const old = existing.get(item.id)
          if (old) {
            Object.assign(old, item, {
              source: old.source,
              addedAt: old.addedAt ?? now - index,
              isNew: false,
              ...(library.has(item.url) && old.importedAt == null ? { importedAt: now } : {})
            })
            if (seen.has(item.id)) skipped++
            continue
          }
          fresh.push({
            ...item,
            source,
            addedAt: now - index,
            isNew: !seen.has(item.id),
            ignoredAt: null,
            importedAt: library.has(item.url) ? now : null
          })
          added++
          if (seen.has(item.id)) skipped++
        }
        const merged = [...fresh, ...x.candidates]
        const pending = merged.filter(item => !item.ignoredAt && !library.has(item.url))
        const processed = merged.filter(item => item.ignoredAt || library.has(item.url))
        x.candidates = [...pending, ...processed].slice(0, LIMITS.xCandidates)
        x.seen[source] = unique([...(x.seen[source] || []), ...parsed.candidates.map(item => item.id)]).slice(-LIMITS.xSeen)
        x.last[source] = {
          at: now, fetched: parsed.fetched, videos: parsed.videos, added, skipped,
          error: null, message: null, cancelled: false
        }
      })
      logger?.info?.('video-workbench: X sync complete; source=%s videos=%d added=%d', source, parsed.videos, parsed.candidates.length)
    } catch (error) {
      if (disposed) return
      if (error instanceof WorkbenchError) {
        await writeLast(source, { error: error.code, message: error.message.slice(0, 240) }).catch(() => {})
      } else {
        logger?.warn?.('video-workbench: X sync failed: %s', error?.message || error)
        await writeLast(source, { error: 'X_SYNC_FAILED', message: clean(error?.message || 'X sync failed.', 240) }).catch(() => {})
      }
    } finally {
      if (job?.controller === controller) job = null
    }
  }

  async function pick(ids) {
    const wanted = new Set(Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && TWEET_ID.test(id)) : [])
    if (!wanted.size) throw new WorkbenchError('Select at least one X video.', 400, 'X_SELECTION_EMPTY')
    if (wanted.size > 50) throw new WorkbenchError('Import up to 50 X videos at a time.', 400, 'X_SELECTION_TOO_MANY')
    const state = await store.read()
    const library = libraryUrls(state)
    const picked = state.xSync.candidates.filter(item => wanted.has(item.id) && !item.ignoredAt && !library.has(item.url))
    if (!picked.length) throw new WorkbenchError('These X videos are no longer available.', 404, 'X_CANDIDATE_NOT_FOUND')
    return picked
  }

  async function markImported(ids) {
    const wanted = parseIds(ids, 50)
    await store.update(draft => {
      const now = clock()
      for (const item of draft.xSync.candidates) {
        if (!wanted.has(item.id)) continue
        item.importedAt = now
        item.ignoredAt = null
        item.isNew = false
      }
    })
    return view(await store.read())
  }

  async function dismiss(ids) {
    const wanted = parseIds(ids)
    await store.update(draft => {
      const library = libraryUrls(draft)
      const now = clock()
      for (const item of draft.xSync.candidates) {
        if (!wanted.has(item.id) || library.has(item.url)) continue
        item.ignoredAt = now
      }
    })
    return view(await store.read())
  }

  async function restore(ids) {
    const wanted = parseIds(ids)
    await store.update(draft => {
      for (const item of draft.xSync.candidates) {
        if (wanted.has(item.id)) item.ignoredAt = null
      }
    })
    return view(await store.read())
  }

  return {
    async view() {
      return view(await store.read())
    },
    async start(input = {}) {
      if (job) throw new WorkbenchError('An X sync is already running.', 409, 'X_SYNC_RUNNING')
      const state = await store.read()
      const source = input.source
      if (!X_SOURCES.includes(source)) throw new WorkbenchError('Choose likes or bookmarks.', 400, 'X_SOURCE_INVALID')
      const rawLimit = input.limit === undefined || input.limit === null || input.limit === '' ? SYNC_LIMITS.default : Number(input.limit)
      if (!Number.isInteger(rawLimit) || rawLimit < SYNC_LIMITS.min || rawLimit > SYNC_LIMITS.max) {
        throw new WorkbenchError(`Choose a limit from ${SYNC_LIMITS.min} to ${SYNC_LIMITS.max}.`, 400, 'X_LIMIT_INVALID')
      }
      const theme = input.theme === undefined ? (state.xSync.theme ?? DEFAULT_THEME) : clean(input.theme, 40)
      const handleInput = input.handle ?? state.xSync.handle
      const handle = normalizeXHandle(handleInput)
      if (source === 'likes' && !handle) throw new WorkbenchError('Enter a valid X username for likes.', 400, 'X_HANDLE_INVALID')
      if (input.handle !== undefined && !handle) throw new WorkbenchError('Enter a valid X username.', 400, 'X_HANDLE_INVALID')
      const browser = state.settings?.browserCookies || 'none'
      if (!['chrome', 'edge', 'safari', 'firefox'].includes(browser)) {
        throw new WorkbenchError('Choose a browser with an X login in settings.', 409, 'X_BROWSER_REQUIRED')
      }
      const found = await tools(true)
      if (!found?.galleryDl) throw new WorkbenchError('gallery-dl was not found.', 503, 'GALLERYDL_MISSING')
      await store.update(draft => {
        if (handle) draft.xSync.handle = handle
        draft.xSync.theme = theme
        draft.xSync.candidates = resyncTheme(draft.xSync.candidates, theme)
      })
      const controller = new AbortController()
      const created = { controller, child: null, source, startedAt: clock(), cancelled: false }
      job = created
      void runJob({ source, handle: handle || state.xSync.handle, theme, limit: rawLimit, browser, galleryDl: found.galleryDl, controller })
      return view(await store.read())
    },
    async cancel() {
      if (!job) return view(await store.read())
      job.cancelled = true
      job.controller.abort()
      job.child?.kill?.('SIGTERM')
      return view(await store.read())
    },
    pick,
    markImported,
    dismiss,
    remove: dismiss,
    restore,
    async idle() {
      while (job) await new Promise(resolve => setTimeout(resolve, 5))
    },
    dispose() {
      disposed = true
      if (job) {
        job.cancelled = true
        job.controller.abort()
        job.child?.kill?.('SIGTERM')
      }
    }
  }
}
