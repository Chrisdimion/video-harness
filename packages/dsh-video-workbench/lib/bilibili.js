import { createHash } from 'node:crypto'
import { WorkbenchError, isAbort } from './errors.js'
import { DECODE_CONFLICT, DECODE_FAILED, PAGE_TIMEOUT_MS, decodePinia, extractPiniaSource } from './page-search.js'

export const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const API = 'https://api.bilibili.com'
const REQUEST_TIMEOUT_MS = 15000
const KEY_TTL_MS = 6 * 3600 * 1000
const MIXIN_ORDER = [46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38,
  41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52]
const BVID = /^BV[0-9A-Za-z]{10}$/
const RATE_LIMIT_CODES = new Set([-412, -352, -509, -799])
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function mixinKey(imgKey, subKey) {
  const raw = `${imgKey}${subKey}`
  return MIXIN_ORDER.map(index => raw[index] || '').join('').slice(0, 32)
}

/** WBI-signed query string; the signature covers sorted, filtered parameters plus `wts`. */
export function signQuery(params, key, now = Date.now()) {
  const signed = { ...params, wts: Math.floor(now / 1000) }
  const query = Object.keys(signed).sort()
    .map(name => `${encodeURIComponent(name)}=${encodeURIComponent(String(signed[name]).replace(/[!'()*]/g, ''))}`)
    .join('&')
  return `${query}&w_rid=${createHash('md5').update(query + key).digest('hex')}`
}

export function plainText(value, maximum = 500) {
  if (typeof value !== 'string') return ''
  return value.replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] === '#') {
        const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1))
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match
      }
      return ENTITIES[entity.toLowerCase()] ?? match
    })
    .replace(/\s+/g, ' ').trim().slice(0, maximum)
}

export function durationSeconds(value) {
  if (Number.isFinite(value)) return Math.max(0, Math.round(value))
  if (typeof value !== 'string' || !/^\d+(:\d+){0,2}$/.test(value.trim())) return 0
  return value.trim().split(':').reduce((total, part) => total * 60 + Number(part), 0)
}

export const count = value => {
  const number = typeof value === 'string' ? Number(value.replace(/,/g, '')) : value
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : 0
}

/** Counts that the search payload does not always carry stay null so a missing coin never reads as zero. */
export const maybeCount = value => {
  const number = typeof value === 'string' ? Number(value.replace(/,/g, '')) : value
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null
}

export function imageUrl(value) {
  if (typeof value !== 'string' || !value) return ''
  const url = value.startsWith('//') ? `https:${value}` : value.replace(/^http:\/\//, 'https://')
  return /^https:\/\/[a-z0-9.-]+\.(hdslb|bilibili)\.com\//i.test(url) ? url : ''
}

/** Normalize one web search result; returns null for entries that are not regular videos. */
export function normalizeSearchItem(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.bvid !== 'string' || !BVID.test(raw.bvid)) return null
  const tags = [...new Set(String(raw.tag || '').split(',').map(tag => plainText(tag, 40)).filter(Boolean))].slice(0, 20)
  return {
    bvid: raw.bvid,
    aid: count(raw.aid || raw.id),
    mid: count(raw.mid),
    title: plainText(raw.title, 200) || raw.bvid,
    author: plainText(raw.author, 80),
    pic: imageUrl(raw.pic),
    description: plainText(raw.description, 500).replace(/^-$/, ''),
    tags,
    typename: plainText(raw.typename, 40),
    duration: durationSeconds(raw.duration),
    pubdate: count(raw.pubdate) * 1000,
    play: count(raw.play),
    like: count(raw.like),
    coin: maybeCount(raw.coin),
    share: maybeCount(raw.share),
    favorite: count(raw.favorites),
    comment: count(raw.review),
    danmaku: count(raw.video_review ?? raw.danmaku),
    copyright: null,
    rank: null,
    official: null
  }
}

const BATCH_IDS = 40

/** One `medialist` call fills coin, share, favourite and copyright for up to 40 videos. */
export const batchIds = ids => {
  const list = [...new Set((Array.isArray(ids) ? ids : []).filter(id => Number.isFinite(id) && id > 0))]
  const out = []
  for (let index = 0; index < list.length; index += BATCH_IDS) out.push(list.slice(index, index + BATCH_IDS))
  return out
}

/**
 * Video counts from `resource/infos`. Coin, favourite and share come from `cnt_info`, copyright and title from
 * the item itself; `thumb_up` is the like count. Entries missing an id are dropped rather than guessed.
 */
export function parseResourceInfos(data) {
  const out = {}
  for (const item of Array.isArray(data) ? data : []) {
    const bvid = typeof item?.bvid === 'string' ? item.bvid : typeof item?.bv_id === 'string' ? item.bv_id : null
    if (!bvid || !BVID.test(bvid)) continue
    const cnt = item.cnt_info || {}
    out[bvid] = {
      play: maybeCount(cnt.play),
      like: maybeCount(cnt.thumb_up),
      coin: maybeCount(cnt.coin),
      favorite: maybeCount(cnt.collect),
      comment: maybeCount(cnt.reply),
      danmaku: maybeCount(cnt.danmaku),
      share: maybeCount(cnt.share),
      copyright: maybeCount(item.copyright),
      duration: maybeCount(item.duration),
      pubdate: maybeCount(item.pubtime)
    }
  }
  return out
}

/** The global ranking list; position is the list order because `now_rank` reads 0 even for listed videos. */
export function parseRanking(data) {
  const out = {}
  const list = Array.isArray(data?.list) ? data.list : []
  list.forEach((item, index) => {
    if (typeof item?.bvid !== 'string' || !BVID.test(item.bvid)) return
    out[item.bvid] = { now: index + 1, his: maybeCount(item?.stat?.his_rank) }
  })
  return out
}

/**
 * Uploader card: follower count plus verification. `Official.type` 1 is an organisation (机构号), 0 a verified
 * person, -1 none. Missing fields stay null.
 */
export function parseCard(data) {
  const card = data?.card
  if (!card || typeof card !== 'object') return null
  const follower = Number.isFinite(card.fans) ? Math.max(0, Math.round(card.fans)) : Number.isFinite(data?.follower) ? Math.max(0, Math.round(data.follower)) : null
  if (follower === null) return null
  const type = Number.isInteger(card.Official?.type) ? card.Official.type : Number.isInteger(card.official_verify?.type) ? card.official_verify.type : null
  const official = type === 1 ? 'org' : type === 0 ? 'person' : type === -1 ? 'none' : null
  const verified = type === 1 || type === 0
  const title = plainText(card.Official?.title || card.official_verify?.desc, 40)
  return { follower, official, verified, title: verified && title ? title : null }
}

const SUBTITLE_HOSTS = new Set(['aisubtitle.hdslb.com', 'subtitle.bilibili.com'])
const SUBTITLE_PRIORITY = ['zh-Hans', 'zh-CN', 'ai-zh', 'zh-Hant', 'en', 'ai-en']
const SUBTITLE_MAX_BYTES = 2 * 1024 * 1024
const SUBTITLE_MAX_LINES = 5000
export const TRANSCRIPT_LIMIT = 6000
const DURATION_SLACK_SECONDS = 5
export const HOT_COMMENTS = 10
export const SUB_REPLIES = 2
export const COMMENT_CHARS = 160
const REPLY_PREFIX = /^回复\s*@[^:：]{1,40}[:：]\s*/
const OUTLINE_SECTIONS = 8
const OUTLINE_PARTS = 4

/** Prefer human-made Chinese tracks, then Bilibili's AI tracks, then whatever exists. */
export function pickSubtitle(tracks) {
  const usable = (Array.isArray(tracks) ? tracks : []).filter(track => track && typeof track.lan === 'string' && typeof track.subtitle_url === 'string' && track.subtitle_url)
  for (const lan of SUBTITLE_PRIORITY) {
    const found = usable.find(track => track.lan === lan)
    if (found) return found
  }
  return usable[0] || null
}

export function subtitleUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return null
  let url
  try { url = new URL(value.startsWith('//') ? `https:${value}` : value) } catch { return null }
  if (url.protocol === 'http:') url.protocol = 'https:'
  if (url.protocol !== 'https:' || !SUBTITLE_HOSTS.has(url.hostname) || url.port || url.username || url.password) return null
  return url.href
}

/**
 * AI tracks occasionally carry another video's text (bilibili-mcp issue #80): a last cue past the video's end,
 * or an ai-zh track with almost no Han characters, is rejected rather than summarized.
 */
export function subtitleUsable(track, lines, durationSeconds) {
  if (!track?.lan?.startsWith('ai-')) return true
  const last = lines.at(-1)
  if (durationSeconds > 0 && last && last.to > durationSeconds + DURATION_SLACK_SECONDS) return false
  if (track.lan === 'ai-zh') {
    const text = lines.map(line => line.content).join('')
    const letters = text.match(/\p{L}/gu)?.length || 0
    const han = text.match(/\p{Script=Han}/gu)?.length || 0
    if (letters >= 80 && han / letters < 0.1) return false
  }
  return true
}

export function subtitleLines(body) {
  if (!Array.isArray(body?.body) || body.body.length > SUBTITLE_MAX_LINES) return null
  const lines = []
  for (const cue of body.body) {
    if (!cue || !Number.isFinite(cue.from) || !Number.isFinite(cue.to) || typeof cue.content !== 'string') return null
    const content = plainText(cue.content, 300)
    if (content) lines.push({ from: cue.from, to: cue.to, content })
  }
  return lines
}

export function transcriptText(lines, limit = TRANSCRIPT_LIMIT) {
  let text = ''
  for (const line of lines) {
    if (text.length + line.content.length + 1 > limit) return { text, truncated: true }
    text += (text ? '\n' : '') + line.content
  }
  return { text, truncated: false }
}

/** Top comments by likes, each with its most-liked preview replies; reply prefixes and markup are stripped. */
export function hotComments(data, limit = HOT_COMMENTS) {
  const text = message => plainText(typeof message === 'string' ? message.replace(REPLY_PREFIX, '') : '', COMMENT_CHARS)
  return (Array.isArray(data?.replies) ? data.replies : [])
    .map(reply => {
      const body = text(reply?.content?.message)
      if (!body) return null
      const replies = (Array.isArray(reply.replies) ? reply.replies : [])
        .map(child => ({ text: text(child?.content?.message), like: count(child?.like) }))
        .filter(child => child.text).sort((left, right) => right.like - left.like).slice(0, SUB_REPLIES)
      return { text: body, like: count(reply.like), ...(replies.length ? { replies } : {}) }
    })
    .filter(Boolean).sort((left, right) => right.like - left.like).slice(0, limit)
}

/**
 * Bilibili's own AI summary (`view/conclusion/get`). `data.code` 0 means a result exists; `model_result` is an
 * object or a JSON string with `summary` and `outline[].part_outline[]` (seconds). Anything else yields null.
 */
export function parseConclusion(data) {
  if (!data || typeof data !== 'object' || data.code !== 0) return null
  let result = data.model_result
  if (typeof result === 'string') { try { result = JSON.parse(result) } catch { return null } }
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null
  const seconds = value => Number.isFinite(Number(value)) && Number(value) >= 0 ? Math.round(Number(value)) : null
  const outline = (Array.isArray(result.outline) ? result.outline : []).slice(0, OUTLINE_SECTIONS).map(section => ({
    title: plainText(section?.title, 80),
    t: seconds(section?.timestamp),
    parts: (Array.isArray(section?.part_outline) ? section.part_outline : []).slice(0, OUTLINE_PARTS)
      .map(part => ({ t: seconds(part?.timestamp), text: plainText(part?.content, 120) })).filter(part => part.text)
  })).filter(section => section.title || section.parts.length)
  const summary = plainText(result.summary, 600)
  return summary || outline.length ? { summary, outline } : null
}

/**
 * Web client. With an active account it sends that account's cookies; otherwise it uses a guest buvid.
 * A verification voucher stops the request instead of being worked around, unless the user opted into the
 * guest search-page reading.
 */
export function createBilibili({ fetchImpl = globalThis.fetch, clock = Date.now, auth = async () => null, onAuthExpired = async () => {}, pageFallback = async () => false } = {}) {
  let session = null
  let pending = null
  let pageBlocked = false

  async function request(path, { query, signal, sessionHeaders, base = API } = {}) {
    const url = `${base}${path}${query ? `?${query}` : ''}`
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    let response
    try {
      response = await fetchImpl(url, {
        headers: { 'user-agent': USER_AGENT, referer: 'https://www.bilibili.com/', accept: 'application/json', ...sessionHeaders },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout
      })
    } catch (error) {
      if (signal?.aborted) throw error
      throw new WorkbenchError(isAbort(error) ? 'Bilibili did not respond in time.' : 'Bilibili is unreachable.', 502, 'BILIBILI_UNREACHABLE')
    }
    if (response.status === 412 || response.status === 429) throw new WorkbenchError('Bilibili is limiting requests.', 429, 'BILIBILI_RATE_LIMITED')
    if (!response.ok) throw new WorkbenchError(`Bilibili returned HTTP ${response.status}.`, 502, 'BILIBILI_FAILED')
    let body
    try { body = await response.json() }
    catch { throw new WorkbenchError('Bilibili returned an unreadable response.', 502, 'BILIBILI_FAILED') }
    return body
  }

  function checked(body, allowed = [0]) {
    if (allowed.includes(body?.code)) return body.data
    if (RATE_LIMIT_CODES.has(body?.code)) throw new WorkbenchError('Bilibili is limiting requests.', 429, 'BILIBILI_RATE_LIMITED')
    throw new WorkbenchError(`Bilibili returned code ${body?.code ?? 'unknown'}.`, 502, 'BILIBILI_FAILED')
  }

  async function createSession(account, signal) {
    const finger = checked(await request('/x/frontend/finger/spi', { signal }))
    if (typeof finger?.b_3 !== 'string' || !finger.b_3) throw new WorkbenchError('Bilibili did not issue a guest identity.', 502, 'BILIBILI_FAILED')
    const device = `buvid3=${finger.b_3}${typeof finger.b_4 === 'string' ? `; buvid4=${encodeURIComponent(finger.b_4)}` : ''}`
    let cookie = account?.cookie ? `${account.cookie}; ${device}` : device
    let navigation = checked(await request('/x/web-interface/nav', { signal, sessionHeaders: { cookie } }), [0, -101])
    let identity = account ? 'account' : 'guest'
    if (account && !navigation?.isLogin) {
      await onAuthExpired(account.id)
      cookie = device
      identity = 'guest'
      account = null
    }
    const keyOf = url => typeof url === 'string' ? url.split('/').pop().split('.')[0] : ''
    const imgKey = keyOf(navigation?.wbi_img?.img_url)
    const subKey = keyOf(navigation?.wbi_img?.sub_url)
    if (!/^[0-9a-f]{32}$/i.test(imgKey) || !/^[0-9a-f]{32}$/i.test(subKey)) throw new WorkbenchError('Bilibili did not issue signing keys.', 502, 'BILIBILI_FAILED')
    return { cookie, key: mixinKey(imgKey, subKey), createdAt: clock(), accountId: account?.id ?? null, accountName: account?.name ?? null, identity }
  }

  async function currentSession(signal, renew = false) {
    const account = await auth()
    const wanted = account?.id ?? null
    if (!renew && session && session.wanted === wanted && clock() - session.createdAt < KEY_TTL_MS) return session
    if (!pending) {
      pending = createSession(account, signal).then(value => { session = { ...value, wanted }; return session }).finally(() => { pending = null })
    }
    return pending
  }

  async function signedGet(path, params, signal) {
    for (const renew of [false, true]) {
      const current = await currentSession(signal, renew)
      const body = await request(path, { query: signQuery(params, current.key, clock()), signal, sessionHeaders: { cookie: current.cookie } })
      if (body?.code === -403 && !renew) continue
      return { data: checked(body), session: current }
    }
    throw new WorkbenchError('Bilibili rejected the request signature.', 502, 'BILIBILI_FAILED')
  }

  async function plainGet(path, query, signal) {
    const current = await currentSession(signal)
    return { data: checked(await request(path, { query, signal, sessionHeaders: { cookie: current.cookie } })), session: current }
  }

  /** The public search page renders its payload inline; only used for guests who opted in. */
  async function pageSearch(keyword, page, signal) {
    if (pageBlocked) throw new WorkbenchError('Bilibili is limiting requests.', 429, 'BILIBILI_RATE_LIMITED')
    const url = `https://search.bilibili.com/video?keyword=${encodeURIComponent(keyword)}&page=${page}`
    const timeout = AbortSignal.timeout(PAGE_TIMEOUT_MS)
    let response
    try {
      response = await fetchImpl(url, {
        headers: { 'user-agent': USER_AGENT, referer: 'https://www.bilibili.com/', accept: 'text/html' },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout
      })
    } catch (error) {
      if (signal?.aborted) throw error
      throw new WorkbenchError('Bilibili is unreachable.', 502, 'BILIBILI_UNREACHABLE')
    }
    if (response.status === 412 || response.status === 429) throw new WorkbenchError('Bilibili is limiting requests.', 429, 'BILIBILI_RATE_LIMITED')
    if (!response.ok) throw new WorkbenchError(`Bilibili returned HTTP ${response.status}.`, 502, 'BILIBILI_FAILED')
    const html = await response.text()
    const code = extractPiniaSource(html)
    if (!code) { pageBlocked = true; throw new WorkbenchError('Bilibili is limiting requests.', 429, 'BILIBILI_RATE_LIMITED') }
    let payload
    try { payload = await decodePinia(code) } catch { throw new WorkbenchError('Bilibili returned an unreadable page.', 502, DECODE_FAILED) }
    const items = (Array.isArray(payload.result) ? payload.result : []).flatMap(group => Array.isArray(group?.data) ? group.data : [])
      .filter(raw => raw && typeof raw.bvid === 'string')
      .map(raw => normalizeSearchItem(raw)).filter(Boolean)
    if (!items.length) throw new WorkbenchError('Bilibili returned no videos for that keyword.', 502, DECODE_CONFLICT)
    return { items, pages: count(payload.numPages) }
  }

  async function view(bvid, signal) {
    if (!BVID.test(bvid)) throw new WorkbenchError('Invalid video id.', 400, 'VIDEOS_INVALID')
    const { data } = await plainGet('/x/web-interface/view', `bvid=${bvid}`, signal)
    const cid = count(data?.cid)
    if (!cid) throw new WorkbenchError('Bilibili did not return the video part.', 502, 'BILIBILI_FAILED')
    return { aid: count(data.aid), cid, mid: count(data.owner?.mid), duration: count(data.duration), pages: Array.isArray(data.pages) ? data.pages.length : 1 }
  }

  async function subtitleBody(url, signal) {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    let response
    try {
      response = await fetchImpl(url, { headers: { 'user-agent': USER_AGENT, referer: 'https://www.bilibili.com/' }, redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    } catch (error) {
      if (signal?.aborted) throw error
      return null
    }
    const declared = Number(response.headers.get('content-length'))
    if (!response.ok || (Number.isFinite(declared) && declared > SUBTITLE_MAX_BYTES)) { await response.body?.cancel?.(); return null }
    const text = await response.text()
    if (text.length > SUBTITLE_MAX_BYTES) return null
    try { return JSON.parse(text) } catch { return null }
  }

  async function uploaderCard(mid, signal) {
    if (!Number.isFinite(mid) || mid <= 0) throw new WorkbenchError('Invalid uploader.', 400, 'VIDEOS_INVALID')
    const { data } = await plainGet('/x/web-interface/card', `mid=${encodeURIComponent(mid)}`, signal)
    const card = parseCard(data)
    if (!card) throw new WorkbenchError('Bilibili did not return a follower count.', 502, 'BILIBILI_FAILED')
    return card
  }

  /**
   * One page of an uploader's videos, newest first. `ps` is fixed at 30 by the endpoint; `count` is the uploader's
   * total video count so callers can plan pagination.
   */
  async function spaceVideos(mid, page = 1, signal) {
    if (!Number.isFinite(mid) || mid <= 0) throw new WorkbenchError('Invalid uploader.', 400, 'VIDEOS_INVALID')
    const { data } = await signedGet('/x/space/wbi/arc/search', { mid, ps: 30, pn: Math.max(1, Math.floor(page)), order: 'pubdate', platform: 'web' }, signal)
    const list = Array.isArray(data?.list?.vlist) ? data.list.vlist : []
    const items = list.map(item => normalizeSearchItem({
      bvid: item.bvid, title: item.title, author: item.author, mid: item.mid, play: item.play, video_review: item.video_review,
      review: item.comment, favorites: item.favorites, description: item.description, pic: item.pic, pubdate: item.created,
      duration: item.length, aid: item.aid
    })).filter(Boolean)
    return { items, count: count(data?.page?.count), page: count(data?.page?.pn) || page }
  }

  /** Uploader search by name; the first `bili_user` hit wins because it is the exact-name match in practice. */
  async function resolveUser(name, signal) {
    const keyword = String(name || '').trim()
    if (!keyword) throw new WorkbenchError('Enter an uploader name or id.', 400, 'CHANNEL_INVALID')
    const { data } = await signedGet('/x/web-interface/wbi/search/type', { search_type: 'bili_user', keyword, page: 1 }, signal)
    const list = Array.isArray(data?.result) ? data.result : []
    const hit = list.find(item => Number.isFinite(item?.mid) && item?.mid > 0)
    if (!hit) throw new WorkbenchError('No uploader matched that name.', 404, 'CHANNEL_NOT_FOUND')
    return {
      mid: count(hit.mid),
      name: plainText(hit.uname, 40) || keyword,
      face: typeof hit.upic === 'string' && /^https?:\/\//.test(hit.upic) ? hit.upic.replace(/^http:/, 'https:') : null,
      fans: maybeCount(hit.fans)
    }
  }

  return {
    async identity(signal) {
      const current = await currentSession(signal)
      return { identity: current.identity, account: current.accountName }
    },
    async search({ keyword, page = 1, begin, end, order = 'click' }, signal) {
      const params = { search_type: 'video', keyword, order, page }
      if (begin && end) Object.assign(params, { pubtime_begin_s: Math.floor(begin / 1000), pubtime_end_s: Math.floor(end / 1000) })
      let result = null
      let blocked = null
      try { result = await signedGet('/x/web-interface/wbi/search/type', params, signal) }
      catch (error) {
        if (error?.code !== 'BILIBILI_RATE_LIMITED') throw error
        blocked = error
      }
      const current = result?.session || session
      const source = { identity: current?.identity || 'guest', account: current?.accountName || null }
      const items = (Array.isArray(result?.data?.result) ? result.data.result : []).map(normalizeSearchItem).filter(Boolean)
      if (items.length || (result && !result.data?.v_voucher)) return { items, pages: count(result?.data?.numPages), via: 'api', ...source }
      if (source.identity === 'guest' && await pageFallback()) return { ...(await pageSearch(keyword, page, signal)), via: 'page', ...source }
      if (blocked) throw blocked
      throw new WorkbenchError('Bilibili asked for verification.', 429, 'BILIBILI_VERIFY')
    },
    async fans(mid, signal) {
      return (await uploaderCard(mid, signal)).follower
    },
    spaceVideos,
    resolveUser,
    /** Follower count and verification from one card call; relation/stat would need a second request for the badge. */
    uploader: uploaderCard,
    /** Batch video counts (coin, share, favourite, copyright); missing items are simply absent from the map. */
    async stats(items, signal) {
      const ids = (Array.isArray(items) ? items : []).map(item => Number(item?.aid)).filter(aid => Number.isFinite(aid) && aid > 0)
      const out = {}
      for (const chunk of batchIds(ids)) {
        const { data } = await plainGet('/medialist/gateway/base/resource/infos', `resources=${chunk.map(aid => `${aid}:2`).join(',')}`, signal)
        Object.assign(out, parseResourceInfos(data))
      }
      return out
    },
    /** Global ranking positions, keyed by bvid; the call is one request for the whole board. */
    async ranking(signal) {
      const { data } = await plainGet('/x/web-interface/ranking/v2', 'rid=0&type=all', signal)
      return parseRanking(data)
    },
    async hotReplies(aid, signal) {
      const { data } = await signedGet('/x/v2/reply/wbi/main', { type: 1, oid: aid, mode: 3, plat: 1 }, signal)
      return hotComments(data)
    },
    view,
    /** Official AI summary; Bilibili answers guests with -101, so it is only asked for with a signed-in account. */
    async officialSummary({ bvid, cid, mid }, signal) {
      const current = await currentSession(signal)
      if (current.identity !== 'account' || !cid || !mid) return null
      const { data } = await signedGet('/x/web-interface/view/conclusion/get', { bvid, cid, up_mid: mid }, signal)
      return parseConclusion(data)
    },
    /** Subtitle lines for the first part, or a reason they are unavailable. Never downloads the video. */
    async transcript({ bvid, aid, duration }, signal, known = null) {
      const part = known || await view(bvid, signal)
      const { data, session: current } = await signedGet('/x/player/wbi/v2', { aid: part.aid || aid, bvid, cid: part.cid }, signal)
      const tracks = Array.isArray(data?.subtitle?.subtitles) ? data.subtitle.subtitles.slice(0, 100) : []
      if (!tracks.length) return { text: null, reason: current.identity === 'guest' && data?.need_login_subtitle ? 'LOGIN_REQUIRED' : 'NO_SUBTITLE' }
      const track = pickSubtitle(tracks)
      const url = subtitleUrl(track?.subtitle_url)
      if (!url) return { text: null, reason: 'NO_SUBTITLE' }
      const lines = subtitleLines(await subtitleBody(url, signal))
      if (!lines?.length) return { text: null, reason: 'NO_SUBTITLE' }
      if (!subtitleUsable(track, lines, part.duration || duration)) return { text: null, reason: 'SUBTITLE_MISMATCH' }
      return { ...transcriptText(lines), lines, lan: track.lan, ai: track.lan.startsWith('ai-') }
    }
  }
}
