import { writeFileSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, readFile, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply, Config, MAX_BODY_BYTES, bvids } from '../packages/dsh-video-workbench/index.js'
import { RECORD, cookieHeader, parseLoginCookies } from '../packages/dsh-video-workbench/lib/accounts.js'
import { COMMENT_CHARS, batchIds, hotComments, mixinKey, normalizeSearchItem, parseCard, parseConclusion, parseRanking, parseResourceInfos, pickSubtitle, plainText, signQuery, subtitleUrl, subtitleUsable, transcriptText } from '../packages/dsh-video-workbench/lib/bilibili.js'
import { decodePinia, extractPiniaSource } from '../packages/dsh-video-workbench/lib/page-search.js'
import { defaultDownloadDir, downloadArgs, failureMessage, netscapeCookies, progressTracker, sweepCookieJars } from '../packages/dsh-video-workbench/lib/downloads.js'
import { DAY_MS, HEAT_WEIGHTS, addSnapshot, applyScan, boardStats, engagementOf, growth24h, heatScores, matches, mergeVideo, percentiles, preFilter, rankOf, velocityOf, videoMetrics } from '../packages/dsh-video-workbench/lib/radar.js'
import { effectSummary, isWholeRange, keepRanges, normalizeEffects, normalizeTrim, outputName, probeArgs, renderArgs, renderFilters, silenceArgs, silenceIntervals, sweepBakeArgs, sweepCacheName, sweepLavfi, trimSilences } from '../packages/dsh-video-workbench/lib/renders.js'
import { createRunner, politePause } from '../packages/dsh-video-workbench/lib/runs.js'
import { createSchedule, scheduleDue, watchDue } from '../packages/dsh-video-workbench/lib/schedule.js'
import { createStore, emptyState, settingsPatch, watchInput } from '../packages/dsh-video-workbench/lib/store.js'
import { CHUNK, DIRECT_LIMIT, MAX_CHUNKS, SEGMENT_SYSTEM, SYSTEM, chunkLines, createSummaries, generateSummary, parseSegment, parseSummary, summaryEvidence, summaryReasoningEffort, timecode, timedText, withTimeout } from '../packages/dsh-video-workbench/lib/summaries.js'
import { asrTimeout, audioArgs, hallucination, modelCandidates, transcribeFile, whisperArgs, whisperLines } from '../packages/dsh-video-workbench/lib/asr.js'
import { frameArgs, frameTimes, sceneCuts } from '../packages/dsh-video-workbench/lib/frames.js'
import { createToolLocator, siblingProbe } from '../packages/dsh-video-workbench/lib/tools.js'
import { isScratch, PROXY_MAX_AGE_MS, prunePlan, proxyArgs, proxyName } from '../packages/dsh-video-workbench/lib/proxy.js'
import { filmArgs, filmName, filmShape } from '../packages/dsh-video-workbench/lib/filmstrip.js'
import { toolEnv } from '../packages/dsh-video-workbench/lib/media.js'

const temporary = []
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

async function directory(prefix = 'vwb-') {
  const path = await mkdtemp(join(tmpdir(), prefix))
  temporary.push(path)
  return path
}

const NOW = Date.UTC(2026, 11, 9, 4)
const IMG = 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png'
const SUB = 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png'

/** Fake Bilibili HTTP: guest keys, nav, signed search, uploader cards, batch counts, ranking, replies. */
function fakeBili({ items = [], followers = {}, officials = {}, stats = {}, ranked = [], searchCode = 0, replyCode = 0, statsCode = 0, cardCode = 0,
  space = [], users = [], replies = null,
  pageItems = [item(), item({ bvid: 'BV1yy411c7mE', mid: '33', title: '第二条' })] } = {}) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const target = String(url)
    calls.push({ url: target, headers: init.headers || {} })
    const body = (() => {
      if (target.includes('/x/frontend/finger/spi')) return { code: 0, data: { b_3: 'GUEST-3', b_4: 'GUEST-4' } }
      if (target.includes('/x/web-interface/nav')) return { code: 0, data: { isLogin: false, wbi_img: { img_url: IMG, sub_url: SUB } } }
      if (target.includes('/wbi/search/type') && new URL(target).searchParams.get('search_type') === 'bili_user') {
        return { code: 0, data: { result: users } }
      }
      if (target.includes('/x/space/wbi/arc/search')) {
        const pn = Number(new URL(target).searchParams.get('pn') || 1)
        const vlist = Array.isArray(space[pn - 1]) ? space[pn - 1] : []
        return { code: 0, data: { list: { vlist }, page: { count: space.flat().length, pn } } }
      }
      if (target.includes('/wbi/search/type')) {
        if (searchCode) return { code: searchCode, data: null }
        return items.length ? { code: 0, data: { result: items, numPages: 3 } } : { code: 0, data: { v_voucher: 'voucher-test' } }
      }
      if (target.startsWith('https://search.bilibili.com/')) return null
      if (target.includes('/x/web-interface/card')) {
        if (cardCode) return { code: cardCode, data: null }
        const mid = Number(new URL(target).searchParams.get('mid'))
        const type = officials[mid] ?? -1
        return { code: 0, data: { card: { mid: String(mid), fans: followers[mid] ?? 0, Official: { type, title: type === 1 ? '机构认证' : type === 0 ? '知名UP主' : '' } } } }
      }
      if (target.includes('/medialist/gateway/base/resource/infos')) {
        if (statsCode) return { code: statsCode, data: null }
        const ids = (new URL(target).searchParams.get('resources') || '').split(',').map(part => part.split(':')[0]).filter(Boolean)
        return { code: 0, data: ids.map(aid => {
          const extra = stats[aid] || {}
          const found = items.find(entry => String(entry.aid) === aid)
          return {
            bvid: found?.bvid, aid: Number(aid),
            cnt_info: { play: found?.play, thumb_up: found?.like, coin: extra.coin, collect: extra.favorite ?? found?.favorites, reply: found?.review, danmaku: found?.video_review, share: extra.share },
            copyright: extra.copyright
          }
        }) }
      }
      if (target.includes('/x/web-interface/ranking/v2')) {
        return { code: 0, data: { list: ranked.map(bvid => ({ bvid, stat: { now_rank: 0, his_rank: 44 } })) } }
      }
      if (target.includes('/x/v2/reply/wbi/main')) {
        if (replyCode) return { code: replyCode, data: null }
        const list = Array.isArray(replies) ? replies : [{ content: { message: '热评一' } }]
        return { code: 0, data: { replies: list } }
      }
      if (target.includes('/x/web-interface/view/conclusion/get')) {
        return { code: 0, data: { code: 0, model_result: { result_type: 2, summary: '官方：讲 AI 短片流程', outline: [{ title: '分镜', timestamp: 3, part_outline: [{ timestamp: 3, content: '先写分镜' }] }] } } }
      }
      if (target.includes('/x/web-interface/view')) return { code: 0, data: { aid: 11, cid: 501, duration: 150, pages: [{ cid: 501 }] } }
      if (target.includes('/x/player/wbi/v2')) {
        const signedIn = String(init.headers?.cookie || '').includes('SESSDATA=')
        return { code: 0, data: signedIn
          ? { subtitle: { subtitles: [{ id: 1, lan: 'ai-zh', lan_doc: '中文（自动生成）', subtitle_url: '//aisubtitle.hdslb.com/bfs/ai_subtitle/prod/x.json?auth_key=1' }] } }
          : { subtitle: { subtitles: [] }, need_login_subtitle: true } }
      }
      if (target.startsWith('https://aisubtitle.hdslb.com/')) return { body: [{ from: 0, to: 3, content: '大家好，今天讲 AI 短片' }, { from: 3, to: 140, content: '先写分镜再生成' }] }
      return { code: -404, message: 'unexpected' }
    })()
    if (body === null) return new Response(pageHtml(pageItems), { headers: { 'content-type': 'text/html' } })
    return Response.json(body)
  }
  return { fetchImpl, calls }
}

/** The search page renders the same payload inline; decode real values rather than pattern matching. */
function pageHtml(items, { numPages = 50 } = {}) {
  const store = { searchResponse: { searchAllResponse: { result: [{ result_type: 'video', data: items }, { result_type: 'user', data: [] }], numPages, numResults: 1000 } } }
  return `<!doctype html><html><body><script>window.__pinia=${JSON.stringify(store).replace(/</g, '\\u003c')}</script></body></html>`
}

function item(overrides = {}) {
  return {
    bvid: 'BV1xx411c7mD', aid: '11', mid: '22', title: '标题', author: '作者', play: 100000, like: 5000,
    favorites: 1000, review: 300, video_review: 50, duration: '2:30', pubdate: (NOW - 1000) / 1000,
    tag: 'AI,剪辑', typename: '科技', description: '简介', pic: '//i0.hdslb.com/bfs/archive/a.jpg', ...overrides
  }
}

function watch(overrides = {}) {
  return { name: 'AI 视频', keywords: ['AI 视频'], minPlay: 10000, maxFans: 50000, days: 7, tags: [], exclude: [], pages: 2, ...overrides }
}

/** In-memory stand-in for ctx.credentials records. */
function fakeCredentials() {
  const records = new Map()
  return {
    records,
    readRecord: async key => structuredClone(records.get(key)),
    modifyRecord: async (key, mutate) => {
      const next = await mutate(structuredClone(records.get(key)))
      if (next === undefined) return
      /** The host loads records by kind and skips anything else, so the fake has to be just as strict. */
      if (typeof next !== 'object' || next === null || typeof next.kind !== 'string' || typeof next.payload !== 'object' || next.payload === null) {
        throw new Error(`credentials-local: record "${key}" has no kind`)
      }
      records.set(key, structuredClone(next))
    },
    deleteRecord: async key => { records.delete(key) },
    describeRecord: async key => ({ configured: records.has(key), writable: true })
  }
}

const SESSDATA = 'sess%2C1781000000%2Cab12*c1'
const LOGIN_COOKIES = [
  `SESSDATA=${SESSDATA}; Path=/; Domain=bilibili.com; Max-Age=15552000; HttpOnly; Secure`,
  'bili_jct=jct0123456789abcdef; Path=/; Domain=bilibili.com; Max-Age=15552000',
  'DedeUserID=77; Path=/; Domain=bilibili.com; Max-Age=15552000',
  'DedeUserID__ckMd5=ck0123; Path=/; Domain=bilibili.com; Max-Age=15552000',
  'sid=sid01; Path=/; Domain=bilibili.com; Max-Age=15552000'
]

/** Passport QR endpoints plus a nav that knows the signed-in cookie; everything else goes to `inner`. */
function withPassport(inner, { pollCodes = [86101, 86090, 0], valid = SESSDATA } = {}) {
  const calls = []
  const codes = [...pollCodes]
  const fetchImpl = async (url, init = {}) => {
    const target = String(url)
    const cookie = init.headers?.cookie || ''
    calls.push({ url: target, cookie })
    if (target.includes('/qrcode/generate')) {
      return Response.json({ code: 0, data: { url: 'https://account.bilibili.com/h5/account-h5/auth/scan-web?navhide=1&callback=close&qrcode_key=key123&from=main-fe-header', qrcode_key: 'key123' } })
    }
    if (target.includes('/qrcode/poll')) {
      const code = codes.length > 1 ? codes.shift() : codes[0]
      const headers = new Headers({ 'content-type': 'application/json' })
      if (code === 0) for (const value of LOGIN_COOKIES) headers.append('set-cookie', value)
      return new Response(JSON.stringify({ code: 0, data: { code, url: code === 0 ? 'https://passport.biligame.com/x/passport-login/web/crossDomain?DedeUserID=77' : '', refresh_token: code === 0 ? 'abcdef0123456789abcdef0123456789' : '' } }), { headers })
    }
    if (target.includes('/x/web-interface/nav') && cookie.includes('SESSDATA=')) {
      if (!cookie.includes(`SESSDATA=${valid}`)) return Response.json({ code: -101, data: { isLogin: false, wbi_img: { img_url: IMG, sub_url: SUB } } })
      return Response.json({ code: 0, data: { isLogin: true, mid: 77, uname: '测试号', face: 'https://i0.hdslb.com/bfs/face/a.jpg', level_info: { current_level: 5 }, vipStatus: 1, wbi_img: { img_url: IMG, sub_url: SUB } } })
    }
    return inner(url, init)
  }
  return { fetchImpl, calls }
}

async function server(network = {}, services = {}) {
  const root = await directory('vwb-data-')
  const routes = new Map()
  const credentials = services.credentials || fakeCredentials()
  const instance = apply({
    connection: { fetch: { register: route => routes.set(route.path, route) } },
    logger: { warn() {}, info() {} }, ...services, credentials
  }, Config({ root }), { clock: () => NOW, pause: async () => {}, home: join(root, 'home'), platform: 'darwin', whisper: async () => ({ cli: null, model: null }), ...network })
  const call = async (path, { method = 'GET', body } = {}) => {
    const [pathname, query] = path.split('?')
    const route = routes.get(`/api/video-workbench${pathname}`)
    if (!route) throw new Error(`no route ${pathname}`)
    expect(route.methods).toContain(method)
    const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, {
      method, headers: body === undefined ? {} : { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) })
    }))
    return { status: response.status, body: await response.json() }
  }
  return { root, routes, call, instance, credentials }
}

async function signIn(call, tick) {
  const started = await call('/accounts/login/start', { method: 'POST', body: { platform: 'bilibili' } })
  expect(started.status).toBe(200)
  let result
  for (let attempt = 0; attempt < 5 && result?.status !== 'done'; attempt++) {
    result = (await call('/accounts/login/poll', { method: 'POST', body: { id: started.body.login.id } })).body
    tick.now += 2000
  }
  return { started: started.body.login, result }
}

describe('bilibili client', () => {
  it('derives the 32-char mixin key from image and sub keys', () => {
    const key = mixinKey('7cd084941338484aae1ad9425b84077c', '4932caff0ff746eab6f01bf08b70ac45')
    expect(key).toHaveLength(32)
    expect(key).toBe('ea1db124af3c7062474693fa704f4ff8')
  })

  it('signs sorted, encoded parameters with wts and w_rid', () => {
    const query = new URLSearchParams(signQuery({ keyword: 'AI 视频', page: 1 }, 'KEY', 1700000000000))
    expect(query.get('wts')).toBe('1700000000')
    expect(query.get('w_rid')).toMatch(/^[a-f0-9]{32}$/)
    expect([...query.keys()]).toEqual(['keyword', 'page', 'wts', 'w_rid'])
    expect(signQuery({ keyword: 'a' }, 'KEY', 1)).toBe(signQuery({ keyword: 'a' }, 'KEY', 1))
  })

  it('strips markup, decodes entities and bounds text', () => {
    expect(plainText('<em class="keyword">AI</em> &amp; &#x4E2D;&#25991; &nbsp;ok', 40)).toBe('AI & 中文 ok')
    expect(plainText('<b>1234567890</b>', 4)).toBe('1234')
    expect(plainText(undefined)).toBe('')
  })

  it('normalizes search results and drops non-video entries', () => {
    const video = normalizeSearchItem(item({ duration: '1:02:03', tag: 'AI,AI, 剪辑 ' }))
    expect(video).toMatchObject({ bvid: 'BV1xx411c7mD', mid: 22, duration: 3723, play: 100000, comment: 300, danmaku: 50, tags: ['AI', '剪辑'] })
    expect(video.pubdate).toBeTypeOf('number')
    expect(video.pic).toBe('https://i0.hdslb.com/bfs/archive/a.jpg')
    expect(normalizeSearchItem(item({ bvid: 'av123' }))).toBeNull()
    expect(normalizeSearchItem(null)).toBeNull()
  })

  it('searches with guest cookies and returns normalized items', async () => {
    const fake = fakeBili({ items: [item()], followers: { 22: 1234 } })
    const { instance } = await server({ fetchImpl: fake.fetchImpl })
    const result = await instance.bili.search({ keyword: 'AI', page: 1, begin: NOW - DAY_MS, end: NOW })
    expect(result.items).toHaveLength(1)
    expect(result.pages).toBe(3)
    const search = fake.calls.find(call => call.url.includes('search/type'))
    expect(search.headers.cookie).toContain('buvid3=GUEST-3')
    expect(search.url).toContain('w_rid=')
    expect(search.url).toContain('pubtime_begin_s=')
  })

  it('maps rate limiting to a retryable code', async () => {
    const fake = { calls: [], fetchImpl: async url => {
      const target = String(url)
      if (target.includes('/finger/spi')) return Response.json({ code: 0, data: { b_3: 'G', b_4: 'H' } })
      if (target.includes('/web-interface/nav')) return Response.json({ code: 0, data: { wbi_img: { img_url: IMG, sub_url: SUB } } })
      if (target.includes('/wbi/search/type')) return Response.json({ code: -412, data: null })
      return new Response('<html></html>', { status: 412 })
    } }
    const { instance } = await server({ fetchImpl: fake.fetchImpl })
    await expect(instance.bili.search({ keyword: 'AI', page: 1 })).rejects.toMatchObject({ code: 'BILIBILI_RATE_LIMITED', status: 429 })
  })

  it('stops at a verification voucher instead of working around it', async () => {
    const fake = fakeBili({ items: [], searchCode: 0 })
    const { instance } = await server({ fetchImpl: fake.fetchImpl })
    await expect(instance.bili.search({ keyword: 'AI', page: 1 })).rejects.toMatchObject({ code: 'BILIBILI_VERIFY', status: 429 })
    expect(fake.calls.some(call => call.url.startsWith('https://search.bilibili.com/'))).toBe(false)
  })

  it('reads the search page for a guest only after opting in', async () => {
    const fake = fakeBili({ items: [], searchCode: 0 })
    const { instance, call } = await server({ fetchImpl: fake.fetchImpl })
    await call('/settings', { method: 'POST', body: { pageFallback: true } })
    const result = await instance.bili.search({ keyword: 'AI 视频', page: 2, begin: NOW - DAY_MS, end: NOW })
    expect(result.via).toBe('page')
    expect(result.pages).toBe(50)
    expect(result.items).toHaveLength(2)
    expect(result.items[0]).toMatchObject({ bvid: 'BV1xx411c7mD', mid: 22, play: 100000, tags: ['AI', '剪辑'], comment: 300 })
    expect(result.items[0].pubdate).toBeTypeOf('number')
    const page = fake.calls.find(call => call.url.startsWith('https://search.bilibili.com/'))
    expect(page.url).toContain('keyword=AI%20%E8%A7%86%E9%A2%91')
    expect(page.url).toContain('page=2')
  })

  it('rejects a search page that carries no payload instead of reporting zero matches', async () => {
    const fetchImpl = async url => {
      const target = String(url)
      if (target.includes('/finger/spi')) return Response.json({ code: 0, data: { b_3: 'G', b_4: 'H' } })
      if (target.includes('/web-interface/nav')) return Response.json({ code: 0, data: { wbi_img: { img_url: IMG, sub_url: SUB } } })
      if (target.includes('/wbi/search/type')) return Response.json({ code: 0, data: { v_voucher: 'voucher' } })
      return new Response('<html><body>验证中</body></html>', { headers: { 'content-type': 'text/html' } })
    }
    const { instance, call } = await server({ fetchImpl })
    await call('/settings', { method: 'POST', body: { pageFallback: true } })
    await expect(instance.bili.search({ keyword: 'AI', page: 1 })).rejects.toMatchObject({ code: 'BILIBILI_RATE_LIMITED', status: 429 })
  })

  it('reads the packed payload the real page ships', async () => {
    const store = { searchResponse: { searchAllResponse: { result: [{ result_type: 'video', data: [item()] }], numPages: 7 } } }
    const packed = `(function(a,b,c,d){return {searchResponse:{searchAllResponse:b}}}(0,${JSON.stringify(store.searchResponse.searchAllResponse)},2,3))`
    const html = `<html><script>window.__pinia=${packed}</script></html>`
    expect(extractPiniaSource(html)).toContain('searchResponse')
    const decoded = await decodePinia(extractPiniaSource(html))
    expect(decoded.numPages).toBe(7)
    expect(decoded.result[0].data[0].bvid).toBe('BV1xx411c7mD')
  })
})

describe('radar', () => {
  it('filters by play count, publication window, required and excluded words', () => {
    const base = normalizeSearchItem(item({ title: 'AI 视频教程', tag: 'AI,教程', description: '含推广' }))
    expect(preFilter(base, watch({ minPlay: 200000 }), NOW)).toBe(false)
    expect(preFilter(base, watch({ days: 1 }), NOW + 5 * DAY_MS)).toBe(false)
    expect(preFilter(base, watch({ tags: ['剪辑'] }), NOW)).toBe(false)
    expect(preFilter(base, watch({ tags: ['教程'] }), NOW)).toBe(true)
    expect(preFilter(base, watch({ exclude: ['推广'] }), NOW)).toBe(false)
    expect(preFilter(base, watch(), NOW)).toBe(true)
  })

  it('computes play-per-follower and engagement without dividing by zero', () => {
    expect(videoMetrics({ play: 1000, like: 50, favorite: 30, comment: 20, fans: 100 }, NOW))
      .toMatchObject({ playFanRatio: 10, engagement: 0.1, velocity: null, growth: null })
    expect(videoMetrics({ play: 0, like: 0, favorite: 0, comment: 0, fans: null }, NOW))
      .toMatchObject({ playFanRatio: null, engagement: null })
  })

  it('marks only unseen matches as fresh and keeps first-seen time', () => {
    const state = emptyState()
    state.watches.push({ id: 'w1', ...watchInput(watch()), seen: [], createdAt: NOW })
    const scan = {
      searched: 3, candidates: 2, warnings: [],
      fans: { 22: { follower: 900, fetchedAt: NOW } },
      matched: [{ ...normalizeSearchItem(item()), fans: 900 }]
    }
    expect(applyScan(state, 'w1', scan, NOW)).toMatchObject({ searched: 3, candidates: 2, matched: 1, fresh: 1 })
    expect(applyScan(state, 'w1', scan, NOW + 1000)).toMatchObject({ fresh: 0 })
    expect(state.videos.BV1xx411c7mD.firstSeenAt).toBe(NOW)
    expect(state.videos.BV1xx411c7mD.fans).toBe(900)
  })
})

describe('validation', () => {
  it('requires keywords, de-duplicates case-insensitively and trims names', () => {
    expect(watchInput({ keywords: [' AI ', 'ai', '剪辑'], name: '  我的  ' }))
      .toMatchObject({ keywords: ['AI', '剪辑'], name: '我的', days: 7, pages: 2, minPlay: 0, maxFans: 0 })
    expect(() => watchInput({ keywords: [] })).toThrow(/keyword/i)
    expect(() => watchInput({ keywords: ['a'], days: 5 })).toThrow(/range/i)
    expect(() => watchInput({ keywords: ['a'], minPlay: -1 })).toThrow(/range/i)
    expect(() => watchInput({ keywords: Array.from({ length: 9 }, (_, index) => `k${index}`) })).toThrow(/many/i)
    expect(() => watchInput({ keywords: ['x'.repeat(41)] })).toThrow(/long/i)
  })

  it('rejects unusable download folders and schedules', () => {
    expect(settingsPatch({ downloadDir: '/Users/someone/Downloads/videos' })).toEqual({ downloadDir: '/Users/someone/Downloads/videos' })
    expect(settingsPatch({ downloadDir: null })).toEqual({ downloadDir: null })
    expect(() => settingsPatch({ downloadDir: 'videos' })).toThrow(/folder/i)
    expect(() => settingsPatch({ downloadDir: '/' })).toThrow(/folder/i)
    expect(settingsPatch({ schedule: { enabled: true, time: '09:30' } })).toEqual({ schedule: { enabled: true, time: '09:30' } })
    expect(() => settingsPatch({ schedule: { enabled: true, time: '9:30' } })).toThrow()
    expect(() => settingsPatch({ browserCookies: 'opera' })).toThrow()
  })

  it('accepts only well-formed video ids', () => {
    expect(bvids(['BV1xx411c7mD', 'BV1xx411c7mD'])).toEqual(['BV1xx411c7mD'])
    expect(() => bvids([])).toThrow()
    expect(() => bvids(['av1'])).toThrow()
  })
})

describe('store', () => {
  it('serializes concurrent updates and increments the revision', async () => {
    const root = await directory()
    const store = createStore(root)
    await Promise.all([
      store.update(state => { state.watches.push({ id: 'a', ...watchInput(watch()) }) }),
      store.update(state => { state.watches.push({ id: 'b', ...watchInput(watch({ name: 'B' })) }) })
    ])
    const state = await store.read()
    expect(state.watches.map(watch => watch.id).sort()).toEqual(['a', 'b'])
    expect(state.revision).toBe(2)
    expect(JSON.parse(await readFile(join(root, 'state.json'), 'utf8')).revision).toBe(2)
  })

  it('keeps an unreadable state file aside instead of overwriting it silently', async () => {
    const root = await directory()
    await writeFile(join(root, 'state.json'), '{not json')
    const warnings = []
    const store = createStore(root, { logger: { warn: (...args) => warnings.push(args) } })
    expect((await store.read()).watches).toEqual([])
    expect(warnings).toHaveLength(1)
    expect((await readdir(root)).some(name => name.includes('damaged-'))).toBe(true)
  })

  it('drops invalid persisted watches instead of failing to start', async () => {
    const root = await directory()
    await writeFile(join(root, 'state.json'), JSON.stringify({
      version: 1, revision: 4, watches: [{ id: 'ok', ...watchInput(watch()) }, { id: 'bad', keywords: [] }],
      settings: { downloadDir: 'relative' }
    }))
    const state = await createStore(root).read()
    expect(state.watches.map(watch => watch.id)).toEqual(['ok'])
    expect(state.settings.downloadDir).toBeNull()
  })
})

describe('runs', () => {
  it('queues each watch once and records a successful run', async () => {
    const root = await directory()
    const store = createStore(root)
    await store.update(state => { state.watches.push({ id: 'w1', ...watchInput(watch()), seen: [] }) })
    const runner = createRunner({ store, bili: {}, clock: () => NOW, pause: async () => {},
      scan: async () => ({ searched: 1, candidates: 1, warnings: [], fans: {}, matched: [] }) })
    runner.enqueue(['w1'], 'manual')
    runner.enqueue(['w1'], 'manual')
    await runner.settled()
    const state = await store.read()
    expect(state.runs).toHaveLength(1)
    expect(state.runs[0]).toMatchObject({ watchId: 'w1', status: 'done', stats: { matched: 0 } })
    expect(state.watches[0].lastAttempt.status).toBe('done')
    runner.dispose()
  })

  it('records failures and keeps scanning the next watch', async () => {
    const root = await directory()
    const store = createStore(root)
    await store.update(state => {
      state.watches.push({ id: 'a', ...watchInput(watch()) }, { id: 'b', ...watchInput(watch({ name: 'B' })) })
    })
    const seen = []
    const runner = createRunner({ store, bili: {}, clock: () => NOW, pause: async () => {},
      scan: async ({ watch }) => {
        seen.push(watch.id)
        if (watch.id === 'a') throw Object.assign(new Error('limited'), { code: 'BILIBILI_RATE_LIMITED' })
        return { searched: 0, candidates: 0, warnings: [], fans: {}, matched: [] }
      } })
    runner.enqueue(['a', 'b'])
    await runner.settled()
    const state = await store.read()
    expect(seen).toEqual(['a', 'b'])
    expect(state.runs.map(run => [run.watchId, run.status, run.error])).toEqual([['a', 'failed', 'BILIBILI_RATE_LIMITED'], ['b', 'done', undefined]])
    expect(state.watches.find(watch => watch.id === 'a').lastAttempt).toMatchObject({ status: 'failed', error: 'BILIBILI_RATE_LIMITED' })
    runner.dispose()
  })

  it('removes a queued watch without running it', async () => {
    const root = await directory()
    const store = createStore(root)
    await store.update(state => { state.watches.push({ id: 'w1', ...watchInput(watch()) }) })
    const runs = []
    const runner = createRunner({ store, bili: {}, clock: () => NOW, pause: async () => {},
      scan: async ({ watch }) => { runs.push(watch.id); return { searched: 0, candidates: 0, warnings: [], fans: {}, matched: [] } } })
    runner.enqueue(['w1'])
    runner.cancel('w1')
    await runner.settled()
    expect(runs).toEqual([])
    runner.dispose()
  })

  it('pauses politely and aborts without waiting', async () => {
    const pause = politePause({ search: [5, 6] })
    await expect(pause('search')).resolves.toBeUndefined()
    const controller = new AbortController()
    const pending = pause('search', controller.signal)
    controller.abort(new Error('stop'))
    await expect(pending).rejects.toThrow('stop')
  })
})

describe('downloads', () => {
  it('builds an explicit yt-dlp command with a progress marker', () => {
    const args = downloadArgs({ bvid: 'BV1xx411c7mD', directory: '/tmp/videos', ffmpegDir: '/opt/homebrew/bin', browserCookies: 'chrome' })
    expect(args).toContain('https://www.bilibili.com/video/BV1xx411c7mD')
    expect(args).toContain('--cookies-from-browser')
    expect(args).toContain('chrome')
    expect(args).toContain('after_move:VWB_FILE %(filepath)s')
    expect(args[args.indexOf('-P') + 1]).toBe('/tmp/videos')
    expect(downloadArgs({ bvid: 'BV1xx411c7mD', directory: '/tmp', browserCookies: 'none' })).not.toContain('--cookies-from-browser')
  })

  it('reports two yt-dlp streams as one progress bar', () => {
    const track = progressTracker()
    expect(track(0)).toBe(0)
    expect(track(100)).toBe(50)
    expect(track(0)).toBe(50)
    expect(track(100)).toBe(99)
    expect(track(100)).toBe(99)
  })

  it('surfaces the concrete yt-dlp error line', () => {
    expect(failureMessage('[bilibili] 1: ERROR: [BiliBili] Unable to download\n')).toBe('[BiliBili] Unable to download')
    expect(failureMessage('WARNING: old version')).toBe('WARNING: old version')
    expect(failureMessage('')).toBe('')
  })
})

describe('summaries', () => {
  it('accepts bounded JSON and rejects invented shapes', () => {
    expect(parseSummary('```json\n{"summary":"讲AI短片","points":["节奏快"],"angle":"蹭热点"}\n```'))
      .toEqual({ summary: '讲AI短片', points: ['节奏快'], angle: '蹭热点' })
    expect(() => parseSummary('{"summary":"x","points":[1]}')).toThrow(/incomplete/i)
    expect(() => parseSummary('not json')).toThrow(/invalid/i)
  })

  it('sends only metadata evidence, never the video itself', () => {
    const evidence = summaryEvidence({ title: 't', tags: ['a'], play: 10, fans: 5 }, { comments: [{ text: '热评', like: 3 }] })
    expect(evidence).toMatchObject({ content: { title: 't', tags: ['a'], uploaderFans: 5, stats: { play: 10 } }, audience: { hotComments: [{ text: '热评', like: 3 }] } })
    expect(Object.keys(evidence.content)).not.toContain('file')
    expect(Object.keys(evidence.content)).not.toContain('transcript')
  })
})

describe('schedule', () => {
  it('fires once per local day after the configured time', () => {
    const settings = { schedule: { enabled: true, time: '09:00' } }
    const at = time => new Date(time).getTime()
    expect(scheduleDue(settings, null, at('2026-12-09T09:05:00'))).toBe(true)
    expect(scheduleDue(settings, '2026-12-09', at('2026-12-09T18:00:00'))).toBe(false)
    expect(scheduleDue(settings, null, at('2026-12-09T08:59:00'))).toBe(false)
    expect(scheduleDue({ schedule: { enabled: false, time: '09:00' } }, null, at('2026-12-09T18:00:00'))).toBe(false)
  })

  it('lets each watch use its own daily time', async () => {
    const at = time => new Date(time).getTime()
    const morning = { id: 'a', ...watchInput(watch({ schedule: { enabled: true, time: '09:00' } })) }
    const evening = { id: 'b', ...watchInput(watch({ name: 'B', schedule: { enabled: true, time: '18:00' } })) }
    expect(watchDue(morning, at('2026-12-09T09:05:00'))).toBe(true)
    expect(watchDue(evening, at('2026-12-09T09:05:00'))).toBe(false)
    expect(watchDue(evening, at('2026-12-09T18:05:00'))).toBe(true)

    const state = emptyState()
    state.watches = [morning, evening]
    const triggered = []
    const store = { read: async () => state, update: async fn => fn(state) }
    const scheduler = createSchedule({ store, trigger: ids => triggered.push(ids), clock: () => at('2026-12-09T09:05:00') })
    await scheduler.tick()
    expect(triggered).toEqual([['a']])
    expect(state.watches.find(item => item.id === 'a').lastScheduledDate).toBe('2026-12-09')
  })

  it('leaves a watch without its own plan to manual scans even when a profile default is saved', async () => {
    const at = time => new Date(time).getTime()
    const manual = { id: 'm', ...watchInput(watch()) }
    expect(watchDue(manual, at('2026-12-09T09:05:00'))).toBe(false)

    const state = emptyState()
    state.settings = { ...state.settings, schedule: { enabled: true, time: '09:00' } }
    state.watches = [manual]
    const triggered = []
    const store = { read: async () => state, update: async fn => fn(state) }
    const scheduler = createSchedule({ store, trigger: ids => triggered.push(ids), clock: () => at('2026-12-09T09:05:00') })
    await scheduler.tick()
    expect(triggered).toEqual([])
  })

  it('runs interval watches only after the configured wait', async () => {
    const at = time => new Date(time).getTime()
    const polled = { id: 'p', ...watchInput(watch({ schedule: { enabled: true, mode: 'interval', intervalMinutes: 120 } })) }
    expect(watchDue(polled, at('2026-12-09T10:00:00'))).toBe(true)
    expect(watchDue({ ...polled, lastScheduledAt: at('2026-12-09T09:30:00') }, at('2026-12-09T10:00:00'))).toBe(false)
    expect(watchDue({ ...polled, lastScheduledAt: at('2026-12-09T09:30:00') }, at('2026-12-09T11:30:00'))).toBe(true)

    const state = emptyState()
    state.watches = [polled]
    const triggered = []
    const store = { read: async () => state, update: async fn => fn(state) }
    const scheduler = createSchedule({ store, trigger: ids => triggered.push(ids), clock: () => at('2026-12-09T10:00:00') })
    await scheduler.tick()
    expect(triggered).toEqual([['p']])
    expect(state.watches[0].lastScheduledAt).toBe(at('2026-12-09T10:00:00'))
  })
})

describe('server', () => {
  it('creates a watch, scans it and returns the ranked board', async () => {
    const fake = fakeBili({ items: [item({ play: 900000 }), item({ bvid: 'BV1yy411c7mE', mid: 33, play: 5000 })], followers: { 22: 10000, 33: 100 } })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const created = await call('/watches', { method: 'POST', body: watch({ maxFans: 20000 }) })
    expect(created.status).toBe(200)
    expect(created.body.watch.keywords).toEqual(['AI 视频'])
    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    const state = await call('/state')
    expect(state.body.state.watches[0].lastRun.matched).toEqual(['BV1xx411c7mD'])
    expect(state.body.board).toHaveLength(1)
    expect(state.body.board[0]).toMatchObject({ bvid: 'BV1xx411c7mD', fans: 10000, playFanRatio: 90 })
  })

  it('rejects an oversized or malformed body without writing state', async () => {
    const { call } = await server()
    const tooLarge = await call('/watches', { method: 'POST', body: 'x'.repeat(MAX_BODY_BYTES + 10) })
    expect(tooLarge.status).toBeLessThan(500)
    expect(tooLarge.body.error.code).toBe('TOO_LARGE')
    const invalid = await call('/watches', { method: 'POST', body: { keywords: [] } })
    expect(invalid.body.error.code).toBe('WATCH_KEYWORDS_REQUIRED')
  })

  it('updates, re-runs and deletes a watch', async () => {
    const fake = fakeBili({ items: [item()], followers: { 22: 10 } })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    const id = body.watch.id
    const updated = await call('/watches/update', { method: 'POST', body: { ...watch({ name: '改名', minPlay: 5 }), id } })
    expect(updated.body.watch).toMatchObject({ id, name: '改名', minPlay: 5 })
    expect((await call('/watches/delete', { method: 'POST', body: { id } })).body.ok).toBe(true)
    expect((await call('/state')).body.state.watches).toEqual([])
  })

  it('drops videos that no remaining watch or download refers to', async () => {
    const fake = fakeBili({ items: [item()], followers: { 22: 10 } })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const first = await call('/watches', { method: 'POST', body: watch({ keywords: ['AI'] }) })
    await call('/watches/run', { method: 'POST', body: { id: first.body.watch.id } })
    await instance.runner.settled()
    expect((await call('/state')).body.board).toHaveLength(1)
    await call('/watches/delete', { method: 'POST', body: { id: first.body.watch.id } })
    expect((await call('/state')).body.board).toEqual([])
  })

  it('queues downloads, parses yt-dlp progress and records the output file', async () => {
    const { EventEmitter } = await import('node:events')
    const fake = fakeBili({ items: [item()], followers: { 22: 10 } })
    const spawned = []
    const spawn = (command, args) => {
      spawned.push({ command, args })
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      child.kill = () => {}
      setTimeout(() => {
        child.stdout.emit('data', Buffer.from('VWB_PROGRESS  50.0%\n'))
        child.stdout.emit('data', Buffer.from(`VWB_FILE ${join(tmpdir(), 'BV1xx411c7mD.mp4')}\n`))
        child.emit('close', 0)
      }, 5)
      return child
    }
    const tools = async () => ({ ytDlp: '/fake/bin/yt-dlp', ffmpeg: '/fake/bin/ffmpeg', ffmpegDir: '/fake/bin' })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl, spawn, tools })
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    const queued = await call('/downloads', { method: 'POST', body: { bvids: ['BV1xx411c7mD'] } })
    expect(queued.body.downloads[0]).toMatchObject({ bvid: 'BV1xx411c7mD', title: '标题' })
    await vi.waitFor(async () => {
      const list = (await call('/downloads')).body.downloads
      expect(list[0].status).toBe('done')
      expect(list[0].progress).toBe(100)
      expect(list[0].file).toBe(join(tmpdir(), 'BV1xx411c7mD.mp4'))
    })
    expect(spawned[0].command).toBe('/fake/bin/yt-dlp')
    expect(spawned[0].args).toContain('https://www.bilibili.com/video/BV1xx411c7mD')
    expect((await call('/downloads', { method: 'DELETE' })).body.downloads.length).toBeLessThanOrEqual(1)
  })

  it('summarizes a board video through the host model', async () => {
    const fake = fakeBili({ items: [item()], followers: { 22: 10 } })
    const chunks = []
    const llm = {
      prepareCall: async () => ({ config: { provider: 'p', model: 'm' }, stream: async function* () {
        chunks.push('{"summary":"讲AI","points":["快"],"angle":"热点"}')
        yield { type: 'text-delta', index: 0, text: chunks.at(-1) }
        yield { type: 'finish', reason: { kind: 'stop' } }
      } })
    }
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl }, { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } })
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    await call('/summaries', { method: 'POST', body: { bvids: ['BV1xx411c7mD'] } })
    await instance.summaries.idle()
    const state = await call('/state')
    expect(state.body.board[0].summary).toMatchObject({ summary: '讲AI', basis: 'metadata+comments' })
    expect(fake.calls.some(entry => entry.url.includes('/view/conclusion/get'))).toBe(false)
    expect(state.body.board[0].summary).toMatchObject({ missing: 'LOGIN_REQUIRED', asr: { status: 'skipped', reason: 'NO_LOCAL_FILE' } })
  })

  it('refuses cross-site requests and unknown routes', async () => {
    const { routes } = await server()
    const route = routes.get('/api/video-workbench/state')
    const response = await route.fetch(new Request('http://127.0.0.1/api/video-workbench/state', { headers: { 'sec-fetch-site': 'cross-site' } }))
    expect(response.status).toBe(403)
    expect(routes.has('/api/video-workbench/nope')).toBe(false)
  })
})

describe('accounts', () => {
  it('keeps only session cookies from a confirmed login and computes their expiry', () => {
    const parsed = parseLoginCookies(LOGIN_COOKIES, null, NOW)
    expect(parsed.cookies).toEqual({ SESSDATA, bili_jct: 'jct0123456789abcdef', DedeUserID: '77', DedeUserID__ckMd5: 'ck0123', sid: 'sid01' })
    expect(parsed.expiresAt).toBe(NOW + 15552000 * 1000)
    expect(cookieHeader(parsed.cookies)).toBe(`SESSDATA=${SESSDATA}; bili_jct=jct0123456789abcdef; DedeUserID=77; DedeUserID__ckMd5=ck0123; sid=sid01`)
  })

  it('reads the redirect URL when headers carry no cookies and rejects injected values', () => {
    const url = 'https://passport.biligame.com/x/passport-login/web/crossDomain?DedeUserID=77&SESSDATA=sess,1781000000,ab12*c1&bili_jct=jct1&Expires=1800000000'
    expect(parseLoginCookies([], url, NOW).cookies.SESSDATA).toBe(SESSDATA)
    expect(parseLoginCookies([], url, NOW).expiresAt).toBe(1800000000 * 1000)
    expect(() => parseLoginCookies(['SESSDATA=a b; Path=/', 'bili_jct=x', 'DedeUserID=1'], null, NOW)).toThrow(/login/i)
    expect(() => parseLoginCookies(['SESSDATA=a', 'bili_jct=x'], 'https://evil.example/?SESSDATA=a&bili_jct=b&DedeUserID=1', NOW)).toThrow(/login/i)
    expect(cookieHeader({ SESSDATA: 'a\r\nInjected: 1', bili_jct: 'ok' })).toBe('bili_jct=ok')
  })

  it('signs in by QR, stores cookies only in the credential record and never returns them', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [item()], followers: { 22: 10 } }).fetchImpl)
    const { call, credentials, root } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    const { started, result } = await signIn(call, tick)
    expect(started.qr).toMatch(/^data:image\/gif;base64,/)
    expect(result).toMatchObject({ status: 'done', account: { id: 'bilibili-77', name: '测试号', level: 5, vip: true, active: true, status: 'ok' } })
    const stored = credentials.records.get(RECORD)
    expect(stored.kind).toBe('grant')
    expect(stored.payload.accounts['bilibili-77'].cookies.SESSDATA).toBe(SESSDATA)
    const state = await call('/state')
    expect(state.body.accounts.accounts).toEqual([expect.objectContaining({ id: 'bilibili-77', active: true })])
    expect(JSON.stringify(state.body)).not.toContain('sess%2C')
    expect(JSON.stringify(result)).not.toContain('jct0123')
    expect(await readFile(join(root, 'state.json'), 'utf8').catch(() => '')).not.toContain('sess%2C')
  })

  it('reports waiting, scanned and expired QR states without polling Bilibili on every request', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili().fetchImpl, { pollCodes: [86101, 86090, 86038] })
    const { call } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    const { body } = await call('/accounts/login/start', { method: 'POST', body: { platform: 'bilibili' } })
    const poll = () => call('/accounts/login/poll', { method: 'POST', body: { id: body.login.id } })
    expect((await poll()).body.status).toBe('waiting')
    expect((await poll()).body.status).toBe('waiting')
    expect(fake.calls.filter(entry => entry.url.includes('/qrcode/poll'))).toHaveLength(1)
    tick.now += 2000
    expect((await poll()).body.status).toBe('scanned')
    tick.now += 2000
    expect((await poll()).body.status).toBe('expired')
    expect((await poll()).body.error.code).toBe('LOGIN_NOT_FOUND')
    expect((await call('/accounts/login/start', { method: 'POST', body: { platform: 'douyin' } })).body.error.code).toBe('PLATFORM_UNSUPPORTED')
  })

  it('searches with the signed-in account and records the source of each run', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [item()], followers: { 22: 10 } }).fetchImpl)
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    await signIn(call, tick)
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    const search = fake.calls.find(entry => entry.url.includes('/wbi/search/type'))
    expect(search.cookie).toContain(`SESSDATA=${SESSDATA}`)
    expect(search.cookie).toContain('buvid3=GUEST-3')
    const state = (await call('/state')).body
    expect(state.state.watches[0].lastRun.source).toEqual({ via: 'api', identity: 'account', account: '测试号' })
    expect(state.state.runs[0].source.identity).toBe('account')
  })

  it('never reads the search page for a signed-in account, even with the guest option on', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [] }).fetchImpl)
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    await signIn(call, tick)
    await call('/settings', { method: 'POST', body: { pageFallback: true } })
    await expect(instance.bili.search({ keyword: 'AI', page: 1 })).rejects.toMatchObject({ code: 'BILIBILI_VERIFY' })
    expect(fake.calls.some(entry => entry.url.startsWith('https://search.bilibili.com/'))).toBe(false)
  })

  it('marks a rejected account expired and continues as a guest', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [item()] }).fetchImpl)
    const { call, instance, credentials } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    await signIn(call, tick)
    credentials.records.get(RECORD).payload.accounts['bilibili-77'].cookies.SESSDATA = 'revoked'
    const result = await instance.bili.search({ keyword: 'AI', page: 1 })
    expect(result.identity).toBe('guest')
    expect(credentials.records.get(RECORD).payload.accounts['bilibili-77'].status).toBe('expired')
    expect((await call('/state')).body.accounts.accounts[0].status).toBe('expired')
  })

  it('checks, switches and removes accounts', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili().fetchImpl)
    const { call, credentials } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now })
    await signIn(call, tick)
    credentials.records.get(RECORD).payload.accounts['bilibili-88'] = {
      ...credentials.records.get(RECORD).payload.accounts['bilibili-77'], id: 'bilibili-88', mid: 88, name: '副号', addedAt: tick.now + 1
    }
    expect((await call('/accounts/activate', { method: 'POST', body: { id: 'bilibili-88' } })).body.accounts.find(account => account.active).id).toBe('bilibili-88')
    expect((await call('/accounts/check', { method: 'POST', body: { id: 'bilibili-88' } })).body.accounts.find(account => account.id === 'bilibili-88').status).toBe('expired')
    const removed = await call('/accounts/remove', { method: 'POST', body: { id: 'bilibili-88' } })
    expect(removed.body.accounts.map(account => [account.id, account.active])).toEqual([['bilibili-77', true]])
    expect((await call('/accounts/remove', { method: 'POST', body: { id: '../x' } })).body.error.code).toBe('ACCOUNT_INVALID')
  })
})

describe('growth', () => {
  const HOUR = 3_600_000
  it('keeps one snapshot per scan and never replaces the first anchor', () => {
    let history = addSnapshot([], { at: 0, play: 1 })
    history = addSnapshot(history, { at: 5 * 60_000, play: 2 })
    expect(history).toEqual([{ at: 0, play: 1 }])
    history = addSnapshot(history, { at: 20 * 60_000, play: 3 })
    history = addSnapshot(history, { at: 25 * 60_000, play: 4 })
    expect(history.map(point => point.play)).toEqual([1, 4])
    expect(addSnapshot(Array.from({ length: 48 }, (_, index) => ({ at: index * HOUR, play: index })), { at: 60 * HOUR, play: 99 })).toHaveLength(48)
  })

  it('measures plays per hour from snapshots, else labels the lifetime average', () => {
    expect(velocityOf({ play: 5000, history: [{ at: NOW - 2 * HOUR, play: 1000 }, { at: NOW, play: 5000 }] }, NOW))
      .toEqual({ perHour: 2000, basis: 'observed', hours: 2 })
    expect(velocityOf({ play: 10000, pubdate: NOW - 10 * HOUR, history: [{ at: NOW, play: 10000 }] }, NOW))
      .toEqual({ perHour: 1000, basis: 'average', hours: 10 })
    expect(velocityOf({ play: 10, history: [{ at: NOW - 10 * 60_000, play: 1 }, { at: NOW, play: 10 }] }, NOW)).toBeNull()
  })

  it('reports a 24-hour increase only once a day of snapshots exists', () => {
    expect(growth24h({ history: [{ at: NOW - 25 * HOUR, play: 100 }, { at: NOW - HOUR, play: 500 }, { at: NOW, play: 900 }] })).toEqual({ plays: 800, hours: 25 })
    expect(growth24h({ history: [{ at: NOW - 3 * HOUR, play: 100 }, { at: NOW, play: 900 }] })).toBeNull()
  })

  it('requires every tag in all mode and any tag otherwise', () => {
    const base = normalizeSearchItem(item({ tag: 'AI,AI全民制作人' }))
    expect(preFilter(base, watch({ tags: ['AI全民制作人', '教程'] }), NOW)).toBe(true)
    expect(preFilter(base, watch({ tags: ['AI全民制作人', '教程'], tagMode: 'all' }), NOW)).toBe(false)
    expect(preFilter(base, watch({ tags: ['AI全民制作人', 'AI'], tagMode: 'all' }), NOW)).toBe(true)
    expect(() => watchInput(watch({ tagMode: 'some' }))).toThrow(/tag mode/i)
  })

  it('writes a snapshot on every scan and ranks the board by growth', async () => {
    const tick = { now: NOW }
    let plays = 1000
    const fake = fakeBili({ followers: { 22: 10, 33: 10 } })
    const fetchImpl = async (url, init) => String(url).includes('/wbi/search/type')
      ? Response.json({ code: 0, data: { numPages: 1, result: [item({ play: plays }), item({ bvid: 'BV1yy411c7mE', mid: '33', play: 900000, pubdate: (NOW - 30 * DAY_MS) / 1000 })] } })
      : fake.fetchImpl(url, init)
    const { call, instance } = await server({ fetchImpl, clock: () => tick.now })
    const { body } = await call('/watches', { method: 'POST', body: watch({ minPlay: 0, days: 30 }) })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    tick.now += 3_600_000
    plays = 31000
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    const board = (await call('/state')).body.board
    expect(board[0]).toMatchObject({ bvid: 'BV1xx411c7mD', velocity: { perHour: 30000, basis: 'observed', hours: 1 } })
    expect(board[1]).toMatchObject({ bvid: 'BV1yy411c7mE', velocity: { perHour: 0, basis: 'observed' } })
    expect((await call('/video?bvid=BV1xx411c7mD')).body.video.history.map(point => point.play)).toEqual([1000, 31000])
  })
})

describe('subtitles', () => {
  it('prefers human Chinese tracks and accepts only Bilibili subtitle hosts', () => {
    expect(pickSubtitle([{ lan: 'en', subtitle_url: 'a' }, { lan: 'ai-zh', subtitle_url: 'b' }, { lan: 'zh-CN', subtitle_url: 'c' }]).lan).toBe('zh-CN')
    expect(pickSubtitle([{ lan: 'ja', subtitle_url: 'x' }]).lan).toBe('ja')
    expect(pickSubtitle([])).toBeNull()
    expect(subtitleUrl('//aisubtitle.hdslb.com/bfs/x.json?auth_key=1')).toBe('https://aisubtitle.hdslb.com/bfs/x.json?auth_key=1')
    expect(subtitleUrl('https://evil.example/x.json')).toBeNull()
    expect(subtitleUrl('https://aisubtitle.hdslb.com:8443/x.json')).toBeNull()
  })

  it('rejects AI tracks that belong to another video', () => {
    const lines = [{ from: 0, to: 2, content: '你好' }, { from: 2, to: 400, content: '结束' }]
    expect(subtitleUsable({ lan: 'ai-zh' }, lines, 150)).toBe(false)
    expect(subtitleUsable({ lan: 'zh-CN' }, lines, 150)).toBe(true)
    const english = [{ from: 0, to: 10, content: 'This is clearly an English transcript that should never be labelled as a Chinese track by Bilibili at all.' }]
    expect(subtitleUsable({ lan: 'ai-zh' }, english, 150)).toBe(false)
    expect(transcriptText([{ content: 'abc' }, { content: 'def' }], 5)).toEqual({ text: 'abc', truncated: true })
  })

  it('needs a signed-in account for subtitles and says so', async () => {
    const { instance } = await server({ fetchImpl: fakeBili().fetchImpl })
    expect(await instance.bili.transcript({ bvid: 'BV1xx411c7mD', aid: 11, duration: 150 })).toEqual({ text: null, reason: 'LOGIN_REQUIRED' })
  })

  it('summarizes from subtitles once signed in', async () => {
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [item()], followers: { 22: 10 } }).fetchImpl)
    const sent = []
    const llm = {
      prepareCall: async () => ({ config: { provider: 'p', model: 'm' }, stream: async function* (request) {
        sent.push(JSON.parse(request.messages[0].content[0].text))
        yield { type: 'text-delta', index: 0, text: '{"summary":"讲先写分镜再生成的 AI 短片流程","points":["分镜先行"],"angle":"可复制"}' }
        yield { type: 'finish', reason: { kind: 'stop' } }
      } })
    }
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now }, { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) } })
    await signIn(call, tick)
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    await call('/summaries', { method: 'POST', body: { bvids: ['BV1xx411c7mD'] } })
    await instance.summaries.idle()
    expect(sent[0].content.transcript).toEqual({ source: 'subtitle', lan: 'ai-zh', ai: true, text: '[00:00] 大家好，今天讲 AI 短片 先写分镜再生成' })
    const summary = (await call('/state')).body.board[0].summary
    expect(sent[0].content.official).toEqual({ summary: '官方：讲 AI 短片流程', outline: [{ title: '分镜', t: 3, parts: [{ t: 3, text: '先写分镜' }] }] })
    expect(fake.calls.some(entry => entry.url.includes('/view/conclusion/get'))).toBe(true)
    expect(summary).toMatchObject({ basis: 'subtitle+official+comments', subtitle: { lan: 'ai-zh', ai: true }, comments: 1, official: { summary: '官方：讲 AI 短片流程' } })
    expect(summary.asr).toBeUndefined()
  })
})

describe('account downloads', () => {
  it('writes a Netscape jar that cannot carry injected lines', () => {
    const jar = netscapeCookies({ SESSDATA, bili_jct: 'x\ty', 'bad name': 'v' }, Date.UTC(2027, 0, 1))
    expect(jar.split('\n')).toEqual(['# Netscape HTTP Cookie File', `.bilibili.com\tTRUE\t/\tTRUE\t${Date.UTC(2027, 0, 1) / 1000}\tSESSDATA\t${SESSDATA}`, ''])
    const args = downloadArgs({ bvid: 'BV1xx411c7mD', directory: '/tmp', browserCookies: 'chrome', cookieFile: '/tmp/jar.txt' })
    expect(args[args.indexOf('--cookies') + 1]).toBe('/tmp/jar.txt')
    expect(args).not.toContain('--cookies-from-browser')
  })

  it('passes the account jar to yt-dlp and deletes it when the download ends', async () => {
    const { EventEmitter } = await import('node:events')
    const { stat: statFile } = await import('node:fs/promises')
    const tick = { now: NOW }
    const fake = withPassport(fakeBili({ items: [item()], followers: { 22: 10 } }).fetchImpl)
    const seen = []
    const spawn = (command, args) => {
      const file = args[args.indexOf('--cookies') + 1]
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      child.kill = () => {}
      setTimeout(async () => {
        const info = await statFile(file)
        seen.push({ file, mode: info.mode & 0o777, text: await readFile(file, 'utf8') })
        child.emit('close', 0)
      }, 5)
      return child
    }
    const tools = async () => ({ ytDlp: '/fake/bin/yt-dlp', ffmpeg: '/fake/bin/ffmpeg', ffmpegDir: '/fake/bin' })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl, clock: () => tick.now, spawn, tools })
    await signIn(call, tick)
    const { body } = await call('/watches', { method: 'POST', body: watch() })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    await call('/downloads', { method: 'POST', body: { bvids: ['BV1xx411c7mD'] } })
    await vi.waitFor(async () => expect((await call('/downloads')).body.downloads[0].status).toBe('done'))
    expect(seen[0].mode).toBe(0o600)
    expect(seen[0].text).toContain(`SESSDATA\t${SESSDATA}`)
    await expect(statFile(seen[0].file)).rejects.toMatchObject({ code: 'ENOENT' })
    expect((await call('/downloads')).body.downloads[0].identity).toBe('account')
  })

  it('sweeps only stale jars left by a crash', async () => {
    const root = await directory('vwb-sweep-')
    const { mkdir: makeDir, utimes, readdir: list } = await import('node:fs/promises')
    await makeDir(join(root, 'vwb-cookies-old'))
    await makeDir(join(root, 'vwb-cookies-new'))
    await makeDir(join(root, 'other'))
    const old = new Date(Date.now() - 7 * 3600_000)
    await utimes(join(root, 'vwb-cookies-old'), old, old)
    await sweepCookieJars(root)
    expect((await list(root)).sort()).toEqual(['other', 'vwb-cookies-new'])
  })
})

function codeOf(fn) {
  try { fn(); return null } catch (error) { return error.code }
}

describe('render effects', () => {
  it('applies defaults and rejects out-of-range parameters', () => {
    expect(normalizeEffects([{ type: 'clean' }])).toEqual([{ type: 'clean', threshold: 35, minSilence: 0.4, padding: 0.12 }])
    expect(normalizeEffects([{ type: 'jump' }])).toEqual([{ type: 'jump', every: 3, drop: 0.6 }])
    expect(normalizeEffects([{ type: 'decimate' }])).toEqual([{ type: 'decimate', fps: 12 }])
    expect(normalizeEffects([{ type: 'sweep' }])).toEqual([{ type: 'sweep', period: 4, intensity: 0.55, slope: 0.78, warmth: 0.85 }])
    expect(codeOf(() => normalizeEffects([{ type: 'clean', threshold: 35.5 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'clean', threshold: 61 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'clean', minSilence: 3.1 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'clean', padding: -0.1 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'jump', every: 2, drop: 2 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'decimate', fps: 4 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'decimate', fps: 31 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'sweep', period: 1 }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'sweep', warmth: 1.1 }]))).toBe('EFFECT_PARAMS')
  })

  it('rejects conflicts, duplicates, unknown effects and bad lengths', () => {
    expect(codeOf(() => normalizeEffects([{ type: 'clean' }, { type: 'jump' }]))).toBe('EFFECTS_CONFLICT')
    expect(codeOf(() => normalizeEffects([{ type: 'sweep' }, { type: 'sweep' }]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'zoom' }]))).toBe('EFFECT_UNKNOWN')
    expect(codeOf(() => normalizeEffects([]))).toBe('EFFECT_PARAMS')
    expect(codeOf(() => normalizeEffects([{ type: 'decimate' }, { type: 'decimate' }, { type: 'decimate' }, { type: 'decimate' }, { type: 'decimate' }]))).toBe('EFFECT_PARAMS')
  })

  it('summarizes effects for the output filename', () => {
    expect(effectSummary([{ type: 'clean' }, { type: 'decimate', fps: 12 }, { type: 'sweep' }])).toBe('clean+12fps+sweep')
    expect(outputName({ file: '/tmp/我的 视频.mp4', effects: [{ type: 'decimate', fps: 12 }], id: '01234567-89ab-cdef-0123-456789abcdef' }))
      .toBe('我的 视频-12fps-01234567.mp4')
  })

  it('validates the trim window and clamps it to the real duration', () => {
    expect(normalizeTrim({ start: 5, end: 20 })).toEqual({ start: 5, end: 20 })
    expect(normalizeTrim({ start: 5.0004, end: 20.1236 })).toEqual({ start: 5, end: 20.124 })
    expect(normalizeTrim({ start: 5, end: 20 }, 12)).toEqual({ start: 5, end: 12 })
    expect(normalizeTrim({ start: 30, end: 40 }, 12)).toEqual({ start: 11.5, end: 12 })
    expect(codeOf(() => normalizeTrim({ start: -1, end: 20 }))).toBe('TRIM_INVALID')
    expect(codeOf(() => normalizeTrim({ start: 10, end: 10.2 }))).toBe('TRIM_INVALID')
    expect(codeOf(() => normalizeTrim({ start: '1', end: 2 }))).toBe('TRIM_INVALID')
    expect(codeOf(() => normalizeTrim([]))).toBe('TRIM_INVALID')
    expect(isWholeRange(null, 60)).toBe(true)
    expect(isWholeRange({ start: 0, end: 60 }, 60)).toBe(true)
    expect(isWholeRange({ start: 1, end: 60 }, 60)).toBe(false)
    expect(trimSilences([[0, 2], [10, 12], [70, 76]], { start: 5, end: 20 })).toEqual([[5, 7]])
    expect(trimSilences([[10, 12]], null)).toEqual([[10, 12]])
    expect(outputName({ file: '/tmp/a.mp4', effects: [{ type: 'sweep' }], id: '01234567-89ab', trim: { start: 5, end: 20 } })).toBe('a-sweep-5s-20s-01234567.mp4')
  })
})

describe('render filters', () => {
  it('parses silence intervals, including a trailing one', () => {
    const text = '[silencedetect @ 0x1] silence_start: 10\n[silencedetect @ 0x1] silence_end: 12 | silence_duration: 2\n[silencedetect @ 0x1] silence_start: 50\n'
    expect(silenceIntervals(text, 60)).toEqual([[10, 12], [50, 60]])
    expect(silenceIntervals('', 60)).toEqual([])
  })

  it('keeps the talk and pads each cut into the silence', () => {
    expect(keepRanges([[10, 12], [50, 60]], 60, 0.12)).toEqual([[0, 10.12], [11.88, 50.12]])
    expect(keepRanges([[0, 2]], 60, 0.12)).toEqual([[1.88, 60]])
    expect(keepRanges([[0, 60]], 60, 0.12)).toEqual([])
    expect(keepRanges([], 60)).toEqual([[0, 60]])
  })

  it('orders select, fps and audio sync exactly as the pipeline requires', () => {
    const clean = renderFilters({ effects: normalizeEffects([{ type: 'clean' }, { type: 'decimate', fps: 10 }]), duration: 60, silences: [[10, 12]] })
    expect(clean.video).toBe("scale=trunc(iw/2)*2:trunc(ih/2)*2,select='between(t,0,10.12)+between(t,11.88,60)',setpts=N/FRAME_RATE/TB,fps=10")
    expect(clean.audio).toBe("aselect='between(t,0,10.12)+between(t,11.88,60)',asetpts=N/SR/TB")
    expect(clean.trimmed).toBe(true)
    const jump = renderFilters({ effects: normalizeEffects([{ type: 'jump', every: 3, drop: 0.6 }, { type: 'decimate', fps: 12 }]), duration: 30 })
    expect(jump.video).toBe("scale=trunc(iw/2)*2:trunc(ih/2)*2,select='lt(mod(t,3),2.4)',setpts=N/FRAME_RATE/TB,fps=12")
    expect(jump.audio).toBe("aselect='lt(mod(t,3),2.4)',asetpts=N/SR/TB")
    const silent = renderFilters({ effects: normalizeEffects([{ type: 'clean' }]), duration: 60, silences: [] })
    expect(silent.trimmed).toBe(false)
    expect(silent.video).not.toContain('select=')
  })

  it('scopes select, fps and silence math to the trim window', () => {
    const trim = { start: 20, end: 50 }
    const clean = renderFilters({ effects: normalizeEffects([{ type: 'clean' }]), duration: 60, silences: [[22, 24], [40, 42]], trim })
    expect(clean.trim).toEqual(trim)
    expect(clean.video).toContain("select='between(t,0,2.12)+between(t,3.88,20.12)+between(t,21.88,30)'")
    const jump = renderFilters({ effects: normalizeEffects([{ type: 'jump', every: 3, drop: 0.6 }]), duration: 60, trim })
    expect(jump.video).toContain("select='lt(mod(t,3),2.4)'")
    const whole = renderFilters({ effects: normalizeEffects([{ type: 'sweep' }]), duration: 30, trim: { start: 0, end: 30 } })
    expect(whole.trim).toBeNull()
    const args = renderArgs({
      source: '/in.mp4', output: '/out.mp4', sweep: null, sweepPath: null,
      filters: { ...clean, audio: clean.audio, trimmed: true }
    })
    expect(args.slice(0, 9)).toEqual(['-n', '-hide_banner', '-loglevel', 'error', '-ss', '20', '-t', '30', '-i'])
    expect(silenceArgs({ source: '/in.mp4', clean: { threshold: 35, minSilence: 0.4, trim } }))
      .toEqual(['-hide_banner', '-nostats', '-progress', 'pipe:1', '-ss', '20', '-t', '30', '-i', '/in.mp4', '-af', 'silencedetect=n=-35dB:d=0.4', '-f', 'null', '-'])
  })

  it('bakes the verified light band and overlays it in gbrp', () => {
    const sweep = normalizeEffects([{ type: 'sweep' }])[0]
    const lavfi = sweepLavfi(sweep)
    expect(lavfi).toContain('color=c=black:s=480x270:r=30:d=4')
    expect(lavfi).toContain('format=gbrp')
    expect(lavfi).toContain("geq=r='255*(0.55*")
    expect(lavfi).toContain("g='0.8475*")
    expect(lavfi).toContain("b='0.707*")
    expect(lavfi).toContain('mod(T,4)')
    expect(sweepCacheName(sweep)).toMatch(/^sweep-[0-9a-f]{12}\.mp4$/)
    expect(sweepCacheName({ ...sweep, warmth: 0.5 })).not.toBe(sweepCacheName(sweep))
    const bake = sweepBakeArgs({ sweep, path: '/cache/sweep-abc.mp4' })
    expect(bake).toContain('lavfi')
    expect(bake[bake.indexOf('-crf') + 1]).toBe('16')
    expect(bake.at(-1)).toBe('/cache/sweep-abc.mp4')
  })

  it('builds array arguments with -n, progress, optional audio and even sweep dimensions', () => {
    const filters = renderFilters({ effects: normalizeEffects([{ type: 'clean' }]), duration: 60, silences: [[10, 12]] })
    const plain = renderArgs({ source: '/in.mp4', output: '/out.mp4', filters, sweep: null, sweepPath: null })
    expect(plain).toContain('-n')
    expect(plain[plain.indexOf('-progress') + 1]).toBe('pipe:1')
    expect(plain).toContain('-nostats')
    expect(plain).toContain('0:a?')
    expect(plain[plain.indexOf('-c:a') + 1]).toBe('aac')
    expect(plain[plain.indexOf('-b:a') + 1]).toBe('192k')
    expect(plain[plain.indexOf('-g') + 1]).toBe('30')
    expect(plain[plain.indexOf('-vf') + 1]).toContain("select='between(t,0,10.12)")
    expect(plain.at(-1)).toBe('/out.mp4')
    const overlay = renderArgs({
      source: '/in.mp4', output: '/out.mp4', sweep: { type: 'sweep' }, sweepPath: '/cache/sweep-abc.mp4',
      filters: { video: 'scale=trunc(iw/2)*2:trunc(ih/2)*2', audio: '', trimmed: false }, width: 1919, height: 1079
    })
    expect(overlay[overlay.indexOf('-stream_loop') + 1]).toBe('-1')
    expect(overlay[overlay.indexOf('-map') + 1]).toBe('[v]')
    const graph = overlay[overlay.indexOf('-filter_complex') + 1]
    expect(graph).toContain('[1:v]scale=1918:1078:flags=bicubic,format=gbrp[sw]')
    expect(graph).toContain('[b][sw]blend=all_mode=screen:shortest=1,format=yuv420p[v]')
    expect(overlay[overlay.indexOf('-c:a') + 1]).toBe('copy')
    expect(probeArgs('/in.mp4')).toEqual(['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '/in.mp4'])
    expect(silenceArgs({ source: '/in.mp4', clean: { threshold: 35, minSilence: 0.4 } })[silenceArgs({ source: '/in.mp4', clean: { threshold: 35, minSilence: 0.4 } }).indexOf('-af') + 1]).toBe('silencedetect=n=-35dB:d=0.4')
  })
})

describe('tool locator', () => {
  it('derives ffprobe from the ffmpeg directory', () => {
    expect(siblingProbe('/opt/homebrew/bin/ffmpeg', 'darwin')).toBe('/opt/homebrew/bin/ffprobe')
    expect(siblingProbe('C:\\tools\\ffmpeg.exe', 'win32')).toBe('C:\\tools\\ffprobe.exe')
    expect(siblingProbe(null)).toBeNull()
  })

  it('prefers the sibling ffprobe and falls back to PATH', async () => {
    const allowing = (...paths) => {
      const allowed = new Set(paths)
      return async path => { if (!allowed.has(path)) throw Object.assign(new Error('missing'), { code: 'ENOENT' }) }
    }
    const sibling = await createToolLocator({ platform: 'linux', env: { PATH: '/fake/bin' }, home: '/nobody', accessImpl: allowing('/fake/bin/ffmpeg', '/fake/bin/ffprobe') })()
    expect(sibling).toEqual({ ytDlp: null, ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin', galleryDl: null })
    const gallery = await createToolLocator({ platform: 'linux', env: { PATH: '/fake/bin' }, home: '/nobody', accessImpl: allowing('/fake/bin/gallery-dl') })()
    expect(gallery.galleryDl).toBe('/fake/bin/gallery-dl')
    const fallback = await createToolLocator({ platform: 'linux', env: { PATH: '/fake/bin:/other' }, home: '/nobody', accessImpl: allowing('/fake/bin/ffmpeg', '/other/ffprobe') })()
    expect(fallback.ffprobe).toBe('/other/ffprobe')
  })
})

describe('render store', () => {
  it('drops malformed persisted renders', async () => {
    const root = await directory()
    await writeFile(join(root, 'state.json'), JSON.stringify({
      version: 1, revision: 1,
      renders: [{ id: 'ok', downloadId: 'd', effects: [{ type: 'sweep' }], status: 'done' }, { id: 'no-effects', downloadId: 'd' }, { effects: [] }]
    }))
    expect((await createStore(root).read()).renders.map(item => item.id)).toEqual(['ok'])
  })

  it('trims only the oldest finished renders above the cap', async () => {
    const root = await directory()
    const store = createStore(root)
    await store.update(state => {
      for (let index = 0; index < 205; index++) state.renders.push({ id: `r${index}`, downloadId: 'd', effects: [], status: index < 3 ? 'running' : 'done' })
    })
    const state = await store.read()
    expect(state.renders).toHaveLength(200)
    expect(state.renders.some(item => item.id === 'r0')).toBe(true)
    expect(state.renders.some(item => item.id === 'r3')).toBe(false)
    expect(state.renders.at(-1).id).toBe('r204')
  })
})

/** Fake ffprobe/ffmpeg: probe, silence lines, a cached loop bake, then a render with split progress chunks. */
function renderSpawner({ duration = 60, outputDuration = null, width = 1920, height = 1080, silences = [], control = {} } = {}) {
  const calls = []
  const pending = []
  const spawn = (command, args) => {
    calls.push({ command, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    let closed = false
    child.kill = () => {
      if (closed) return
      closed = true
      setTimeout(() => child.emit('close', 143), 0)
    }
    setTimeout(() => {
      if (closed) return
      if (args.includes('lavfi')) {
        if (control.bakeFail) { child.stderr.emit('data', Buffer.from('Error preparing the light band\n')); closed = true; child.emit('close', 1); return }
        writeFileSync(args.at(-1), 'loop')
        closed = true; child.emit('close', 0); return
      }
      if (args.includes('-show_format')) {
        if (control.probeFail) { child.stderr.emit('data', Buffer.from('moov atom not found\n')); closed = true; child.emit('close', 1); return }
        const target = String(args.at(-1) || '')
        if (control.outputProbeFail && /[\\/]剪辑[\\/]/.test(target)) {
          child.stderr.emit('data', Buffer.from('Invalid data found\n')); closed = true; child.emit('close', 1); return
        }
        const measured = outputDuration !== null && /[\\/]剪辑[\\/]/.test(target) ? outputDuration : duration
        const answer = () => {
          if (closed) return
          child.stdout.emit('data', Buffer.from(JSON.stringify({ format: { duration: String(measured) }, streams: [{ codec_type: 'video', width, height }] })))
          closed = true; child.emit('close', 0)
        }
        // Hold the post-render probe so a cancel can land while it is open.
        if (control.holdOutputProbe && /[\\/]剪辑[\\/]/.test(target)) { pending.push(answer); return }
        answer(); return
      }
      if (args.some(arg => String(arg).startsWith('silencedetect='))) {
        if (control.silenceFail) { child.stderr.emit('data', Buffer.from('silence detection failed\n')); closed = true; child.emit('close', 1); return }
        for (const [start, end] of silences) child.stderr.emit('data', Buffer.from(`[silencedetect @ 0x1] silence_start: ${start}\n[silencedetect @ 0x1] silence_end: ${end} | silence_duration: ${end - start}\n`))
        child.stdout.emit('data', Buffer.from('out_time_us=30000000\nspeed=8x\nprogress=continue\n'))
        closed = true; child.emit('close', 0); return
      }
      if (control.hang) return
      if (control.failRender) { child.stderr.emit('data', Buffer.from('Conversion failed!\n')); closed = true; child.emit('close', 1); return }
      child.stdout.emit('data', Buffer.from('out_time_us=15000000\nspeed=1.5'))
      child.stdout.emit('data', Buffer.from('x\nout_time_us=60000000\nspeed=1.8x\nprogress=end\n'))
      closed = true; child.emit('close', 0)
    }, 5)
    return child
  }
  const tools = async () => ({ ytDlp: '/fake/bin/yt-dlp', ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin' })
  return { calls, spawn, tools, control, release: () => pending.splice(0).forEach(answer => answer()) }
}

async function seedRenderSource(instance, root) {
  const source = join(root, 'src.mp4')
  await writeFile(source, 'source')
  await instance.store.update(state => {
    state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', title: '标题', status: 'done', file: source, createdAt: NOW })
  })
  return source
}

async function settledRenders(call, check) {
  await vi.waitFor(async () => expect(check((await call('/renders')).body.renders)).toBe(true))
  return (await call('/renders')).body.renders
}

describe('render server', () => {
  it('accepts only a finished download id and never a file path', async () => {
    const harness = renderSpawner()
    const { call, instance } = await server({ spawn: harness.spawn, tools: harness.tools })
    const missing = await call('/renders', { method: 'POST', body: { downloadId: 'nope', effects: [{ type: 'clean' }] } })
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('DOWNLOAD_NOT_FOUND')
    await instance.store.update(state => { state.downloads.push({ id: 'd2', bvid: 'BV1xx411c7mD', title: 't', status: 'running', file: null, createdAt: NOW }) })
    const notReady = await call('/renders', { method: 'POST', body: { downloadId: 'd2', effects: [{ type: 'clean' }] } })
    expect(notReady.status).toBe(409)
    expect(notReady.body.error.code).toBe('DOWNLOAD_NOT_READY')
    const pathOnly = await call('/renders', { method: 'POST', body: { file: '/etc/passwd', effects: [{ type: 'clean' }] } })
    expect(pathOnly.status).toBe(404)
    expect(pathOnly.body.error.code).toBe('DOWNLOAD_NOT_FOUND')
    expect(harness.calls).toEqual([])
  })

  it('renders clean with silence detection, a padded select and progress lines', async () => {
    const harness = renderSpawner({ duration: 60, silences: [[10, 12]] })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = await seedRenderSource(instance, root)
    const queued = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'clean' }] } })
    expect(queued.status).toBe(200)
    expect(queued.body.renders[0]).toMatchObject({
      downloadId: 'd1', title: '标题', status: 'queued', progress: 0, source,
      effects: [{ type: 'clean', threshold: 35, minSilence: 0.4, padding: 0.12 }]
    })
    const list = await settledRenders(call, renders => renders[0].status === 'done')
    expect(list[0].progress).toBe(100)
    expect(list[0].message).toBe('1.8x')
    expect(list[0].output).toMatch(/[\\/]剪辑[\\/]src-clean-[0-9a-f]{8}\.mp4$/)
    const silence = harness.calls.find(call => call.args.some(arg => String(arg).startsWith('silencedetect=')))
    expect(silence.args[silence.args.indexOf('-af') + 1]).toBe('silencedetect=n=-35dB:d=0.4')
    const render = harness.calls.find(call => call.args.includes('-movflags'))
    expect(render.args).toContain('-n')
    expect(render.args[render.args.indexOf('-progress') + 1]).toBe('pipe:1')
    expect(render.args[render.args.indexOf('-vf') + 1]).toContain("select='between(t,0,10.12)+between(t,11.88,60)'")
    expect(render.args[render.args.indexOf('-af') + 1]).toBe("aselect='between(t,0,10.12)+between(t,11.88,60)',asetpts=N/SR/TB")
    expect(render.args).toContain('0:a?')
    expect(render.args[render.args.indexOf('-c:a') + 1]).toBe('aac')
    expect(render.args[render.args.indexOf('-b:a') + 1]).toBe('192k')
    expect(render.args[render.args.indexOf('-c:v') + 1]).toBe('libx264')
    expect(render.args[render.args.indexOf('-preset') + 1]).toBe('veryfast')
    expect(render.args[render.args.indexOf('-crf') + 1]).toBe('20')
    expect(render.args[render.args.indexOf('-movflags') + 1]).toBe('+faststart')
    expect(render.args.at(-1)).toBe(list[0].output)
    const snapshot = await call('/state')
    expect(snapshot.body.renders[0].status).toBe('done')
    expect(snapshot.body.state.renders[0].id).toBe(list[0].id)
  })

  it('cuts a trim window, scopes silence detection to it and rejects bad ranges', async () => {
    const harness = renderSpawner({ duration: 60, silences: [[12, 13.5]] })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    const bad = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'sweep' }], trim: { start: 30, end: 5 } } })
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('TRIM_INVALID')
    const queued = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'clean' }], trim: { start: 10, end: 35 } } })
    expect(queued.status).toBe(200)
    expect(queued.body.renders[0].trim).toEqual({ start: 10, end: 35 })
    const list = await settledRenders(call, renders => renders[0].status === 'done')
    expect(list[0].output).toMatch(/[\\/]剪辑[\\/]src-clean-10s-35s-[0-9a-f]{8}\.mp4$/)
    const silence = harness.calls.find(entry => entry.args.some(arg => String(arg).startsWith('silencedetect=')))
    expect(silence.args.slice(0, 9)).toEqual(['-hide_banner', '-nostats', '-progress', 'pipe:1', '-ss', '10', '-t', '25', '-i'])
    const render = harness.calls.find(entry => entry.args.includes('-movflags'))
    expect(render.args.slice(0, 9)).toEqual(['-n', '-hide_banner', '-loglevel', 'error', '-ss', '10', '-t', '25', '-i'])
    expect(render.args[render.args.indexOf('-vf') + 1]).toContain("select='between(t,0,2.12)+between(t,3.38,25)'")
    expect(render.args[render.args.indexOf('-af') + 1]).toBe("aselect='between(t,0,2.12)+between(t,3.38,25)',asetpts=N/SR/TB")
  })

  // A cut render is shorter than its source; the publish package and the
  // Maitian export both read render.duration, so it must describe the output.
  it('records the finished render length rather than the source length', async () => {
    const harness = renderSpawner({ duration: 60, outputDuration: 23.5, silences: [[12, 13.5]] })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'clean' }], trim: { start: 10, end: 35 } } })
    const list = await settledRenders(call, renders => renders[0].status === 'done')
    expect(list[0].duration).toBeCloseTo(23.5, 3)
    const probes = harness.calls.filter(entry => entry.args.includes('-show_format'))
    expect(probes).toHaveLength(2)
    expect(probes.at(-1).args.at(-1)).toBe(list[0].output)
  })

  it('falls back to the trimmed span when the output cannot be probed', async () => {
    const harness = renderSpawner({ duration: 60, control: { outputProbeFail: true } })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }], trim: { start: 10, end: 35 } } })
    const list = await settledRenders(call, renders => renders[0].status === 'done')
    expect(list[0].duration).toBeCloseTo(25, 3)
  })

  it('keeps a cancel that lands while the output is being measured', async () => {
    const harness = renderSpawner({ duration: 60, outputDuration: 23.5, control: { holdOutputProbe: true } })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }], trim: { start: 10, end: 35 } } })
    await vi.waitFor(() => expect(harness.calls.some(entry => /[\\/]剪辑[\\/]/.test(String(entry.args.at(-1) || '')))).toBe(true))
    const running = (await call('/renders')).body.renders[0]
    expect(running.status).toBe('running')
    await call('/renders/action', { method: 'POST', body: { id: running.id, action: 'cancel' } })
    harness.release()
    // Give the held probe time to unwind after the release.
    await new Promise(resolve => setTimeout(resolve, 200))
    const list = (await call('/renders')).body.renders
    expect(list[0].status).toBe('cancelled')
    expect(await stat(list[0].output).catch(() => null)).toBeNull()
  })

  it('decimates without touching audio and jump-cuts video with audio', async () => {
    const harness = renderSpawner()
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] } })
    await settledRenders(call, renders => renders[0].status === 'done')
    const decimate = harness.calls.find(call => call.args.includes('-movflags'))
    const decimateFilter = decimate.args[decimate.args.indexOf('-vf') + 1]
    expect(decimateFilter).toContain('fps=12')
    expect(decimateFilter).not.toContain('select=')
    expect(decimate.args[decimate.args.indexOf('-c:a') + 1]).toBe('copy')
    expect(decimate.args).not.toContain('-af')

    const jumpHarness = renderSpawner()
    const jump = await server({ spawn: jumpHarness.spawn, tools: jumpHarness.tools })
    await seedRenderSource(jump.instance, jump.root)
    await jump.call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'jump', every: 3, drop: 0.6 }, { type: 'decimate', fps: 10 }] } })
    await settledRenders(jump.call, renders => renders[0].status === 'done')
    const cut = jumpHarness.calls.find(call => call.args.includes('-movflags'))
    const cutFilter = cut.args[cut.args.indexOf('-vf') + 1]
    expect(cutFilter).toContain("select='lt(mod(t,3),2.4)'")
    expect(cutFilter).toContain('setpts=N/FRAME_RATE/TB,fps=10')
    expect(cut.args[cut.args.indexOf('-af') + 1]).toBe("aselect='lt(mod(t,3),2.4)',asetpts=N/SR/TB")
    expect(cut.args[cut.args.indexOf('-c:a') + 1]).toBe('aac')
  })

  it('bakes the light band once and overlays it at the probed size', async () => {
    const harness = renderSpawner({ width: 1919, height: 1079 })
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    const body = { downloadId: 'd1', effects: [{ type: 'sweep', period: 4, intensity: 0.55, slope: 0.78, warmth: 0.85 }, { type: 'decimate', fps: 12 }] }
    await call('/renders', { method: 'POST', body })
    await settledRenders(call, renders => renders[0].status === 'done')
    const bake = harness.calls.find(call => call.args.includes('lavfi'))
    const lavfi = bake.args[bake.args.indexOf('-i') + 1]
    expect(lavfi).toContain('color=c=black:s=480x270:r=30:d=4')
    expect(lavfi).toContain("geq=r='255*(0.55*")
    expect(bake.args.at(-1)).toMatch(/sweep-[0-9a-f]{12}\.mp4$/)
    const render = harness.calls.find(call => call.args.includes('-movflags'))
    const graph = render.args[render.args.indexOf('-filter_complex') + 1]
    expect(graph).toContain('[1:v]scale=1918:1078:flags=bicubic,format=gbrp[sw]')
    expect(graph).toContain('[b][sw]blend=all_mode=screen:shortest=1,format=yuv420p[v]')
    expect(render.args[render.args.indexOf('-map') + 1]).toBe('[v]')
    expect(render.args[render.args.indexOf('-c:a') + 1]).toBe('copy')
    const bakes = harness.calls.filter(call => call.args.includes('lavfi')).length
    await call('/renders', { method: 'POST', body })
    await settledRenders(call, renders => renders.filter(item => item.status === 'done').length === 2)
    expect(harness.calls.filter(call => call.args.includes('lavfi')).length).toBe(bakes)
  })

  it('cancels a running render and retries a failed one', async () => {
    const harness = renderSpawner()
    harness.control.hang = true
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    const created = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] } })
    const id = created.body.renders[0].id
    await settledRenders(call, renders => renders[0].status === 'running')
    const cancelled = await call('/renders/action', { method: 'POST', body: { id, action: 'cancel' } })
    expect(cancelled.body.renders[0].status).toBe('cancelled')
    harness.control.hang = false
    harness.control.failRender = true
    await call('/renders/action', { method: 'POST', body: { id, action: 'retry' } })
    const failed = await settledRenders(call, renders => renders[0].status === 'failed' && renders[0].message === 'Conversion failed!')
    expect(failed[0]).toMatchObject({ error: 'RENDER_FAILED', message: 'Conversion failed!' })
    harness.control.failRender = false
    await call('/renders/action', { method: 'POST', body: { id, action: 'retry' } })
    const done = await settledRenders(call, renders => renders[0].status === 'done')
    expect(done[0].progress).toBe(100)
  })

  it('lets an immediate retry win over the cancelled child winding down', async () => {
    const harness = renderSpawner()
    harness.control.hang = true
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    await seedRenderSource(instance, root)
    const created = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] } })
    const id = created.body.renders[0].id
    await settledRenders(call, renders => renders[0].status === 'running')

    harness.control.hang = false
    await call('/renders/action', { method: 'POST', body: { id, action: 'cancel' } })
    // Retry while the killed ffmpeg is still closing; its close handler must not
    // write a failure into the attempt that replaced it.
    const listed = await call('/renders/action', { method: 'POST', body: { id, action: 'retry' } })
    expect(listed.body.renders[0].status).toBe('queued')

    const done = await settledRenders(call, renders => renders[0].status === 'done')
    expect(done[0]).toMatchObject({ status: 'done', progress: 100 })
  })

  it('fails when the source file is gone and when ffprobe is missing', async () => {
    const harness = renderSpawner()
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = await seedRenderSource(instance, root)
    await rm(source)
    await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'sweep' }] } })
    const missing = await settledRenders(call, renders => renders[0].status === 'failed')
    expect(missing[0].error).toBe('FILE_MISSING')
    const noProbe = await server({ spawn: harness.spawn, tools: async () => ({ ytDlp: null, ffmpeg: '/fake/bin/ffmpeg', ffprobe: null, ffmpegDir: '/fake/bin' }) })
    await seedRenderSource(noProbe.instance, noProbe.root)
    await noProbe.call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate' }] } })
    const broken = await settledRenders(noProbe.call, renders => renders[0].status === 'failed')
    expect(broken[0].error).toBe('FFPROBE_MISSING')
  })

  it('clears only finished renders and marks active renders interrupted on recovery', async () => {
    const { call, instance } = await server()
    await instance.store.update(state => {
      state.renders.push(
        { id: 'a', downloadId: 'd', effects: [], status: 'done' },
        { id: 'b', downloadId: 'd', effects: [], status: 'failed' },
        { id: 'c', downloadId: 'd', effects: [], status: 'cancelled' },
        { id: 'd', downloadId: 'd', effects: [], status: 'queued' },
        { id: 'e', downloadId: 'd', effects: [], status: 'running' }
      )
    })
    const cleared = await call('/renders/action', { method: 'POST', body: { action: 'clear' } })
    expect(cleared.body.renders.map(item => item.id).sort()).toEqual(['d', 'e'])
    await instance.renders.recover()
    const state = await instance.store.read()
    expect(state.renders.map(item => [item.id, item.status, item.error])).toEqual([['d', 'failed', 'INTERRUPTED'], ['e', 'failed', 'INTERRUPTED']])
    expect(state.renders.every(item => typeof item.finishedAt === 'number')).toBe(true)
  })

  it('reveals a finished render with the platform command', async () => {
    const reveal = async platform => {
      const harness = renderSpawner()
      const { call, instance, root } = await server({ platform, spawn: harness.spawn, tools: harness.tools })
      const source = join(root, 'src.mp4')
      await writeFile(source, 'source')
      const output = join(root, 'out', 'src-sweep-0123abcd.mp4')
      await mkdir(dirname(output), { recursive: true })
      await writeFile(output, 'video')
      await instance.store.update(state => {
        state.renders.push({ id: 'r1', downloadId: 'd1', title: 't', effects: [{ type: 'sweep' }], status: 'done', progress: 100, source, output, createdAt: NOW })
      })
      const result = await call('/renders/action', { method: 'POST', body: { id: 'r1', action: 'reveal' } })
      return { result, calls: harness.calls, output }
    }
    const mac = await reveal('darwin')
    expect(mac.result.status).toBe(200)
    expect(mac.calls.find(call => call.command === 'open').args).toEqual(['-R', mac.output])
    const windows = await reveal('win32')
    expect(windows.calls.find(call => call.command === 'explorer.exe').args).toEqual(['/select,', windows.output])
    const linux = await reveal('linux')
    expect(linux.calls.find(call => call.command === 'xdg-open').args).toEqual([dirname(linux.output)])
  })
})

describe('render cancellation and naming', () => {
  it('does not start a render that was cancelled during setup', async () => {
    let release
    const gate = new Promise(resolve => { release = resolve })
    let reached
    const entered = new Promise(resolve => { reached = resolve })
    const calls = []
    const spawn = (command, args) => {
      calls.push({ command, args })
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      child.kill = () => child.emit('close', 143)
      return child
    }
    const tools = async () => {
      reached()
      await gate
      return { ytDlp: null, ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin' }
    }
    const { call, instance, root } = await server({ spawn, tools })
    await seedRenderSource(instance, root)
    const created = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'decimate' }] } })
    const id = created.body.renders[0].id
    await entered
    const cancelled = await call('/renders/action', { method: 'POST', body: { id, action: 'cancel' } })
    expect(cancelled.body.renders[0].status).toBe('cancelled')
    release()
    await new Promise(resolve => setTimeout(resolve, 30))
    const final = (await call('/renders')).body.renders[0]
    expect(final.status).toBe('cancelled')
    expect(final.error).toBeUndefined()
    expect(calls).toHaveLength(0)
  })

  it('kills the light-band bake when the render is cancelled', async () => {
    const calls = []
    const kills = []
    const spawn = (command, args) => {
      calls.push({ command, args })
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      let closed = false
      child.kill = signal => {
        kills.push({ command, signal })
        if (closed) return
        closed = true
        setTimeout(() => child.emit('close', 143), 0)
      }
      if (args.includes('lavfi')) return child
      setTimeout(() => {
        if (closed) return
        if (args.includes('-show_format')) {
          child.stdout.emit('data', Buffer.from(JSON.stringify({ format: { duration: '10' }, streams: [{ codec_type: 'video', width: 640, height: 360 }] })))
        }
        closed = true
        child.emit('close', 0)
      }, 5)
      return child
    }
    const tools = async () => ({ ytDlp: null, ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin' })
    const { call, instance, root } = await server({ spawn, tools })
    await seedRenderSource(instance, root)
    const created = await call('/renders', { method: 'POST', body: { downloadId: 'd1', effects: [{ type: 'sweep' }] } })
    const id = created.body.renders[0].id
    await vi.waitFor(() => expect(calls.some(item => item.args.includes('lavfi'))).toBe(true))
    const cancelled = await call('/renders/action', { method: 'POST', body: { id, action: 'cancel' } })
    expect(cancelled.body.renders[0].status).toBe('cancelled')
    await vi.waitFor(() => expect(kills).toHaveLength(1))
    expect(kills[0]).toEqual({ command: '/fake/bin/ffmpeg', signal: 'SIGTERM' })
    await new Promise(resolve => setTimeout(resolve, 30))
    const final = (await call('/renders')).body.renders[0]
    expect(final.status).toBe('cancelled')
    expect(final.error).toBeUndefined()
  })

  it('never overwrites an existing output and appends a suffix', async () => {
    const harness = renderSpawner()
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = await seedRenderSource(instance, root)
    const effects = normalizeEffects([{ type: 'decimate', fps: 12 }])
    const id = 'abcd1234-0000-4000-8000-000000000000'
    const directory = join(defaultDownloadDir(join(root, 'home')), '剪辑')
    await mkdir(directory, { recursive: true })
    const base = join(directory, outputName({ file: source, effects, id }))
    await writeFile(base, 'existing')
    await instance.store.update(state => {
      state.renders.push({ id, downloadId: 'd1', title: 't', effects, status: 'cancelled', progress: 0, source, output: base, createdAt: NOW })
    })
    await call('/renders/action', { method: 'POST', body: { id, action: 'retry' } })
    const list = await settledRenders(call, renders => renders[0].status === 'done')
    expect(list[0].output).toBe(base.replace(/\.mp4$/, '-2.mp4'))
    expect(await readFile(base, 'utf8')).toBe('existing')
    const render = harness.calls.find(item => item.args.includes('-movflags'))
    expect(render.args).toContain('-n')
    expect(render.args.at(-1)).toBe(list[0].output)
  })
})

async function mediaRequest(routes, path, init = {}) {
  const [pathname, query] = path.split('?')
  const route = routes.get(`/api/video-workbench${pathname}`)
  const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, init))
  return { response, bytes: new Uint8Array(await response.arrayBuffer()) }
}

function librarySpawner({ probe = {}, silence = 'silence_start: 1\nsilence_end: 2\n', hang = false } = {}) {
  const calls = []
  const spawn = (command, args) => {
    calls.push({ command, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    let closed = false
    child.kill = () => {
      if (closed) return
      closed = true
      child.emit('close', 143)
    }
    setTimeout(() => {
      if (closed || hang) return
      if (args.includes('-show_format')) {
        child.stdout.emit('data', Buffer.from(JSON.stringify({
          format: { duration: String(probe.duration ?? 4.5) },
          streams: [{ codec_type: 'video', width: probe.width ?? 640, height: probe.height ?? 360, codec_name: probe.codec ?? 'h264', avg_frame_rate: probe.fps ?? '25/1' }]
        })))
      } else if (args.some(arg => String(arg).startsWith('silencedetect='))) {
        child.stderr.emit('data', Buffer.from(silence))
      }
      closed = true
      child.emit('close', 0)
    }, 2)
    return child
  }
  const tools = async () => ({ ytDlp: '/fake/yt-dlp', ffmpeg: '/fake/ffmpeg', ffprobe: '/fake/ffprobe', ffmpegDir: '/fake' })
  return { calls, spawn, tools }
}

describe('video workbench 0.4 media and library', () => {
  it('serves single ranges, invalid or multiple ranges, HEAD, content types and missing media errors', async () => {
    const { call, routes, instance, root } = await server()
    const source = join(root, 'clip.webm')
    await writeFile(source, Buffer.from('0123456789'))
    await instance.store.update(state => {
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', title: '片段', status: 'done', file: source, createdAt: NOW })
      state.downloads.push({ id: 'queued', bvid: 'BV1xx411c7mD', title: '排队', status: 'queued', createdAt: NOW })
    })

    const first = await mediaRequest(routes, '/media?kind=source&id=source-1', { headers: { range: 'bytes=2-5' } })
    expect(first.response.status).toBe(206)
    expect(first.response.headers.get('content-range')).toBe('bytes 2-5/10')
    expect(first.response.headers.get('content-length')).toBe('4')
    expect(first.response.headers.get('content-type')).toBe('video/webm')
    expect(first.response.headers.get('cache-control')).toBe('private, max-age=86400')
    expect(first.response.headers.get('etag')).toMatch(/^"[0-9a-f]+-[0-9a-f]+"$/)
    expect(first.response.headers.get('last-modified')).toBeTruthy()
    expect(Buffer.from(first.bytes).toString()).toBe('2345')

    const suffix = await mediaRequest(routes, '/media?kind=source&id=source-1', { headers: { range: 'bytes=-3' } })
    expect(suffix.response.status).toBe(206)
    expect(Buffer.from(suffix.bytes).toString()).toBe('789')

    const open = await mediaRequest(routes, '/media?kind=source&id=source-1', { headers: { range: 'bytes=6-' } })
    expect(open.response.status).toBe(206)
    expect(Buffer.from(open.bytes).toString()).toBe('6789')

    const invalid = await mediaRequest(routes, '/media?kind=source&id=source-1', { headers: { range: 'bytes=2-5,7-8' } })
    expect(invalid.response.status).toBe(200)
    expect(Buffer.from(invalid.bytes).toString()).toBe('0123456789')

    const out = await mediaRequest(routes, '/media?kind=source&id=source-1', { headers: { range: 'bytes=20-30' } })
    expect(out.response.status).toBe(416)
    expect(out.response.headers.get('content-range')).toBe('bytes */10')
    expect(out.bytes).toHaveLength(0)

    const head = await mediaRequest(routes, '/media?kind=source&id=source-1', { method: 'HEAD', headers: { range: 'bytes=2-5' } })
    expect(head.response.status).toBe(206)
    expect(head.response.headers.get('content-length')).toBe('4')
    expect(head.bytes).toHaveLength(0)

    expect((await call('/media?kind=source&id=missing')).body.error.code).toBe('MEDIA_NOT_FOUND')
    expect((await call('/media?kind=source&id=queued')).status).toBe(404)
    expect((await call('/media?kind=bad&id=source-1')).body.error.code).toBe('MEDIA_INVALID')
    await rm(source)
    expect((await call('/media?kind=source&id=source-1')).body.error.code).toBe('MEDIA_NOT_FOUND')
  })

  it('builds a 720p H.264 proxy with a one-second keyframe interval', () => {
    const args = proxyArgs({ source: '/in.mp4', output: '/out.mp4' })
    expect(args).toContain('scale=-2:720')
    expect(args[args.indexOf('-g') + 1]).toBe('30')
    expect(args[args.indexOf('-c:v') + 1]).toBe('libx264')
    expect(args[args.indexOf('-movflags') + 1]).toBe('+faststart')
    expect(args).toContain('0:a?')
  })

  it('prefers a cached proxy and serves the source without caching while it builds', async () => {
    const { routes, instance, root } = await server()
    const source = join(root, 'clip.mp4')
    await writeFile(source, Buffer.from('source-bytes'))
    await instance.store.update(state => {
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', title: '片段', status: 'done', file: source, createdAt: NOW })
    })
    const pending = await mediaRequest(routes, '/media?kind=proxy&id=source-1')
    expect(pending.response.status).toBe(200)
    expect(new TextDecoder().decode(pending.bytes)).toBe('source-bytes')
    expect(pending.response.headers.get('cache-control')).toBe('no-store')

    const info = await stat(source)
    await mkdir(join(root, 'proxies'), { recursive: true })
    await writeFile(join(root, 'proxies', `${proxyName(source, info)}.mp4`), Buffer.from('proxy-bytes'))
    const cached = await mediaRequest(routes, '/media?kind=proxy&id=source-1', { headers: { range: 'bytes=0-4' } })
    expect(cached.response.status).toBe(206)
    expect(new TextDecoder().decode(cached.bytes)).toBe('proxy')
    expect(cached.response.headers.get('cache-control')).toBe('private, max-age=86400')
    expect(cached.response.headers.get('content-type')).toBe('video/mp4')
  })

  it('assembles library fields, render metadata, sorting, stats and probe cache', async () => {
    const harness = librarySpawner()
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = join(root, 'source.mp4')
    const output = join(root, 'render.mp4')
    await writeFile(source, Buffer.from('source'))
    await writeFile(output, Buffer.from('rendered'))
    await instance.store.update(state => {
      state.videos.BV1xx411c7mD = {
        bvid: 'BV1xx411c7mD', title: '视频标题', author: '作者', mid: 22, fans: 99,
        pic: 'https://example.test/pic.jpg', typename: '科技', duration: 3
      }
      state.downloads.push(
        { id: 'source-1', bvid: 'BV1xx411c7mD', title: '下载标题', status: 'done', file: source, createdAt: NOW },
        { id: 'source-2', bvid: 'BV1xx411c7mD', title: '失败', status: 'failed', error: 'DOWNLOAD_FAILED', createdAt: NOW + 1 }
      )
      state.renders.push({
        id: 'render-1', downloadId: 'source-1', title: '成片标题',
        effects: [{ type: 'decimate', fps: 12 }], status: 'done', output, createdAt: NOW + 2, finishedAt: NOW + 3
      })
    })
    const first = await call('/library')
    expect(first.status).toBe(200)
    expect(first.body.items.map(item => item.id)).toEqual(['render-1', 'source-2', 'source-1'])
    expect(first.body.items[0]).toMatchObject({
      kind: 'render', downloadId: 'source-1', bvid: 'BV1xx411c7mD', title: '视频标题',
      author: '作者', mid: 22, fans: 99, typename: '科技', width: 640, height: 360, codec: 'h264', fps: 25,
      size: 8, exists: true, effects: [{ type: 'decimate', fps: 12 }]
    })
    expect(first.body.stats).toMatchObject({ sources: 1, renders: 1, active: 0, failed: 1, bytes: 14 })
    expect(first.body.items[0].mediaUrl).toContain('/media?kind=render&id=render-1')
    expect(harness.calls.filter(item => item.args.includes('-show_format'))).toHaveLength(2)

    const second = await call('/library')
    expect(second.body.items[0].duration).toBe(4.5)
    expect(harness.calls.filter(item => item.args.includes('-show_format'))).toHaveLength(2)
  })

  it('deletes selected library records, cascades renders, detaches projects and returns the refreshed library', async () => {
    const { call, instance, root } = await server({ tools: async () => ({ ytDlp: null, ffmpeg: null, ffprobe: null }) })
    const libraryRoot = join(root, 'library')
    await mkdir(libraryRoot, { recursive: true })
    const source = join(libraryRoot, 'source.mp4')
    const directRender = join(libraryRoot, 'direct-render.mp4')
    const cascadeRender = join(libraryRoot, 'cascade-render.mp4')
    await Promise.all([writeFile(source, 'source'), writeFile(directRender, 'direct'), writeFile(cascadeRender, 'cascade')])
    await instance.store.update(state => {
      state.settings.downloadDir = libraryRoot
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', title: '源片', status: 'done', file: source, createdAt: NOW })
      state.renders.push(
        { id: 'render-direct', downloadId: 'other-source', title: '直删', status: 'done', output: directRender, effects: [], createdAt: NOW },
        { id: 'render-cascade', downloadId: 'source-1', title: '级联', status: 'done', output: cascadeRender, effects: [], createdAt: NOW }
      )
      state.projects.push({
        id: 'project-1', title: '项目', targets: ['youtube'], topic: '主题',
        downloadIds: ['source-1', 'keep-source'], renderIds: ['render-direct', 'render-cascade'],
        createdAt: NOW, updatedAt: NOW
      })
    })

    const result = await call('/library/delete', {
      method: 'POST',
      body: { items: [
        { kind: 'source', id: 'source-1' },
        { kind: 'render', id: 'render-direct' },
        { kind: 'source', id: 'source-1' }
      ] }
    })
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ removed: 2, cascade: 1, removedFiles: 0, keptFiles: 3, skipped: [] })
    expect(result.body.library.items.map(item => item.id)).toEqual([])
    expect(result.body.library).toEqual(await call('/library').then(response => response.body))
    const state = await instance.store.read()
    expect(state.projects[0]).toMatchObject({ downloadIds: ['keep-source'], renderIds: [] })
    expect(await stat(source)).toBeTruthy()
    expect(await stat(directRender)).toBeTruthy()
    expect(await stat(cascadeRender)).toBeTruthy()
  })

  it('skips active or missing records and safely removes files under the library root', async () => {
    const { call, instance, root } = await server({ tools: async () => ({ ytDlp: null, ffmpeg: null, ffprobe: null }) })
    const libraryRoot = join(root, 'library')
    await mkdir(libraryRoot, { recursive: true })
    const outsideRoot = await directory('vwb-outside-')
    const activeSource = join(libraryRoot, 'active.mp4')
    const activeRender = join(libraryRoot, 'active-render.mp4')
    const insideRender = join(libraryRoot, 'inside-render.mp4')
    const outsideSource = join(outsideRoot, 'outside.mp4')
    await Promise.all([
      writeFile(activeSource, 'active'),
      writeFile(activeRender, 'active-render'),
      writeFile(insideRender, 'inside'),
      writeFile(outsideSource, 'outside')
    ])
    await instance.store.update(state => {
      state.settings.downloadDir = libraryRoot
      state.downloads.push(
        { id: 'active-source', bvid: 'BV1xx411c7mD', status: 'queued', file: activeSource, createdAt: NOW },
        { id: 'outside-source', bvid: 'BV1xx411c7mD', status: 'done', file: outsideSource, createdAt: NOW }
      )
      state.renders.push(
        { id: 'active-render', downloadId: 'active-source', status: 'running', output: activeRender, effects: [], createdAt: NOW },
        { id: 'inside-render', downloadId: 'outside-source', status: 'done', output: insideRender, effects: [], createdAt: NOW }
      )
    })

    const result = await call('/library/delete', {
      method: 'POST',
      body: { files: true, items: [
        { kind: 'source', id: 'active-source' },
        { kind: 'render', id: 'active-render' },
        { kind: 'source', id: 'missing' },
        { kind: 'source', id: 'outside-source' },
        { kind: 'render', id: 'inside-render' }
      ] }
    })
    expect(result.body).toMatchObject({ removed: 1, cascade: 1, removedFiles: 1, keptFiles: 1 })
    expect(result.body.skipped).toEqual(expect.arrayContaining([
      { kind: 'source', id: 'active-source', reason: 'ACTIVE' },
      { kind: 'render', id: 'active-render', reason: 'ACTIVE' },
      { kind: 'source', id: 'missing', reason: 'MISSING' },
      { kind: 'source', id: 'outside-source', reason: 'OUTSIDE_ROOT' }
    ]))
    expect(await stat(activeSource)).toBeTruthy()
    expect(await stat(activeRender)).toBeTruthy()
    expect(await stat(outsideSource)).toBeTruthy()
    expect(await stat(insideRender).catch(() => null)).toBeNull()
    const state = await instance.store.read()
    expect(state.downloads.some(item => item.id === 'active-source')).toBe(true)
    expect(state.renders.some(item => item.id === 'active-render')).toBe(true)
    expect(state.downloads.some(item => item.id === 'outside-source')).toBe(false)
  })

  it('keeps a source whose re-cut is still rendering and keeps files other records still use', async () => {
    const { call, instance, root } = await server({ tools: async () => ({ ytDlp: null, ffmpeg: null, ffprobe: null }) })
    const libraryRoot = join(root, 'library')
    await mkdir(libraryRoot, { recursive: true })
    const busySource = join(libraryRoot, 'busy.mp4')
    const shared = join(libraryRoot, 'shared.mp4')
    await Promise.all([writeFile(busySource, 'busy'), writeFile(shared, 'shared')])
    await instance.store.update(state => {
      state.settings.downloadDir = libraryRoot
      state.downloads.push(
        { id: 'busy-source', bvid: 'BV1xx411c7mD', status: 'done', file: busySource, createdAt: NOW },
        { id: 'shared-a', bvid: 'BV1xx411c7mD', status: 'done', file: shared, createdAt: NOW },
        { id: 'shared-b', bvid: 'BV1xx411c7mD', status: 'done', file: shared, createdAt: NOW }
      )
      state.renders.push(
        { id: 'busy-render', downloadId: 'busy-source', status: 'running', output: join(libraryRoot, 'busy-render.mp4'), effects: [], createdAt: NOW }
      )
    })

    const result = await call('/library/delete', {
      method: 'POST',
      body: { files: true, items: [{ kind: 'source', id: 'busy-source' }, { kind: 'source', id: 'shared-a' }] }
    })
    expect(result.body).toMatchObject({ removed: 1, cascade: 0, removedFiles: 0, keptFiles: 1 })
    expect(result.body.skipped).toEqual([{ kind: 'source', id: 'busy-source', reason: 'ACTIVE' }])
    expect(await stat(busySource)).toBeTruthy()
    expect(await stat(shared)).toBeTruthy()
    const state = await instance.store.read()
    expect(state.downloads.map(item => item.id)).toEqual(expect.arrayContaining(['busy-source', 'shared-b']))
    expect(state.downloads.some(item => item.id === 'shared-a')).toBe(false)
    expect(state.renders.some(item => item.id === 'busy-render')).toBe(true)
  })

  it('validates library deletion selections', async () => {
    const { call } = await server()
    expect((await call('/library/delete', { method: 'POST', body: {} })).body.error.code).toBe('LIBRARY_SELECTION_EMPTY')
    expect((await call('/library/delete', { method: 'POST', body: { items: [] } })).body.error.code).toBe('LIBRARY_SELECTION_EMPTY')
    expect((await call('/library/delete', { method: 'POST', body: { items: {} } })).body.error.code).toBe('LIBRARY_SELECTION_INVALID')
    expect((await call('/library/delete', { method: 'POST', body: { items: [{ kind: 'clip', id: 'x' }] } })).body.error.code).toBe('LIBRARY_SELECTION_INVALID')
  })

  it('returns null probe fields when ffprobe is unavailable and reports missing files', async () => {
    const { call, instance, root } = await server({ tools: async () => ({ ytDlp: null, ffmpeg: null, ffprobe: null }) })
    const source = join(root, 'source.mp4')
    await writeFile(source, 'source')
    await instance.store.update(state => {
      state.videos.BV1xx411c7mD = { bvid: 'BV1xx411c7mD', title: '元数据标题', duration: 7 }
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', title: '条目标题', status: 'done', file: source, createdAt: NOW })
    })
    const result = await call('/library')
    expect(result.body.items[0]).toMatchObject({ duration: 7, width: null, height: null, codec: null, fps: null })
  })

  it('validates analyze parameters, caches and merges concurrent ffmpeg work', async () => {
    const harness = librarySpawner()
    const { call, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = join(root, 'source.mp4')
    await writeFile(source, 'source')
    await instance.store.update(state => {
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', title: '标题', status: 'done', file: source, createdAt: NOW })
    })
    expect((await call('/analyze?downloadId=source-1&threshold=19')).body.error.code).toBe('PARAMS_INVALID')
    expect((await call('/analyze?downloadId=source-1&minSilence=3.1')).body.error.code).toBe('PARAMS_INVALID')
    const [one, two] = await Promise.all([call('/analyze?downloadId=source-1'), call('/analyze?downloadId=source-1')])
    expect(one.body).toEqual({ duration: 4.5, silences: [{ start: 1, end: 2 }] })
    expect(two.body).toEqual(one.body)
    expect(harness.calls.filter(item => item.args.some(arg => String(arg).startsWith('silencedetect=')))).toHaveLength(1)
    expect((await call('/analyze?downloadId=source-1')).body).toEqual(one.body)
    expect(harness.calls.filter(item => item.args.some(arg => String(arg).startsWith('silencedetect=')))).toHaveLength(1)
  })

  it('maps analyze missing media, ffmpeg missing and timed out processes', async () => {
    const missing = await server({ tools: async () => ({ ffmpeg: null, ffprobe: null }) })
    expect((await missing.call('/analyze?downloadId=none')).body.error.code).toBe('MEDIA_NOT_FOUND')
    const noFile = join(missing.root, 'missing.mp4')
    await missing.instance.store.update(state => {
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', status: 'done', file: noFile, createdAt: NOW })
    })
    expect((await missing.call('/analyze?downloadId=source-1')).body.error.code).toBe('MEDIA_NOT_FOUND')

    const source = join(missing.root, 'source.mp4')
    await writeFile(source, 'source')
    await missing.instance.store.update(state => {
      state.downloads.push({ id: 'source-2', bvid: 'BV1xx411c7mD', status: 'done', file: source, createdAt: NOW })
    })
    expect((await missing.call('/analyze?downloadId=source-2')).body.error.code).toBe('FFMPEG_MISSING')

    const harness = librarySpawner({ hang: true })
    const timeout = await server({ spawn: harness.spawn, tools: harness.tools, probeTimeout: 10, analyzeTimeout: 10 })
    const timeoutSource = join(timeout.root, 'source.mp4')
    await writeFile(timeoutSource, 'source')
    await timeout.instance.store.update(state => {
      state.downloads.push({ id: 'source-1', bvid: 'BV1xx411c7mD', status: 'done', file: timeoutSource, createdAt: NOW })
    })
    await expect(timeout.call('/analyze?downloadId=source-1')).resolves.toMatchObject({
      status: 504,
      body: { error: { code: 'ANALYZE_TIMEOUT' } }
    })
  })
})

/** ffprobe answers a duration; ffmpeg writes the strip to the path it was handed. */
function stripSpawner({ duration = 37.221655, hang = false } = {}) {
  const calls = []
  const spawn = (command, args) => {
    calls.push({ command, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    let closed = false
    child.kill = () => {
      if (closed) return
      closed = true
      child.emit('close', 143)
    }
    setTimeout(() => {
      if (closed || hang) return
      if (args.includes('-show_format')) {
        child.stdout.emit('data', Buffer.from(JSON.stringify({ format: { duration: String(duration) } })))
      } else if (args.at(-1)?.endsWith('.tmp.jpg')) {
        writeFileSync(args.at(-1), Buffer.from('strip-bytes'))
      }
      closed = true
      child.emit('close', 0)
    }, 2)
    return child
  }
  const tools = async () => ({ ytDlp: null, ffmpeg: '/fake/ffmpeg', ffprobe: '/fake/ffprobe', ffmpegDir: '/fake' })
  const builds = () => calls.filter(item => item.args.at(-1)?.endsWith('.tmp.jpg'))
  return { calls, builds, spawn, tools }
}

describe('video workbench 0.6.4 filmstrip and cache sweep', () => {
  it('layers one tile per half second, capped, and keeps the final frame', () => {
    expect(filmShape(0)).toBeNull()
    expect(filmShape(-4)).toBeNull()
    expect(filmShape(NaN)).toBeNull()
    expect(filmShape('abc')).toBeNull()
    expect(filmShape(0.2)).toEqual({ tiles: 1, step: 0.2 })
    expect(filmShape(5)).toEqual({ tiles: 10, step: 0.5 })
    const long = filmShape(37.221655)
    expect(long.tiles).toBe(60)
    expect(long.step).toBeCloseTo(37.221655 / 60, 6)
    expect(filmShape(37.221655, { maxTiles: 20 }).tiles).toBe(20)

    const args = filmArgs({ source: '/in.mp4', output: '/out.jpg', shape: filmShape(30) })
    const filter = args[args.indexOf('-vf') + 1]
    expect(filter).toContain('scale=80:45:force_original_aspect_ratio=increase')
    expect(filter).toContain('crop=80:45')
    expect(filter).toContain('tile=60x1')
    // 2 fps for a 0.5s step, sampled 1% denser so the last tile is not black.
    expect(filter).toContain('fps=2.0200')
    expect(args[args.indexOf('-frames:v') + 1]).toBe('1')
    expect(args[args.indexOf('-f') + 1]).toBe('mjpeg')
  })

  it('keys the strip name to the source version and geometry', () => {
    const info = { size: 10, mtimeMs: 1000 }
    const shape = filmShape(10)
    const base = filmName('/a.mp4', info, shape)
    expect(base).toMatch(/^[0-9a-f]{16}\.jpg$/)
    expect(filmName('/a.mp4', { ...info }, { ...shape })).toBe(base)
    expect(filmName('/a.mp4', { ...info, size: 11 }, shape)).not.toBe(base)
    expect(filmName('/a.mp4', { ...info, mtimeMs: 1001 }, shape)).not.toBe(base)
    expect(filmName('/b.mp4', info, shape)).not.toBe(base)
    expect(filmName('/a.mp4', info, { tiles: 20, step: 0.6 })).not.toBe(base)
  })

  it('prunes scratch files, aged caches and anything past the byte budget', () => {
    const now = 1_000_000_000
    const entries = [
      { name: 'new.mp4', size: 10, mtimeMs: now - 1000 },
      { name: 'old.mp4', size: 10, mtimeMs: now - PROXY_MAX_AGE_MS - 1 },
      { name: 'leftover.tmp-42.mp4', size: 10, mtimeMs: now },
      { name: 'scratch.tmp.mp4', size: 10, mtimeMs: now },
      { name: 'held.mp4', size: 10, mtimeMs: now - 5000 }
    ]
    expect(isScratch('leftover.tmp.mp4')).toBe(true)
    expect(isScratch('leftover.tmp-42.mp4')).toBe(true)
    expect(isScratch('leftover.tmp.jpg')).toBe(true)
    expect(isScratch('film.jpg')).toBe(false)
    expect(new Set(prunePlan(entries, { now, keep: ['held.mp4'] })))
      .toEqual(new Set(['leftover.tmp-42.mp4', 'scratch.tmp.mp4', 'old.mp4']))

    const budget = [
      { name: 'a.mp4', size: 10, mtimeMs: now - 100 },
      { name: 'b.mp4', size: 10, mtimeMs: now - 200 },
      { name: 'c.mp4', size: 10, mtimeMs: now - 300 }
    ]
    expect(prunePlan(budget, { now, maxBytes: 15 })).toEqual(['b.mp4', 'c.mp4'])
    expect(prunePlan(budget, { now, maxBytes: 15, keep: ['b.mp4'] })).toEqual(['c.mp4'])
    expect(prunePlan(budget, { now })).toEqual([])
  })

  it('prepends the tool directory to the Windows Path key without adding a second one', () => {
    const windows = toolEnv('/tools', { Path: 'C:\\Windows', PATH: 'C:\\stale', HOME: 'x' })
    expect(windows.Path).toBe(['/tools', 'C:\\Windows'].join(delimiter))
    expect(windows.PATH).toBe('C:\\stale')
    expect(toolEnv('/tools', { PATH: '/usr/bin' }).PATH).toBe(['/tools', '/usr/bin'].join(delimiter))
    expect(toolEnv('/tools', {}).PATH).toBe('/tools')
  })

  it('builds one filmstrip and serves it from cache afterwards', async () => {
    const harness = stripSpawner()
    const { routes, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = join(root, 'clip.mp4')
    await writeFile(source, Buffer.from('source-bytes'))
    await instance.store.update(state => {
      state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', title: '片段', status: 'done', file: source, createdAt: NOW })
    })

    const first = await mediaRequest(routes, '/media?kind=filmstrip&id=d1')
    expect(first.response.status).toBe(200)
    expect(first.response.headers.get('content-type')).toBe('image/jpeg')
    expect(first.response.headers.get('cache-control')).toBe('private, max-age=86400')
    expect(first.response.headers.get('accept-ranges')).toBe('bytes')
    expect(Buffer.from(first.bytes).toString()).toBe('strip-bytes')
    expect(harness.builds()).toHaveLength(1)
    expect(harness.builds()[0].args[harness.builds()[0].args.indexOf('-vf') + 1]).toContain('tile=60x1')
    expect(await readdir(join(root, 'filmstrips'))).toHaveLength(1)

    const second = await mediaRequest(routes, '/media?kind=filmstrip&id=d1')
    expect(second.response.status).toBe(200)
    expect(Buffer.from(second.bytes)).toEqual(Buffer.from(first.bytes))
    expect(harness.builds()).toHaveLength(1)
    expect(harness.calls.filter(item => item.args.includes('-show_format'))).toHaveLength(1)

    // A still image is served whole even when the player asks for a range.
    const ranged = await mediaRequest(routes, '/media?kind=filmstrip&id=d1', { headers: { range: 'bytes=0-4' } })
    expect(ranged.response.status).toBe(200)
    expect(Buffer.from(ranged.bytes).toString()).toBe('strip-bytes')
  })

  it('degrades to FILMSTRIP_PENDING when ffprobe or ffmpeg is unavailable', async () => {
    const make = async tools => {
      const result = await server({ tools })
      const source = join(result.root, 'clip.mp4')
      await writeFile(source, Buffer.from('source'))
      await result.instance.store.update(state => {
        state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', status: 'done', file: source, createdAt: NOW })
      })
      const media = await mediaRequest(result.routes, '/media?kind=filmstrip&id=d1')
      return { status: media.response.status, body: JSON.parse(new TextDecoder().decode(media.bytes)) }
    }
    expect(await make(async () => ({ ffmpeg: '/fake/ffmpeg', ffprobe: null })))
      .toMatchObject({ status: 404, body: { error: { code: 'FILMSTRIP_PENDING' } } })
    expect(await make(async () => ({ ffmpeg: null, ffprobe: '/fake/ffprobe' })))
      .toMatchObject({ status: 404, body: { error: { code: 'FILMSTRIP_PENDING' } } })
  })

  it('reclaims scratch and aged caches after a build and keeps the fresh strip', async () => {
    const harness = stripSpawner()
    const { routes, instance, root } = await server({ spawn: harness.spawn, tools: harness.tools })
    const source = join(root, 'clip.mp4')
    await writeFile(source, Buffer.from('source'))
    await instance.store.update(state => {
      state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', status: 'done', file: source, createdAt: NOW })
    })
    const proxies = join(root, 'proxies')
    await mkdir(proxies, { recursive: true })
    await writeFile(join(proxies, 'interrupted.tmp-42.mp4'), 'partial')
    await writeFile(join(proxies, 'stale.mp4'), 'old')
    const aged = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    await utimes(join(proxies, 'stale.mp4'), aged, aged)
    await writeFile(join(proxies, 'fresh.mp4'), 'new')
    await mkdir(join(root, 'filmstrips'), { recursive: true })
    await writeFile(join(root, 'filmstrips', 'orphan.tmp.jpg'), 'partial')

    const built = await mediaRequest(routes, '/media?kind=filmstrip&id=d1')
    expect(built.response.status).toBe(200)
    await vi.waitFor(async () => {
      expect((await readdir(proxies)).sort()).toEqual(['fresh.mp4'])
      const strips = await readdir(join(root, 'filmstrips'))
      expect(strips.filter(name => name.endsWith('.tmp.jpg'))).toEqual([])
      expect(strips).toHaveLength(1)
    })
  })
})

function summaryVideo(overrides = {}) {
  return {
    bvid: 'BV1MYkCzZE7E', aid: 117, mid: 524, title: '差点以为是块读书的料', description: '', tags: ['搞笑'], typename: '影视剪辑',
    duration: 38, pubdate: NOW - 1000, play: 300000, like: 4900, favorite: 440, comment: 1000, fans: 26739, ...overrides
  }
}

function memoryStore(state) {
  return { state, read: async () => structuredClone(state), update: async mutate => { mutate(state); return state } }
}

/** Host model stand-in: records every request and answers segment and final prompts differently. */
function fakeModel({ inputModalities, failImages = false, efforts = [{ id: 'high' }, { id: 'xhigh' }] } = {}) {
  const requests = []
  const llm = {
    prepareCall: async (_options, _signal, adjust) => {
      const controls = adjust({ maxTokens: 1024 }, { reasoning: { efforts }, defaultMaxTokens: 8192 })
      return {
        config: { provider: 'p', model: 'm', ...controls }, inputModalities,
        stream: async function* (request) {
          requests.push(request)
          const images = request.messages[0].content.some(part => part.type === 'image')
          if (images && failImages) throw new Error('rejected')
          const payload = JSON.parse(request.messages[0].content[0].text)
          const text = request.system === SEGMENT_SYSTEM
            ? JSON.stringify({ summary: `段 ${payload.segment.from}`, points: [`${payload.segment.from} 段内要点`] })
            : JSON.stringify({ summary: '高中各科成绩落差的反差搞笑短片', points: ['00:00 初中物理 90 分', '00:16 政治选择错 10 道'], angle: '观众共鸣学生时代成绩落差', ...(images ? { visual: '教室场景配大字报分数' } : {}) })
          yield { type: 'text-delta', index: 0, text }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      }
    }
  }
  return { requests, ctx: { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) }, logger: { warn() {} } } }
}

function fakeSummaryBili({ subtitle = { text: null, reason: 'LOGIN_REQUIRED' }, comments = [{ text: '研究生垫底', like: 110, replies: [{ text: '能垫到研究生也不简单', like: 182 }] }], official = null, replyError = null } = {}) {
  const calls = []
  return {
    calls,
    view: async () => { calls.push('view'); return { aid: 117, cid: 44, mid: 524, duration: 38 } },
    transcript: async (_video, _signal, part) => { calls.push(['transcript', Boolean(part)]); return subtitle },
    officialSummary: async () => { calls.push('official'); return official },
    hotReplies: async () => { calls.push('replies'); if (replyError) throw replyError; return comments }
  }
}

const ASR_LINES = [{ from: 0, to: 2.68, content: '我初中物理就已经考了90分了' }, { from: 16.3, to: 20.2, content: '初中政治91分' }]

async function downloadedState(video = summaryVideo()) {
  const file = join(await directory('vwb-media-'), `${video.bvid}.mp4`)
  await writeFile(file, 'video')
  return { file, state: { videos: { [video.bvid]: video }, downloads: [{ id: 'd1', bvid: video.bvid, status: 'done', file }] } }
}

function fakeChild() {
  const child = new EventEmitter()
  child.stderr = new EventEmitter()
  child.stdout = new EventEmitter()
  child.killed = false
  child.kill = () => { child.killed = true; setTimeout(() => child.emit('close', null), 1) }
  return child
}

describe('content summaries 0.5.0', () => {
  it('prefers medium reasoning, then high, then low, and leaves effortless models alone', () => {
    const of = ids => summaryReasoningEffort({ reasoning: { efforts: ids.map(id => ({ id })) } })
    expect(of(['low', 'medium', 'high'])).toBe('medium')
    expect(of(['high', 'xhigh'])).toBe('high')
    expect(of(['low', 'max'])).toBe('low')
    expect(of(['xhigh', 'max'])).toBe('xhigh')
    expect(of(['off'])).toBeNull()
    expect(summaryReasoningEffort({})).toBeNull()
  })

  it('formats mm:ss timecodes and merges cues into timed blocks', () => {
    expect(timecode(5)).toBe('00:05')
    expect(timecode(75.9)).toBe('01:15')
    expect(timecode(3725)).toBe('1:02:05')
    expect(timedText([{ from: 0, content: '甲' }, { from: 4, content: '乙' }, { from: 12, content: '丙' }])).toBe('[00:00] 甲 乙\n[00:12] 丙')
  })

  it('chunks long transcripts by time and size without dropping the tail', () => {
    const lines = Array.from({ length: 200 }, (_, index) => ({ from: index * 6, to: index * 6 + 5, content: `第${index}句`.padEnd(40, '字') }))
    const chunks = chunkLines(lines)
    expect(chunks.every(chunk => chunk.chars <= CHUNK.maxChars + 40)).toBe(true)
    expect(chunks.every(chunk => chunk.to - chunk.from <= CHUNK.maxSeconds + 6)).toBe(true)
    expect(chunks.flatMap(chunk => chunk.lines)).toHaveLength(200)
    expect(chunks.at(-1).to).toBe(lines.at(-1).to)
    const many = chunkLines(Array.from({ length: 2000 }, (_, index) => ({ from: index * 6, to: index * 6 + 5, content: '字'.repeat(40) })))
    expect(many.length).toBeLessThanOrEqual(MAX_CHUNKS)
    expect(many.flatMap(chunk => chunk.lines)).toHaveLength(2000)
  })

  it('accepts timestamped points, object points and an optional visual note', () => {
    expect(parseSummary(JSON.stringify({ summary: 's', points: ['00:12 开场', { t: '00:30', text: '反转' }], angle: '', visual: '大字报' })))
      .toEqual({ summary: 's', points: ['00:12 开场', '00:30 反转'], angle: '', visual: '大字报' })
    expect(() => parseSummary(JSON.stringify({ summary: 's', points: Array(6).fill('x') }))).toThrow(/incomplete/i)
    expect(parseSegment('{"summary":"段","points":["00:05 要点"]}')).toEqual({ summary: '段', points: ['00:05 要点'] })
  })

  it('keeps viewer reactions apart from the video content in the prompt', () => {
    const comments = [{ text: '其实这是演的', like: 9, replies: [{ text: '对', like: 2 }] }]
    const evidence = summaryEvidence(summaryVideo(), { comments, lines: ASR_LINES, source: 'asr', official: { summary: '官方', outline: [] } })
    expect(evidence.content.transcript).toEqual({ source: 'asr', text: '[00:00] 我初中物理就已经考了90分了\n[00:16] 初中政治91分' })
    expect(evidence.content.official.summary).toBe('官方')
    expect(evidence.audience.hotComments).toEqual(comments)
    expect(JSON.stringify(evidence.content)).not.toContain('其实这是演的')
    expect(SYSTEM).toMatch(/audience 是观众热评[^]*不能当作视频内容的依据/)
    expect(SYSTEM).toMatch(/冲突时以 transcript 为准/)
    expect(SYSTEM).toMatch(/不要把热评写进 summary/)
    expect(SYSTEM).toMatch(/angle 主要结合 audience/)
  })

  it('reads top comments with their most liked replies, bounded and sorted', () => {
    const long = '长'.repeat(400)
    const data = { replies: [
      { like: 5, content: { message: '一般评论' } },
      { like: 110, content: { message: `${long}` }, replies: [
        { like: 0, content: { message: '回复 @冷静_克制 :有没有可能是重点班' } }, { like: 182, content: { message: '能垫到研究生也不简单' } }, { like: 3, content: { message: '第三条' } }] },
      { like: 7, content: { message: '' } },
      ...Array.from({ length: 12 }, (_, index) => ({ like: index, content: { message: `评论${index}` }, replies: [] }))
    ] }
    const comments = hotComments(data)
    expect(comments).toHaveLength(10)
    expect(comments[0].text).toHaveLength(COMMENT_CHARS)
    expect(comments[0].replies).toEqual([{ text: '能垫到研究生也不简单', like: 182 }, { text: '第三条', like: 3 }])
    expect(comments.every(comment => comment.text)).toBe(true)
    expect(comments.find(comment => comment.text === '评论11').replies).toBeUndefined()
    expect(hotComments({ replies: [] })).toEqual([])
    expect(hotComments(null)).toEqual([])
    expect(hotComments({ replies: [{ like: 1, content: { message: 'x' }, replies: [{ content: { message: '回复 @a :好' } }] }] })[0].replies).toEqual([{ text: '好', like: 0 }])
  })

  it('parses the official AI summary defensively', () => {
    const result = { result_type: 2, summary: '<em>摘要</em>', outline: [{ title: '开场', timestamp: 5, part_outline: [{ timestamp: 6, content: '自我介绍' }, { content: '' }] }] }
    expect(parseConclusion({ code: 0, model_result: result })).toEqual({ summary: '摘要', outline: [{ title: '开场', t: 5, parts: [{ t: 6, text: '自我介绍' }] }] })
    expect(parseConclusion({ code: 0, model_result: JSON.stringify(result) })?.summary).toBe('摘要')
    expect(parseConclusion({ code: 1, model_result: null })).toBeNull()
    expect(parseConclusion({ code: -1 })).toBeNull()
    expect(parseConclusion({ code: 0, model_result: '{broken' })).toBeNull()
    expect(parseConclusion({ code: 0, model_result: { summary: '', outline: [] } })).toBeNull()
  })

  it('transcribes a downloaded file when subtitles are missing', async () => {
    const { file, state } = await downloadedState()
    const store = memoryStore(state)
    const model = fakeModel()
    const stages = []
    let summaries
    const transcribe = vi.fn(async input => { stages.push(summaries.status()); expect(input.file).toBe(file); return { lines: ASR_LINES, model: 'ggml-large-v3-turbo-q5_0.bin' } })
    summaries = createSummaries({ ctx: model.ctx, store, bili: fakeSummaryBili(), clock: () => NOW, transcribe, frames: () => async () => ({ frames: [], scenes: 0 }) })
    summaries.request(['BV1MYkCzZE7E'])
    await summaries.idle()
    expect(transcribe).toHaveBeenCalledTimes(1)
    expect(stages[0]).toEqual({ BV1MYkCzZE7E: { status: 'running', stage: 'asr' } })
    const sent = JSON.parse(model.requests[0].messages[0].content[0].text)
    expect(sent.content.transcript.source).toBe('asr')
    expect(sent.content.transcript.text).toContain('[00:16] 初中政治91分')
    expect(sent.audience.hotComments[0].replies[0].text).toBe('能垫到研究生也不简单')
    expect(model.requests[0].reasoningEffort).toBe('high')
    const summary = store.state.videos.BV1MYkCzZE7E.summary
    expect(summary).toMatchObject({ basis: 'asr+comments', missing: 'LOGIN_REQUIRED', asr: { status: 'done', model: 'ggml-large-v3-turbo-q5_0.bin' }, comments: 1 })
    expect(summary.points[0]).toMatch(/^\d{2}:\d{2} /)
    expect(summaries.status()).toEqual({})
  })

  it('never runs ASR when subtitles exist', async () => {
    const { state } = await downloadedState()
    const store = memoryStore(state)
    const transcribe = vi.fn()
    const subtitle = { text: '台词', lines: [{ from: 1, to: 2, content: '字幕台词' }], lan: 'zh-CN', ai: false }
    const bili = fakeSummaryBili({ subtitle })
    const summaries = createSummaries({ ctx: fakeModel().ctx, store, bili, clock: () => NOW, transcribe, frames: () => async () => ({ frames: [], scenes: 0 }) })
    summaries.request(['BV1MYkCzZE7E'])
    await summaries.idle()
    expect(transcribe).not.toHaveBeenCalled()
    expect(bili.calls).toContainEqual(['transcript', true])
    expect(store.state.videos.BV1MYkCzZE7E.summary).toMatchObject({ basis: 'subtitle+comments', subtitle: { lan: 'zh-CN', ai: false } })
    expect(store.state.videos.BV1MYkCzZE7E.summary.asr).toBeUndefined()
  })

  it('never downloads: without a local file it falls back to metadata and says why', async () => {
    const transcribe = vi.fn()
    for (const downloads of [[], [{ id: 'd1', bvid: 'BV1MYkCzZE7E', status: 'done', file: join(tmpdir(), 'vwb-missing-file.mp4') }]]) {
      const store = memoryStore({ videos: { BV1MYkCzZE7E: summaryVideo() }, downloads })
      const summaries = createSummaries({ ctx: fakeModel().ctx, store, bili: fakeSummaryBili(), clock: () => NOW, transcribe })
      summaries.request(['BV1MYkCzZE7E'])
      await summaries.idle()
      expect(store.state.videos.BV1MYkCzZE7E.summary).toMatchObject({ basis: 'metadata+comments', missing: 'LOGIN_REQUIRED', asr: { status: 'skipped', reason: 'NO_LOCAL_FILE' } })
      expect(store.state.downloads).toEqual(downloads)
    }
    expect(transcribe).not.toHaveBeenCalled()
  })

  it('degrades to metadata when transcription times out or is unavailable', async () => {
    for (const [transcribe, reason] of [
      [({ signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))), 'ASR_TIMEOUT'],
      [async () => { throw Object.assign(new Error('x'), { code: 'ASR_UNAVAILABLE' }) }, 'ASR_UNAVAILABLE'],
      [async () => { throw Object.assign(new Error('x'), { code: 'ASR_EMPTY' }) }, 'ASR_EMPTY']
    ]) {
      const { state } = await downloadedState()
      const store = memoryStore(state)
      const model = fakeModel()
      const summaries = createSummaries({ ctx: model.ctx, store, bili: fakeSummaryBili(), clock: () => NOW, transcribe, asrDeadline: () => 20, frames: () => async () => ({ frames: [], scenes: 0 }) })
      summaries.request(['BV1MYkCzZE7E'])
      await summaries.idle()
      expect(store.state.videos.BV1MYkCzZE7E.summary).toMatchObject({ basis: 'metadata+comments', asr: { status: 'failed', reason } })
      expect(JSON.parse(model.requests.at(-1).messages[0].content[0].text).content.transcript).toBeUndefined()
    }
  })

  it('map-reduces long transcripts and keeps the last segment', async () => {
    const lines = Array.from({ length: 160 }, (_, index) => ({ from: index * 7.5, to: index * 7.5 + 7, content: `第${index}句台词`.padEnd(45, '嗯') }))
    expect(lines.reduce((total, line) => total + line.content.length, 0)).toBeGreaterThan(DIRECT_LIMIT)
    const { state } = await downloadedState(summaryVideo({ duration: 1200 }))
    const store = memoryStore(state)
    const model = fakeModel()
    const summaries = createSummaries({ ctx: model.ctx, store, bili: fakeSummaryBili(), clock: () => NOW, transcribe: async () => ({ lines, model: 'm.bin' }), frames: () => async () => ({ frames: [], scenes: 0 }) })
    summaries.request(['BV1MYkCzZE7E'])
    await summaries.idle()
    const chunks = chunkLines(lines)
    const segmentRequests = model.requests.filter(request => request.system === SEGMENT_SYSTEM)
    expect(segmentRequests).toHaveLength(chunks.length)
    const final = JSON.parse(model.requests.find(request => request.system === SYSTEM).messages[0].content[0].text)
    expect(final.content.transcript).toEqual({ source: 'asr', segmented: true })
    expect(final.content.segments).toHaveLength(chunks.length)
    expect(final.content.segments.at(-1)).toMatchObject({ to: timecode(lines.at(-1).to) })
    expect(final.content.segments[0]).toMatchObject({ from: '00:00', summary: '段 00:00', points: ['00:00 段内要点'] })
    expect(store.state.videos.BV1MYkCzZE7E.summary.segments).toBe(chunks.length)
  })

  it('summarizes without comments when the reply API fails', async () => {
    const store = memoryStore({ videos: { BV1MYkCzZE7E: summaryVideo() }, downloads: [] })
    const model = fakeModel()
    const summaries = createSummaries({ ctx: model.ctx, store, bili: fakeSummaryBili({ replyError: new Error('-101') }), clock: () => NOW })
    summaries.request(['BV1MYkCzZE7E'])
    await summaries.idle()
    expect(store.state.videos.BV1MYkCzZE7E.summary).toMatchObject({ basis: 'metadata', comments: 0 })
    expect(JSON.parse(model.requests[0].messages[0].content[0].text).audience).toEqual({ hotComments: [] })
  })

  it('cancels a running summary and kills nothing else', async () => {
    const { state } = await downloadedState()
    const store = memoryStore(state)
    let started
    const running = new Promise(resolve => { started = resolve })
    const transcribe = ({ signal }) => { started(); return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))) }
    const summaries = createSummaries({ ctx: fakeModel().ctx, store, bili: fakeSummaryBili(), clock: () => NOW, transcribe })
    summaries.request(['BV1MYkCzZE7E'])
    await running
    summaries.cancel(['BV1MYkCzZE7E'])
    await summaries.idle()
    expect(summaries.status()).toEqual({})
    expect(store.state.videos.BV1MYkCzZE7E.summary).toBeUndefined()
  })

  it('sends keyframes only to image routes and retries as text when images are rejected', async () => {
    const evidence = summaryEvidence(summaryVideo(), { lines: ASR_LINES, source: 'asr' })
    const frame = { t: 8.4, data: new Uint8Array([1, 2, 3]), mediaType: 'image/jpeg' }
    const saved = []
    const attachments = { saveImages: async inputs => { saved.push(...inputs); return inputs.map((_, index) => ({ attachmentId: `a${index}`, mediaType: 'image/jpeg', bytes: 3, width: 1, height: 1 })) } }
    const frames = vi.fn(async () => ({ frames: [frame], scenes: 2 }))
    const image = fakeModel({ inputModalities: ['text', 'image'] })
    const result = await generateSummary({ ...image.ctx, attachments }, evidence, new AbortController().signal, { frames })
    expect(image.requests[0].messages[0].content.map(part => part.type)).toEqual(['text', 'text', 'image'])
    expect(image.requests[0].messages[0].content[1].text).toBe('关键帧 00:08')
    expect(saved[0]).toMatchObject({ mediaType: 'image/jpeg', name: 'frame-1.jpg' })
    expect(result).toMatchObject({ visual: '教室场景配大字报分数', frames: { status: 'done', count: 1, scenes: 2, at: ['00:08'] } })
    const text = fakeModel({ inputModalities: ['text'] })
    const plain = await generateSummary({ ...text.ctx, attachments }, evidence, new AbortController().signal, { frames: vi.fn() })
    expect(plain.frames).toEqual({ status: 'skipped', reason: 'MODEL_TEXT_ONLY' })
    const rejecting = fakeModel({ inputModalities: ['text', 'image'], failImages: true })
    const retried = await generateSummary({ ...rejecting.ctx, attachments }, evidence, new AbortController().signal, { frames })
    expect(rejecting.requests).toHaveLength(2)
    expect(rejecting.requests[1].messages[0].content.map(part => part.type)).toEqual(['text'])
    expect(retried).toMatchObject({ frames: { status: 'failed', reason: 'FRAMES_REJECTED' } })
    expect(retried.visual).toBeUndefined()
  })

  it('turns a stage deadline into its own error code while a parent abort wins', async () => {
    await expect(withTimeout(new AbortController().signal, 5, 'ASR_TIMEOUT', signal => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))))))
      .rejects.toMatchObject({ code: 'ASR_TIMEOUT' })
    const parent = new AbortController()
    const pending = withTimeout(parent.signal, 1000, 'ASR_TIMEOUT', signal => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason))))
    parent.abort(Object.assign(new Error('cancelled'), { code: 'SUMMARY_CANCELLED' }))
    await expect(pending).rejects.toMatchObject({ code: 'SUMMARY_CANCELLED' })
  })

  it('extracts audio and reads whisper.cpp JSON through local tools, cleaning up after itself', async () => {
    const scratch = await directory('vwb-scratch-')
    const spawned = []
    const spawn = (command, args) => {
      spawned.push({ command, args })
      const child = fakeChild()
      setTimeout(() => {
        if (command.endsWith('whisper-cli')) {
          writeFileSync(`${args[args.indexOf('-of') + 1]}.json`, JSON.stringify({ transcription: [
            { offsets: { from: 0, to: 2680 }, text: ' 我初中物理就已经考了90分了' },
            { offsets: { from: 2680, to: 5000 }, text: '字幕由Amara.org社区提供' },
            { offsets: { from: 16300, to: 20200 }, text: '初中政治91分' }
          ] }))
        }
        child.emit('close', 0)
      }, 2)
      return child
    }
    const result = await transcribeFile({ file: '/media/a.mp4', ffmpeg: '/bin/ffmpeg', cli: '/bin/whisper-cli', model: '/models/ggml-large-v3-turbo-q5_0.bin', spawnImpl: spawn, signal: new AbortController().signal, scratch })
    expect(result).toEqual({ lines: [{ from: 0, to: 2.68, content: '我初中物理就已经考了90分了' }, { from: 16.3, to: 20.2, content: '初中政治91分' }], model: 'ggml-large-v3-turbo-q5_0.bin' })
    expect(spawned[0].args).toEqual(expect.arrayContaining(['-i', '/media/a.mp4', '-ar', '16000', '-ac', '1']))
    expect(spawned[1].args).toEqual(expect.arrayContaining(['-l', 'zh', '-oj', '-np']))
    expect(await readdir(scratch)).toEqual([])
    const controller = new AbortController()
    const children = []
    const hanging = transcribeFile({ file: '/media/a.mp4', ffmpeg: '/bin/ffmpeg', cli: '/bin/whisper-cli', model: '/m.bin', spawnImpl: () => { const child = fakeChild(); children.push(child); return child }, signal: controller.signal, scratch })
    await vi.waitFor(() => expect(children).toHaveLength(1))
    controller.abort(Object.assign(new Error('stop'), { code: 'ASR_TIMEOUT' }))
    await expect(hanging).rejects.toMatchObject({ code: 'ASR_TIMEOUT' })
    expect(children[0].killed).toBe(true)
    expect(await readdir(scratch)).toEqual([])
    await expect(transcribeFile({ file: '/a.mp4', ffmpeg: '/bin/ffmpeg', cli: null, model: null, signal: controller.signal })).rejects.toMatchObject({ code: 'ASR_UNAVAILABLE' })
  })

  it('drops whisper hallucinations and repeats, and builds bounded tool arguments', () => {
    expect(hallucination('请不吝点赞 订阅 转发 打赏支持明镜与点点栏目')).toBe(true)
    expect(hallucination('谢谢观看')).toBe(true)
    expect(hallucination('谢谢你帮我')).toBe(false)
    expect(whisperLines({ transcription: [{ offsets: { from: 0, to: 1000 }, text: '好' }, { offsets: { from: 1000, to: 2000 }, text: '好' }, { offsets: { from: 3000, to: 2000 }, text: '坏' }] }))
      .toEqual([{ from: 0, to: 2, content: '好' }])
    expect(audioArgs('/a.mp4', '/t/a.wav')).toEqual(['-nostdin', '-v', 'error', '-y', '-i', '/a.mp4', '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', '/t/a.wav'])
    expect(whisperArgs({ model: '/m.bin', wav: '/t/a.wav', output: '/t/o' })).toEqual(expect.arrayContaining(['-m', '/m.bin', '-f', '/t/a.wav', '-of', '/t/o']))
    expect(asrTimeout(38)).toBe(79_000)
    expect(asrTimeout(10 * 3600)).toBe(15 * 60_000)
    expect(modelCandidates({ configured: '/mine.bin', env: { DSH_WHISPER_MODEL: '/env.bin' }, home: '/h' }).slice(0, 3)).toEqual(['/mine.bin', '/env.bin', '/h/.cache/whisper/ggml-large-v3-turbo-q5_0.bin'])
  })

  it('detects scene cuts and spreads keyframes across the video', () => {
    const cuts = sceneCuts('frame:0    pts:118400  pts_time:7.4\nlavfi.scene_score=0.366490\nframe:1    pts:145067  pts_time:9.066688\nlavfi.scene_score=0.529490\nframe:2 pts:1 pts_time:24.1\nlavfi.scene_score=0.535744\n')
    expect(cuts).toEqual([{ t: 7.4, score: 0.36649 }, { t: 9.066688, score: 0.52949 }, { t: 24.1, score: 0.535744 }])
    expect(frameTimes(cuts, 38, 4)).toEqual([9.45, 14.25, 24.5, 33.25])
    expect(frameTimes([], 3, 4)).toEqual([1.5])
    expect(frameTimes([], 0, 4)).toEqual([])
    expect(frameArgs('/a.mp4', 9.466, '/t/f.jpg')).toEqual(['-nostdin', '-v', 'error', '-y', '-ss', '9.47', '-i', '/a.mp4', '-frames:v', '1', '-vf', 'scale=512:-2', '-q:v', '5', '/t/f.jpg'])
  })
})

describe('watch metrics 0.6.0', () => {
  const tracked = () => ({ play: 1000, like: 50, favorite: 30, comment: 10, danmaku: 5, coin: 3, share: 2, fans: 100, duration: 120, pubdate: NOW - 3600_000, copyright: 1, official: 'person' })

  it('leaves a counter the search payload lacks null instead of zero', () => {
    expect(normalizeSearchItem(item())).toMatchObject({ coin: null, share: null, copyright: null, rank: null, official: null })
    expect(normalizeSearchItem(item({ coin: 0, share: 0 }))).toMatchObject({ coin: 0, share: 0 })
    expect(normalizeSearchItem(item({ coin: '12', share: -1 }))).toMatchObject({ coin: 12, share: null })
  })

  it('parses uploader cards, batch counts and the ranking list', () => {
    expect(parseCard({ card: { fans: 120, Official: { type: 1, title: '机构' } } })).toMatchObject({ follower: 120, official: 'org', verified: true })
    expect(parseCard({ card: { fans: 5, Official: { type: 0 } } })).toMatchObject({ official: 'person', verified: true, title: null })
    expect(parseCard({ card: { fans: 9, Official: { type: -1 } } })).toMatchObject({ official: 'none', verified: false })
    expect(parseCard({ card: {} })).toBeNull()
    expect(parseCard({ follower: 7, card: { mid: '1' } })).toMatchObject({ follower: 7 })
    const infos = parseResourceInfos([
      { bvid: 'BV1xx411c7mD', cnt_info: { coin: 20, share: 56, collect: 452, thumb_up: 5074, play: 314255, reply: 1160, danmaku: 153 }, copyright: 3, duration: 38 },
      { bvid: 'not-a-bvid', cnt_info: {} },
      { bvid: 'BV1yy411c7mE', cnt_info: { coin: null } }
    ])
    expect(Object.keys(infos)).toEqual(['BV1xx411c7mD', 'BV1yy411c7mE'])
    expect(infos.BV1xx411c7mD).toEqual({ play: 314255, like: 5074, coin: 20, favorite: 452, comment: 1160, danmaku: 153, share: 56, copyright: 3, duration: 38, pubdate: null })
    expect(infos.BV1yy411c7mE.coin).toBeNull()
    expect(parseRanking({ list: [{ bvid: 'BV1xx411c7mD', stat: { now_rank: 0, his_rank: 7 } }, { bvid: 'x' }] }))
      .toEqual({ BV1xx411c7mD: { now: 1, his: 7 } })
    expect(batchIds(Array.from({ length: 81 }, (_, index) => index + 1)).map(chunk => chunk.length)).toEqual([40, 40, 1])
  })

  it('stores percentages as fractions and rejects out-of-range or inverted ranges', () => {
    const parsed = watchInput(watch({ minEngagement: '3.5', minFavoriteRate: 1, minPlayFan: 10, minDuration: 20, maxDuration: 300, copyright: 'original', minFans: 100, excludeOrg: true, maxAgeHours: 48, seenMode: 'show' }))
    expect(parsed).toMatchObject({ minEngagement: 0.035, minFavoriteRate: 0.01, minPlayFan: 10, minDuration: 20, maxDuration: 300, copyright: 'original', minFans: 100, excludeOrg: true, maxAgeHours: 48, seenMode: 'show' })
    expect(watchInput(watch())).toMatchObject({ minEngagement: 0, minFavoriteRate: 0, minPlayFan: 0, minDuration: 0, maxDuration: 0, copyright: 'any', minFans: 0, excludeOrg: false, maxAgeHours: 0, seenMode: 'show' })
    expect(watchInput(watch()).schedule).toBeNull()
    expect(watchInput(watch({ schedule: { enabled: true, time: '18:30' } })).schedule).toEqual({ enabled: true, mode: 'daily', time: '18:30', intervalMinutes: 120 })
    expect(watchInput(watch({ schedule: { enabled: true, mode: 'interval', intervalMinutes: 180 } })).schedule)
      .toEqual({ enabled: true, mode: 'interval', time: '09:00', intervalMinutes: 180 })
    expect(codeOf(() => watchInput(watch({ schedule: { enabled: true, time: '8:30' } })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ schedule: { enabled: 'yes', time: '08:30' } })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ schedule: { enabled: true, mode: 'interval', intervalMinutes: 45 } })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ schedule: { enabled: true, mode: 'weekly' } })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ minEngagement: 101 })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ minFavoriteRate: -1 })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ copyright: 'remix' })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ seenMode: 'later' })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ minDuration: 60, maxDuration: 30 })))).toBe('WATCH_INVALID')
    expect(codeOf(() => watchInput(watch({ minFans: 900, maxFans: 100 })))).toBe('WATCH_INVALID')
  })

  it('checks each new condition and passes everything when they are off', () => {
    const on = overrides => watchInput(watch(overrides))
    expect(matches(tracked(), on({}), NOW)).toBe(true)
    expect(matches({ ...tracked(), play: 0 }, on({}), NOW)).toBe(true)
    expect(engagementOf(tracked())).toBeCloseTo(0.1)
    expect(matches(tracked(), on({ minEngagement: 10 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ minEngagement: 10.1 }), NOW)).toBe(false)
    expect(matches({ ...tracked(), coin: null, share: null }, on({ minEngagement: 9.5 }), NOW)).toBe(true)
    expect(matches({ ...tracked(), coin: null, share: null }, on({ minEngagement: 9.6 }), NOW)).toBe(false)
    expect(matches({ ...tracked(), play: 0 }, on({ minEngagement: 1 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ minFavoriteRate: 3 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ minFavoriteRate: 3.1 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ minPlayFan: 10 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ minPlayFan: 11 }), NOW)).toBe(false)
    expect(matches({ ...tracked(), fans: null }, on({ minPlayFan: 1 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ minDuration: 120 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ minDuration: 121 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ maxDuration: 120 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ maxDuration: 119 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ copyright: 'original' }), NOW)).toBe(true)
    expect(matches(tracked(), on({ copyright: 'repost' }), NOW)).toBe(false)
    expect(matches({ ...tracked(), copyright: 2 }, on({ copyright: 'repost' }), NOW)).toBe(true)
    expect(matches({ ...tracked(), copyright: null }, on({ copyright: 'original' }), NOW)).toBe(false)
    expect(matches(tracked(), on({ minFans: 100 }), NOW)).toBe(true)
    expect(matches(tracked(), on({ minFans: 101 }), NOW)).toBe(false)
    expect(matches(tracked(), on({ excludeOrg: true }), NOW)).toBe(true)
    expect(matches({ ...tracked(), official: 'org' }, on({ excludeOrg: true }), NOW)).toBe(false)
    expect(matches({ ...tracked(), official: null }, on({ excludeOrg: true }), NOW)).toBe(true)
    expect(matches(tracked(), on({ maxAgeHours: 1 }), NOW)).toBe(true)
    expect(matches({ ...tracked(), pubdate: NOW - 2 * 3600_000 }, on({ maxAgeHours: 1 }), NOW)).toBe(false)
    expect(matches({ ...tracked(), pubdate: NOW - 2 * 3600_000 }, on({ maxAgeHours: 2 }), NOW)).toBe(true)
  })

  it('keeps the hit set identical to the old filters when every new condition is off', () => {
    const base = normalizeSearchItem(item())
    expect(preFilter(base, watchInput(watch()), NOW)).toBe(true)
    expect(preFilter({ ...base, duration: 0 }, watchInput(watch()), NOW)).toBe(true)
    expect(preFilter({ ...base, duration: 5 }, watchInput(watch({ minDuration: 10 })), NOW)).toBe(false)
    expect(preFilter(base, watchInput(watch({ maxAgeHours: 1 })), NOW)).toBe(true)
  })

  it('normalizes heat per board and keeps a missing signal from scoring as the worst', () => {
    const at = value => percentiles([1, 2, 3])(value)
    expect([at(1), at(2), at(3), at(0), at(null)]).toEqual([0, 0.5, 1, 0, 0])
    const [solo] = heatScores([{ playFanRatio: 10, engagement: 0.1, favoriteRate: 0.02, velocity: { perHour: 5 } }])
    expect(solo.score).toBe(100)
    const items = [
      { playFanRatio: 90, engagement: 0.02, favoriteRate: 0.01, velocity: { perHour: 100 } },
      { playFanRatio: 1, engagement: 0.2, favoriteRate: 0.1, velocity: { perHour: null } }
    ]
    const [first, second] = heatScores(items)
    expect(first.score).toBeGreaterThan(0)
    expect(first.score).toBeLessThan(100)
    expect(second.parts.velocity).toBeNull()
    expect(second.score).toBe(57.1)
    expect(HEAT_WEIGHTS).toEqual({ ratio: 0.3, velocity: 0.3, engagement: 0.25, favorite: 0.15 })
    expect(Object.values(HEAT_WEIGHTS).reduce((sum, value) => sum + value, 0)).toBeCloseTo(1)
  })

  it('merges a fresh scan over an old record without losing real values', () => {
    expect(mergeVideo({ coin: 20, share: 5, copyright: 1, fans: 900, official: 'person' }, { play: 5, coin: null, share: null, copyright: null, fans: null, official: null }))
      .toMatchObject({ play: 5, coin: 20, share: 5, copyright: 1, fans: 900, official: 'person' })
    expect(mergeVideo(undefined, { play: 5, coin: null })).toMatchObject({ play: 5, coin: null })
  })

  it('reports rank movement from snapshots and nothing without a rank', () => {
    expect(rankOf({ rank: { now: 12, his: 3 }, history: [{ at: 1, play: 1, rank: 20 }, { at: 2, play: 2, rank: 12 }] }))
      .toEqual({ now: 12, his: 3, delta: 8 })
    expect(rankOf({ history: [{ at: 1, play: 1, rank: 20 }] })).toEqual({ now: 20, his: null, delta: null })
    expect(rankOf({ rank: null, history: [{ at: 1, play: 1 }] })).toBeNull()
  })

  it('keeps a snapshot compact: only counters that exist are stored', () => {
    const [point] = addSnapshot([], { at: 1, play: 10, like: 2, coin: null, share: undefined, rank: 0 })
    expect(point).toEqual({ at: 1, play: 10, like: 2 })
  })

  it('scans with one batch call, merges counts and the rank, and keeps going when the batch fails', async () => {
    const fake = fakeBili({ items: [item({ aid: 11 })], followers: { 22: 900 }, officials: { 22: 1 }, stats: { 11: { coin: 20, share: 56, copyright: 3 } }, ranked: ['BV1xx411c7mD'] })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const { body } = await call('/watches', { method: 'POST', body: watch({ maxFans: 0, excludeOrg: false }) })
    await call('/watches/run', { method: 'POST', body: { id: body.watch.id } })
    await instance.runner.settled()
    const state = await call('/state')
    expect(state.body.board[0]).toMatchObject({ coin: 20, share: 56, copyright: 3, rank: { now: 1, his: 44 }, official: 'org' })
    expect(fake.calls.filter(entry => entry.url.includes('/medialist/'))).toHaveLength(1)
    expect((await call('/video?bvid=BV1xx411c7mD')).body.video.history[0]).toMatchObject({ coin: 20, share: 56, rank: 1 })

    const broken = fakeBili({ items: [item({ aid: 11 })], followers: { 22: 900 }, statsCode: -404 })
    const second = await server({ fetchImpl: broken.fetchImpl })
    const created = await second.call('/watches', { method: 'POST', body: watch() })
    await second.call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await second.instance.runner.settled()
    const view = await second.call('/state')
    expect(view.body.board[0]).toMatchObject({ coin: null, share: null })
    expect(view.body.state.watches[0].lastRun.warnings).toContain('STATS_PARTIAL')
    expect(view.body.board[0].heat.score).toBe(100)
  })

  it('honours the new conditions on a real scan and narrows to fresh videos only when asked', async () => {
    const fake = fakeBili({
      items: [item({ aid: 11, duration: '1:00' }), item({ aid: 12, bvid: 'BV1yy411c7mE', mid: 33, play: 200000, duration: '4:00' })],
      followers: { 22: 900, 33: 400000 },
      stats: { 11: { coin: 90, share: 10, copyright: 1 }, 12: { coin: 5, share: 5, copyright: 3 } }
    })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const created = await call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    const scoped = async body => {
      const updated = (await call('/watches/update', { method: 'POST', body: { ...body, id: created.body.watch.id } })).body.watch
      await call('/watches/run', { method: 'POST', body: { id: updated.id } })
      await instance.runner.settled()
      return (await call(`/board?watch=${updated.id}`)).body.board.map(video => video.bvid)
    }

    expect(await scoped(watch({ minPlay: 0, maxFans: 0 }))).toEqual(expect.arrayContaining(['BV1xx411c7mD', 'BV1yy411c7mE']))
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, minDuration: 90 }))).toEqual(['BV1yy411c7mE'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, maxDuration: 120 }))).toEqual(['BV1xx411c7mD'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, copyright: 'original' }))).toEqual(['BV1xx411c7mD'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, copyright: 'repost' }))).toEqual(['BV1yy411c7mE'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, minPlayFan: 100 }))).toEqual(['BV1xx411c7mD'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, minFans: 100000 }))).toEqual(['BV1yy411c7mE'])
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, seenMode: 'show' }))).toHaveLength(2)
    expect(await scoped(watch({ minPlay: 0, maxFans: 0, seenMode: 'skip' }))).toHaveLength(0)
    expect(await scoped(watch({ minPlay: 0, maxFans: 0 }))).toHaveLength(2)
  })

  it('sorts the board by heat by default and reports deltas against the previous run', async () => {
    const fake = fakeBili({
      items: [item({ aid: 11, play: 1000000, like: 1000 }), item({ aid: 12, bvid: 'BV1yy411c7mE', mid: 33, play: 50000, like: 8000 })],
      followers: { 22: 40000, 33: 1000 }
    })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const created = await call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    const state = await call('/state')
    expect(state.body.board[0].bvid).toBe('BV1yy411c7mE')
    expect(state.body.boardStats).toMatchObject({ matched: 2, fresh: 2, previous: null })
    expect(state.body.boardStats.engagement).toBeGreaterThan(0)

    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    const scoped = await call(`/board?watch=${created.body.watch.id}`)
    expect(scoped.body.stats).toMatchObject({ matched: 2, fresh: 0, previous: { matched: 2, fresh: 2 } })
    expect(scoped.body.board.every(video => Number.isFinite(video.heat.score))).toBe(true)
  })

  it('serves an old record that predates the new fields', async () => {
    const { call, instance } = await server()
    await instance.store.update(draft => {
      draft.videos.BV1xx411c7mD = {
        bvid: 'BV1xx411c7mD', title: '旧记录', author: '旧UP', mid: 22, play: 1000, like: 10, favorite: 5, comment: 1, danmaku: 0,
        duration: 60, pubdate: NOW - 3600_000, fans: 500, history: [{ at: NOW, play: 1000 }], firstSeenAt: NOW, lastSeenAt: NOW
      }
    })
    const state = await call('/state')
    expect(state.body.board[0]).toMatchObject({ bvid: 'BV1xx411c7mD', coin: null, share: null, copyright: null, rank: null })
    expect(state.body.board[0].heat.score).toBe(100)
    expect(boardStats([{ engagement: 0.1, velocity: null, fresh: true }], null)).toMatchObject({ matched: 1, fresh: 1, engagement: 0.1, velocity: null, previous: null })
  })
})

const spaceItem = (overrides = {}) => ({
  bvid: 'BV1xx411c7mD', aid: 11, mid: 42, title: '赶集第三天，五块钱买了三斤西红柿', author: '赶集老王', play: 120000, comment: 30,
  favorites: 500, video_review: 10, description: '', pic: '//i0.hdslb.com/bfs/archive/a.jpg',
  created: (NOW - 3600_000) / 1000, length: '2:10', ...overrides
})

/** A host model that answers every topic call with `output`. */
function topicModel(output) {
  return {
    ctx: {
      llm: { prepareCall: async () => ({ config: { provider: 'p', model: 'm' }, stream: async function* () { yield { type: 'text-delta', text: output }; yield { type: 'finish', reason: { kind: 'stop' } } } }) },
      agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) }
    }
  }
}

describe('uploader watches', () => {
  it('finds an uploader by name, scans only the time window and keeps the channel analysis', async () => {
    const fake = fakeBili({
      users: [{ mid: 42, uname: '赶集老王', upic: 'http://i0.hdslb.com/bfs/face/a.jpg', fans: 12000 }],
      followers: { 42: 12000 },
      space: [
        [
          spaceItem(),
          spaceItem({ bvid: 'BV1yy411c7mE', aid: 12, title: '五块钱的赶集早饭', play: 90000, length: '4:40' }),
          spaceItem({ bvid: 'BV1zz411c7mF', aid: 13, title: '农村大集，最贵的一斤肉', play: 50000, length: '1:30' })
        ],
        [spaceItem({ bvid: 'BV1aa411c7mG', aid: 14, title: '上个月的旧视频', play: 8000, created: (NOW - 30 * DAY_MS) / 1000 })]
      ]
    })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const found = await call(`/channel?name=${encodeURIComponent('赶集老王')}`)
    expect(found.body).toEqual({ mid: 42, name: '赶集老王', face: 'https://i0.hdslb.com/bfs/face/a.jpg', fans: 12000 })

    const created = await call('/watches', { method: 'POST', body: { kind: 'channel', channel: found.body, days: 7, pages: 2, minPlay: 0, maxFans: 0 } })
    expect(created.status).toBe(200)
    expect(created.body.watch).toMatchObject({ kind: 'channel', name: '赶集老王', keywords: [], channel: { mid: 42 }, schedule: null })
    expect((await call(`/budget?watchId=${created.body.watch.id}`)).body).toMatchObject({ requests: 2, subtitles: 0 })

    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    const state = await call('/state')
    const scanned = state.body.state.watches[0]
    expect(scanned.lastRun.matched).toHaveLength(3)
    expect(scanned.lastRun.warnings).toEqual([])
    expect(scanned.lastRun.source).toMatchObject({ via: 'api', identity: 'channel' })
    expect(scanned.lastRun.analysis.buckets).toMatchObject({ split: 240, short: { count: 2 }, long: { count: 1 } })
    expect(scanned.lastRun.analysis.formula.line).toContain('中位播放')
    expect(state.body.board.map(video => video.bvid).sort()).toEqual(['BV1xx411c7mD', 'BV1yy411c7mE', 'BV1zz411c7mF'])
    expect(state.body.board[0].keywords).toEqual(['赶集老王'])
  })

  it('rejects a channel watch without an uploader and a name that matches nothing', async () => {
    const fake = fakeBili({ users: [] })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    expect((await call('/watches', { method: 'POST', body: { kind: 'channel' } })).body.error.code).toBe('WATCH_CHANNEL_REQUIRED')
    const missing = await call(`/channel?name=${encodeURIComponent('查无此人')}`)
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('CHANNEL_NOT_FOUND')
    expect((await instance.store.read()).watches).toEqual([])
  })
})

describe('demand', () => {
  it('classifies comment demand per watch and keeps the loudest quotes', async () => {
    const fake = fakeBili({
      items: [item()], followers: { 22: 1000 },
      replies: [
        { content: { message: '这个模型要多少钱？' }, like: 90 },
        { content: { message: '太假了，一看就是摆拍' }, like: 12 },
        { content: { message: '求教程' }, like: 30, replies: [{ content: { message: '哪里买的' }, like: 4 }] }
      ]
    })
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl })
    const created = await call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()

    const { body } = await call(`/demand?watchId=${created.body.watch.id}&limit=6`)
    const byTag = Object.fromEntries(body.groups.map(group => [group.tag, group]))
    expect(body.sample).toEqual({ videos: 1, comments: 4 })
    expect(byTag.question.count).toBe(1)
    expect(byTag.complaint.count).toBe(1)
    expect(byTag.request.count).toBe(2)
    expect(byTag.request.quotes.map(quote => quote.text)).toEqual(['求教程', '哪里买的'])
    expect(byTag.request.quotes[0].bvid).toBe('BV1xx411c7mD')
    expect(body.warnings).toEqual([])
  })
})

describe('cross', () => {
  const monidOk = { calls: [], async fetchImpl(url, init) {
    monidOk.calls.push({ url, init })
    return new Response(JSON.stringify({ runId: 'run-1', status: 'QUEUED' }), { headers: { 'content-type': 'application/json' } })
  } }

  it('verifies a key before storing it and can clear it again', async () => {
    const live = { calls: [], async fetchImpl(url, init) {
      live.calls.push({ url, init })
      const rejected = init?.headers?.authorization !== 'Bearer monid_live_test_key_0123456789'
      return new Response(JSON.stringify(rejected ? { error: { message: 'invalid api key' } } : { runId: 'run-1', status: 'QUEUED' }),
        { status: rejected ? 401 : 200, headers: { 'content-type': 'application/json' } })
    } }
    const { call, credentials } = await server({ fetchImpl: live.fetchImpl })
    const before = await call('/cross/status')
    expect(before.body.monid).toBe(false)

    expect((await call('/cross/key', { method: 'POST', body: { key: 'short' } })).body.error.code).toBe('CROSS_KEY_INVALID')
    expect((await call('/cross/key', { method: 'POST', body: { key: 'bad_key_that_fails_1234' } })).body.error.code).toBe('CROSS_KEY_INVALID')
    expect(credentials.records.size).toBe(0)

    const saved = await call('/cross/key', { method: 'POST', body: { key: 'monid_live_test_key_0123456789' } })
    expect(saved.status).toBe(200)
    expect(saved.body).toMatchObject({ monid: true, saved: true })
    expect(live.calls.at(-1).init.headers.authorization).toBe('Bearer monid_live_test_key_0123456789')
    expect(JSON.parse(live.calls.at(-1).init.body)).toMatchObject({ provider: 'sft', endpoint: '/free/youtube/search' })
    expect(credentials.records.get('dsh-video-workbench/monid')).toEqual({ kind: 'grant', payload: { key: 'monid_live_test_key_0123456789' } })

    expect((await call('/cross/status')).body.monid).toBe(true)
    const cleared = await call('/cross/key', { method: 'DELETE' })
    expect(cleared.body.monid).toBe(false)
    expect((await call('/cross/status')).body.monid).toBe(false)
  })

  it('needs a query and reports each platform beside the others', async () => {
    const { call } = await server({ fetchImpl: monidOk.fetchImpl })
    expect((await call('/cross?q=')).body.error.code).toBe('CROSS_QUERY_REQUIRED')
    const reply = await call('/cross?q=farmers+market&platforms=tiktok,reddit&limit=4')
    expect(reply.status).toBe(200)
    expect(reply.body.groups.map(group => group.platform)).toEqual(['tiktok', 'reddit'])
    expect(reply.body.groups.every(group => group.error === 'CROSS_KEY_REQUIRED')).toBe(true)
  })
})

describe('topics', () => {
  const output = JSON.stringify({
    notes: '围绕赶集的真实数据',
    topics: [{
      title: '五块钱在集上能吃什么', why: '两条低粉视频首日就冲到每天 90 倍播放/粉丝。', format: '短视频',
      evidence: [{ bvid: 'BV1xx411c7mD', metric: 'ratio', value: '90×', label: '播放/粉丝' }]
    }]
  })

  it('drafts one topic from the board and persists it', async () => {
    const fake = fakeBili({ items: [item()], followers: { 22: 1000 } })
    const model = topicModel(output)
    const { call, instance } = await server({ fetchImpl: fake.fetchImpl }, model.ctx)
    const created = await call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await instance.runner.settled()
    expect((await call('/topics')).body.topics).toEqual([])

    const drafted = await call('/topics', { method: 'POST', body: { watchId: created.body.watch.id, focus: '赶集、农村生活' } })
    expect(drafted.status).toBe(200)
    expect(drafted.body.set).toMatchObject({
      watchId: created.body.watch.id, notes: '围绕赶集的真实数据',
      digest: { videos: 1, used: ['BV1xx411c7mD'], demand: true }
    })
    expect(drafted.body.set.items[0]).toMatchObject({ format: '短视频', evidence: [{ metric: 'ratio', value: '90×' }] })

    expect((await call('/topics')).body.topics).toHaveLength(1)
    const reopened = await createStore(dirname(instance.store.file)).read()
    expect(reopened.topics).toHaveLength(1)
  })

  it('refuses to draft without a board or a default model, and reports bad output', async () => {
    const empty = await server({ fetchImpl: fakeBili().fetchImpl }, topicModel(output).ctx)
    expect((await empty.call('/topics', { method: 'POST', body: {} })).body.error.code).toBe('TOPICS_EMPTY')

    const fake = fakeBili({ items: [item()], followers: { 22: 1000 } })
    const bare = await server({ fetchImpl: fake.fetchImpl })
    const created = await bare.call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await bare.call('/watches/run', { method: 'POST', body: { id: created.body.watch.id } })
    await bare.instance.runner.settled()
    const noModel = await bare.call('/topics', { method: 'POST', body: {} })
    expect(noModel.status).toBe(409)
    expect(noModel.body.error.code).toBe('MODEL_REQUIRED')

    const broken = await server({ fetchImpl: fake.fetchImpl }, topicModel('not json').ctx)
    const watch2 = await broken.call('/watches', { method: 'POST', body: watch({ minPlay: 0, maxFans: 0 }) })
    await broken.call('/watches/run', { method: 'POST', body: { id: watch2.body.watch.id } })
    await broken.instance.runner.settled()
    const invalid = await broken.call('/topics', { method: 'POST', body: {} })
    expect(invalid.status).toBe(502)
    expect(invalid.body.error.code).toBe('TOPICS_INVALID')
  }, 20_000)
})

describe('edit plan routes', () => {
  it('serves plan CRUD and creates a draft from a stored breakdown', async () => {
    const { call, instance, root } = await server()
    const source = await seedRenderSource(instance, root)
    await instance.store.update(state => {
      state.videos.BV1xx411c7mD = { bvid: 'BV1xx411c7mD', title: '拆解原片', duration: 37.22 }
      state.topicCenter = {
        topics: [],
        breakdowns: {
          'https://www.youtube.com/watch?v=demo': {
            title: '参考片',
            timeline: [{ t: '00:03', label: '开场' }, { t: '00:19', label: '反转' }],
            highlights: [],
            basis: ['public']
          }
        }
      }
      state.downloads[0].file = source
    })
    expect((await call('/plans')).body.plans).toEqual([])
    const created = await call('/plans', {
      method: 'POST',
      body: { downloadId: 'd1', name: '手工方案', effects: [], trim: null, aspect: 'source', fit: 'pad' }
    })
    expect(created.status).toBe(200)
    expect(created.body.plan).toMatchObject({ downloadId: 'd1', name: '手工方案', effects: [] })
    const updated = await call('/plans/update', { method: 'POST', body: { id: created.body.plan.id, name: '改名方案', aspect: '9:16' } })
    expect(updated.body.plan).toMatchObject({ name: '改名方案', aspect: '9:16' })
    const drafted = await call('/plans/from-breakdown', {
      method: 'POST',
      body: { url: 'https://www.youtube.com/watch?v=demo', downloadId: 'd1' }
    })
    expect(drafted.body.plan).toMatchObject({ downloadId: 'd1', trim: { start: 3, end: 19 }, effects: [] })
    const deleted = await call('/plans/delete', { method: 'POST', body: { id: created.body.plan.id } })
    expect(deleted.body.plans).toHaveLength(1)
  })

  it('rejects invalid plan inputs with the route error contract', async () => {
    const { call, instance, root } = await server()
    await seedRenderSource(instance, root)
    const invalid = await call('/plans', { method: 'POST', body: { downloadId: 'd1', aspect: '4:3' } })
    expect(invalid.status).toBe(400)
    expect(invalid.body.error).toMatchObject({ code: 'PLAN_INVALID' })
    const missing = await call('/plans/update', { method: 'POST', body: { id: 'missing', name: 'x' } })
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('PLAN_NOT_FOUND')
  })
})
