import { randomUUID } from 'node:crypto'
import Schema from '@deepseek-ai/schemastery'
import { PLATFORMS, createAccounts } from './lib/accounts.js'
import { createBilibili } from './lib/bilibili.js'
import { createBreakdowns } from './lib/breakdown.js'
import { createDependencies } from './lib/deps.js'
import { createDownloads, defaultDownloadDir } from './lib/downloads.js'
import { createDemand } from './lib/demand.js'
import { WorkbenchError } from './lib/errors.js'
import { FREE_QUOTA, MAX_ITEMS, PLATFORMS as CROSS_PLATFORMS, createCross, MONID_RECORD, monidRecord } from './lib/cross.js'
import { createLibrary } from './lib/library.js'
import { createPlans } from './lib/plans.js'
import { createInspirations } from './lib/inspirations.js'
import { createMedia } from './lib/media.js'
import { createProjects } from './lib/projects.js'
import { buildCover, coverFile, coverReady } from './lib/covers.js'
import { buildMaitianProject } from './lib/maitian.js'
import { DAY_MS, FANS_TTL_MS, boardStats, heatScores, videoMetrics } from './lib/radar.js'
import { createRenders } from './lib/renders.js'
import { createRunner } from './lib/runs.js'
import { createSchedule } from './lib/schedule.js'
import { createStore, LIMITS, settingsPatch, watchInput } from './lib/store.js'
import { createWhisperLocator } from './lib/asr.js'
import { createSummaries } from './lib/summaries.js'
import { createTopics } from './lib/topics.js'
import { createTopicCenter } from './lib/topic-center.js'
import { createToolLocator } from './lib/tools.js'
import { createXSync } from './lib/xsync.js'

export const name = 'dsh-video-workbench'
export const inject = ['connection', 'credentials']
export const Config = Schema.object({
  root: Schema.string().required().description('Directory for the video board, runs and settings.'),
  whisperModel: Schema.string().description('Optional whisper.cpp ggml model used to transcribe downloaded videos without subtitles.')
})

export const API_PREFIX = '/api/video-workbench'
export const MAX_BODY_BYTES = 16 * 1024
const BVID = /^BV[0-9A-Za-z]{10}$/

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function readJson(request, maximum = MAX_BODY_BYTES) {
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > maximum) throw new WorkbenchError('The request is too large.', 413, 'TOO_LARGE')
  const reader = request.body?.getReader()
  if (!reader) throw new WorkbenchError('A JSON body is required.')
  const chunks = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.length
      if (length > maximum) { await reader.cancel(); throw new WorkbenchError('The request is too large.', 413, 'TOO_LARGE') }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new WorkbenchError('Invalid JSON body.') }
}

export function assertSameSite(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new WorkbenchError('Cross-site requests are not allowed.', 403, 'CROSS_SITE')
}

export function failureResponse(error, logger) {
  if (error instanceof WorkbenchError) return json({ error: { code: error.code, message: error.message } }, error.status)
  if (error?.name === 'AbortError') return json({ error: { code: 'CANCELLED', message: 'Cancelled.' } }, 499)
  logger?.warn?.('video-workbench: request failed: %s', error?.message || error)
  return json({ error: { code: 'UNAVAILABLE', message: 'The video workbench could not complete this request.' } }, 500)
}

export function bvids(value, maximum = 50) {
  if (!Array.isArray(value) || !value.length || value.length > maximum) throw new WorkbenchError('Select 1–50 videos.', 400, 'VIDEOS_INVALID')
  const unique = [...new Set(value)]
  if (unique.some(bvid => typeof bvid !== 'string' || !BVID.test(bvid))) throw new WorkbenchError('Invalid video id.', 400, 'VIDEOS_INVALID')
  return unique
}

function publicWatches(state) {
  return state.watches.map(watch => ({
    kind: watch.kind || 'keyword', channel: watch.channel || null,
    id: watch.id, name: watch.name, keywords: watch.keywords, minPlay: watch.minPlay, maxFans: watch.maxFans, days: watch.days,
    tags: watch.tags, tagMode: watch.tagMode || 'any', exclude: watch.exclude, pages: watch.pages, createdAt: watch.createdAt,
    minEngagement: watch.minEngagement ?? 0, minFavoriteRate: watch.minFavoriteRate ?? 0, minPlayFan: watch.minPlayFan ?? 0,
    minDuration: watch.minDuration ?? 0, maxDuration: watch.maxDuration ?? 0, copyright: watch.copyright || 'any',
    minFans: watch.minFans ?? 0, excludeOrg: watch.excludeOrg === true, maxAgeHours: watch.maxAgeHours ?? 0,
    seenMode: watch.seenMode || 'show',
    schedule: watch.schedule || null,
    lastRun: watch.lastRun ? { ...watch.lastRun, matched: watch.lastRun.matched?.slice(0, 80) || [] } : null,
    lastAttempt: watch.lastAttempt || null
  }))
}

function board(state, watchId, summaries, now) {
  const watch = watchId ? state.watches.find(item => item.id === watchId) : null
  const allowed = watch ? new Set([...(watch.lastRun?.matched || []), ...(watch.lastRun?.fresh || [])]) : null
  const freshHere = watch ? new Set(watch.lastRun?.fresh || []) : null
  const skipSeen = Boolean(watch) && watch.seenMode === 'skip'
  const fresh = new Set(state.watches.flatMap(item => item.lastRun?.fresh || []))
  const jobs = summaries.status()
  const items = []
  for (const video of Object.values(state.videos)) {
    if (watch && !allowed.has(video.bvid)) continue
    if (skipSeen && !freshHere.has(video.bvid)) continue
    items.push({
      bvid: video.bvid, title: video.title, author: video.author, mid: video.mid, pic: video.pic, description: video.description,
      tags: video.tags, typename: video.typename, duration: video.duration, pubdate: video.pubdate,
      play: video.play, like: video.like, favorite: video.favorite, comment: video.comment, danmaku: video.danmaku,
      coin: video.coin ?? null, share: video.share ?? null, copyright: video.copyright ?? null, rank: video.rank ?? null,
      official: video.official ?? null, officialTitle: video.officialTitle ?? null,
      fans: video.fans, keywords: video.keywords, firstSeenAt: video.firstSeenAt, lastSeenAt: video.lastSeenAt,
      fresh: fresh.has(video.bvid),
      ...videoMetrics(video, now),
      summary: video.summary ? { ...video.summary, stale: now - video.summary.generatedAt > 30 * DAY_MS } : null,
      summaryJob: jobs[video.bvid] || null
    })
  }
  const heat = heatScores(items)
  items.forEach((item, index) => { item.heat = heat[index] })
  items.sort((left, right) => (right.heat?.score ?? -1) - (left.heat?.score ?? -1) || right.play - left.play)
  const previousRun = watch ? previousOf(state.runs, watch.id) : aggregatePrevious(state)
  return { items, stats: boardStats(items, previousRun) }
}

const previousOf = (runs, watchId) => runs.filter(run => run.watchId === watchId && run.status === 'done').at(-2) || null

/** With several watches in view, the previous baseline is the sum of each watch's own previous run. */
function aggregatePrevious(state) {
  let matched = 0
  let fresh = 0
  let found = false
  for (const watch of state.watches) {
    const run = previousOf(state.runs, watch.id)
    if (!run) continue
    found = true
    matched += run.stats?.matched ?? 0
    fresh += run.stats?.fresh ?? 0
  }
  return found ? { stats: { matched, fresh } } : null
}

const ACCOUNT_ID = /^[a-z][a-z0-9-]{0,40}$/
function accountId(body) {
  if (typeof body?.id !== 'string' || !ACCOUNT_ID.test(body.id)) throw new WorkbenchError('Invalid account.', 400, 'ACCOUNT_INVALID')
  return body.id
}

export function apply(ctx, config, network = {}) {
  const store = createStore(config.root, ctx.logger)
  const clock = network.clock || Date.now
  const accounts = createAccounts({ ctx, fetchImpl: network.fetchImpl, clock, logger: ctx.logger })
  const bili = createBilibili({
    ...network,
    auth: () => accounts.active('bilibili'),
    onAuthExpired: id => accounts.markExpired(id),
    pageFallback: async () => Boolean((await store.read()).settings.pageFallback)
  })
  const tools = createToolLocator(network)
  const runner = createRunner({ store, bili, logger: ctx.logger, clock: network.clock, pause: network.pause, scan: network.scan })
  const whisper = network.whisper || createWhisperLocator({ ...network, configured: config.whisperModel })
  const summaries = createSummaries({
    ctx, store, bili, logger: ctx.logger, clock: network.clock,
    tools: network.tools || tools, spawnImpl: network.spawn, whisper,
    ...(network.transcribe ? { transcribe: network.transcribe } : {}), ...(network.frames ? { frames: network.frames } : {})
  })
  const toolStatus = async () => {
    const [found, speech] = await Promise.all([(network.tools || tools)(), whisper()])
    return { ...found, asr: Boolean(found.ffmpeg && speech.cli && speech.model) }
  }
  const downloads = createDownloads({
    store, tools: network.tools || tools, logger: ctx.logger, clock: network.clock,
    home: network.home, platform: network.platform, spawnImpl: network.spawn,
    account: () => accounts.active('bilibili')
  })
  const renders = createRenders({
    store,
    downloads,
    tools: network.tools || tools,
    config: {
      ...network, root: config.root, logger: ctx.logger,
      clock: network.clock || clock, platform: network.platform, home: network.home, spawnImpl: network.spawn
    }
  })
  const plans = createPlans({ store, renders, clock })
  const library = createLibrary({
    store,
    downloads,
    renders,
    tools: network.tools || tools,
    config: {
      ...network,
      clock,
      home: network.home,
      spawnImpl: network.spawn,
      mediaPrefix: `${API_PREFIX}/media`
    }
  })
  const media = createMedia({
    store, root: config.root, home: network.home, tools: network.tools || tools,
    spawnImpl: network.spawn, logger: ctx.logger
  })
  const projects = createProjects({
    store, downloads, ctx, clock, mediaPrefix: `${API_PREFIX}/media`, bvids
  })
  const demand = createDemand({ store, bili, clock })
  const cross = createCross({
    ctx, tools: network.tools || tools, fetchImpl: network.fetchImpl, spawnImpl: network.spawn,
    clock, logger: ctx.logger, settings: async () => (await store.read()).settings
  })
  const topics = createTopics({
    ctx, store, clock, demand, cross,
    view: async watchId => board(await store.read(), watchId, summaries, clock())
  })
  const topicCenter = createTopicCenter({ ctx, store, cross, clock, logger: ctx.logger, complete: network.complete })
  const breakdowns = createBreakdowns({
    ctx, store, logger: ctx.logger, clock,
    tools: network.tools || tools, spawnImpl: network.spawn, fetchImpl: network.fetchImpl,
    settings: async () => (await store.read()).settings
  })
  const inspirations = createInspirations({
    ctx, store, tools: network.tools || tools, spawnImpl: network.spawn, clock, logger: ctx.logger,
    home: network.home, platform: network.platform, whisper,
    account: () => accounts.active('bilibili'),
    settings: async () => (await store.read()).settings,
    ...(network.transcribe ? { transcribe: network.transcribe } : {}),
    ...(network.frames ? { frames: network.frames } : {})
  })
  const xSync = createXSync({
    store, tools: network.tools || tools, spawnImpl: network.spawn, clock, logger: ctx.logger
  })
  const dependencies = createDependencies({
    tools: network.tools || tools,
    locateImpl: network.locateImpl,
    spawnImpl: network.spawn,
    fetchImpl: network.fetchImpl,
    home: network.home,
    platform: network.platform,
    arch: network.arch,
    env: network.env,
    logger: ctx.logger,
    timeoutMs: network.dependencyTimeoutMs
  })
  const schedule = createSchedule({
    store, clock: network.clock, logger: ctx.logger,
    trigger: watchIds => runner.enqueue(watchIds, 'schedule'),
    extra: async now => {
      if (await topicCenter.due(now)) void topicCenter.refresh({}).catch(error => ctx.logger?.warn?.('video-workbench: topic-center schedule failed: %s', error?.message || error))
    }
  })

  ctx.effect?.(() => {
    schedule.start()
    void downloads.recover()
    void renders.recover()
    void inspirations.recover()
    return () => {
      schedule.stop()
      runner.dispose()
      summaries.dispose()
      breakdowns.dispose()
      dependencies.dispose()
      inspirations.dispose()
      xSync.dispose()
      downloads.dispose()
      renders.dispose()
      library.dispose()
    }
  })

  const route = (path, methods, handler) => ctx.connection.fetch.register({
    path: `${API_PREFIX}${path}`,
    methods,
    requestBody: 'buffered',
    async fetch(request) {
      try {
        assertSameSite(request)
        const result = await handler(request, new URL(request.url).searchParams)
        return result instanceof Response ? result : json(result)
      } catch (error) { return failureResponse(error, ctx.logger) }
    }
  })

  async function accountView() {
    try { return { platforms: PLATFORMS, accounts: await accounts.list(), error: null } }
    catch (error) { return { platforms: PLATFORMS, accounts: [], error: error?.code || 'ACCOUNTS_UNAVAILABLE' } }
  }

  route('/state', ['GET'], async () => {
    const state = await store.read()
    const now = (network.clock || Date.now)()
    const view = board(state, null, summaries, now)
    return {
      accounts: await accountView(),
      projects: (await projects.list(state)).projects,
      activeProject: state.activeProject,
      inspirationCount: state.inspirations.length,
      state: {
        revision: state.revision,
        settings: { ...state.settings, downloadDir: state.settings.downloadDir || defaultDownloadDir(network.home) },
        watches: publicWatches(state),
        runs: state.runs.slice(-20).reverse(),
        renders: await renders.list(state),
        plans: state.plans,
        projects: (await projects.list(state)).projects,
        activeProject: state.activeProject,
        lastScheduledDate: state.lastScheduledDate
      },
      board: view.items,
      boardStats: view.stats,
      runner: runner.status(),
      downloads: downloads.list(state),
      renders: await renders.list(state),
      tools: await toolStatus()
    }
  })

  route('/watches', ['POST'], async request => {
    const input = watchInput(await readJson(request))
    const now = (network.clock || Date.now)()
    let created
    await store.update(draft => {
      if (draft.watches.length >= LIMITS.watches) throw new WorkbenchError('Too many watches.', 409, 'WATCH_LIMIT')
      created = { id: randomUUID(), ...input, seen: [], createdAt: now }
      draft.watches.push(created)
    })
    return { watch: publicWatches({ watches: [created] })[0] }
  })

  route('/watches/update', ['POST'], async request => {
    const body = await readJson(request)
    if (typeof body?.id !== 'string') throw new WorkbenchError('A watch id is required.', 400, 'WATCH_INVALID')
    const input = watchInput(body)
    let updated
    await store.update(draft => {
      const watch = draft.watches.find(item => item.id === body.id)
      if (!watch) throw new WorkbenchError('The watch no longer exists.', 404, 'WATCH_NOT_FOUND')
      Object.assign(watch, input)
      updated = watch
    })
    return { watch: publicWatches({ watches: [updated] })[0] }
  })

  route('/watches/delete', ['POST'], async request => {
    const body = await readJson(request)
    if (typeof body?.id !== 'string') throw new WorkbenchError('A watch id is required.', 400, 'WATCH_INVALID')
    runner.cancel(body.id)
    await store.update(draft => {
      draft.watches = draft.watches.filter(watch => watch.id !== body.id)
      const kept = new Set(draft.watches.flatMap(watch => watch.lastRun?.matched || []))
      for (const item of draft.downloads) kept.add(item.bvid)
      for (const bvid of Object.keys(draft.videos)) if (!kept.has(bvid)) delete draft.videos[bvid]
    })
    return { ok: true }
  })

  route('/watches/run', ['POST'], async request => {
    const body = await readJson(request).catch(() => ({}))
    const state = await store.read()
    const ids = body?.all ? state.watches.map(watch => watch.id) : typeof body?.id === 'string' ? [body.id] : null
    if (!ids || !ids.length) throw new WorkbenchError('A watch id is required.', 400, 'WATCH_INVALID')
    if (ids.some(id => !state.watches.some(watch => watch.id === id))) throw new WorkbenchError('The watch no longer exists.', 404, 'WATCH_NOT_FOUND')
    runner.enqueue(ids, 'manual')
    return { runner: runner.status() }
  })

  route('/watches/cancel', ['POST'], async request => {
    const body = await readJson(request).catch(() => ({}))
    if (typeof body?.id === 'string') runner.cancel(body.id)
    return { runner: runner.status() }
  })

  route('/board', ['GET'], async (request, params) => {
    const state = await store.read()
    const view = board(state, params.get('watch') || null, summaries, (network.clock || Date.now)())
    return { board: view.items, stats: view.stats }
  })

  route('/runs', ['GET'], async () => ({ runs: (await store.read()).runs.slice(-40).reverse() }))

  /** Resolve an uploader name to a mid before saving an uploader watch. */
  route('/channel', ['GET'], async (request, params) => {
    const name = String(params.get('name') || '').slice(0, 40)
    return bili.resolveUser(name)
  })

  /** Rough, honest estimate shown before a scan: request count and the slow steps only. */
  route('/budget', ['GET'], async (request, params) => {
    const state = await store.read()
    const watch = params.get('watchId') ? state.watches.find(item => item.id === params.get('watchId')) : null
    const channel = watch?.kind === 'channel'
    const requests = watch ? (channel ? watch.pages : Math.max(1, watch.keywords.length) * watch.pages) : 0
    /** Only search traffic is predictable up front; follower and stats calls depend on what the scan finds. */
    return { requests, subtitles: 0, comments: 0, minutes: Math.max(1, Math.ceil(requests * 0.8 / 60)) }
  })

  route('/topics', ['GET', 'POST'], async request => {
    if (request.method === 'GET') return { topics: await topics.list() }
    const body = await readJson(request).catch(() => ({}))
    const limit = Number(body?.limit)
    const set = await topics.generate({
      watchId: typeof body?.watchId === 'string' ? body.watchId : null,
      limit: Number.isInteger(limit) && limit > 0 ? Math.min(40, limit) : 24,
      focus: typeof body?.focus === 'string' ? body.focus : ''
    })
    return { set }
  })

  route('/topic-center', ['GET'], async () => ({
    ...(await topicCenter.get()), platforms: CROSS_PLATFORMS, quota: FREE_QUOTA, estimate: { callsPerScan: 7 }
  }))

  route('/topic-center/refresh', ['POST'], async request => {
    const body = await readJson(request).catch(() => ({}))
    const platforms = Array.isArray(body?.platforms) ? body.platforms.filter(platform => CROSS_PLATFORMS.includes(platform)) : undefined
    const targets = Array.isArray(body?.targets) ? body.targets.filter(target => typeof target === 'string').slice(0, 3) : undefined
    const intervalMinutes = body?.intervalMinutes === undefined ? undefined : Math.min(1440, Math.max(60, Math.round(Number(body.intervalMinutes) / 30) * 30))
    const snapshot = await topicCenter.refresh({
      query: typeof body?.query === 'string' ? body.query : undefined,
      platforms, targets, force: body?.force === true, intervalMinutes,
      enabled: body?.enabled === undefined ? undefined : body.enabled === true
    }, request.signal)
    return { snapshot }
  })

  route('/topic-center/settings', ['POST'], async request => {
    const body = await readJson(request).catch(() => ({}))
    return { snapshot: await topicCenter.settings({
      intervalMinutes: body?.intervalMinutes, enabled: body?.enabled,
      sources: Array.isArray(body?.sources) ? body.sources.filter(platform => CROSS_PLATFORMS.includes(platform)) : undefined
    }) }
  })

  route('/topic-center/detail', ['GET'], async (request, params) => {
    const topic = await topicCenter.detail(params.get('id') || '')
    if (!topic) throw new WorkbenchError('未找到这个选题。', 404, 'TOPIC_NOT_FOUND')
    return { topic }
  })

  /** Break one representative video down: metadata and captions first, the model second. */
  route('/topic-center/breakdown', ['GET', 'POST', 'DELETE'], async (request, params) => {
    if (request.method === 'GET') return { breakdown: await breakdowns.status(params.get('url') || '') }
    if (request.method === 'DELETE') {
      breakdowns.cancel(params.get('url') || '')
      return { breakdown: await breakdowns.status(params.get('url') || '') }
    }
    const body = await readJson(request)
    return { breakdown: await breakdowns.request({ url: body?.url, item: body?.item }) }
  })

  /** Comment demand for the current scope: rule-based buckets with the loudest quotes kept as evidence. */
  route('/demand', ['GET'], async (request, params) => {
    const limit = Number(params.get('limit'))
    return demand.groups({
      watchId: params.get('watchId') || null,
      limit: Number.isInteger(limit) && limit > 0 ? Math.min(12, limit) : 6
    })
  })

  /** Monid free tier powers YouTube, TikTok and Reddit; the key never leaves the host. */
  route('/cross/status', ['GET'], async () => ({ ...(await cross.status()), platforms: CROSS_PLATFORMS }))

  route('/cross/key', ['POST', 'DELETE'], async request => {
    if (request.method === 'DELETE') {
      await ctx.credentials.modifyRecord(MONID_RECORD, () => monidRecord(''))
      return { ...(await cross.status(true)), platforms: CROSS_PLATFORMS }
    }
    const body = await readJson(request).catch(() => ({}))
    const key = typeof body?.key === 'string' ? body.key.trim() : ''
    if (!/^[A-Za-z0-9_-]{16,200}$/.test(key)) throw new WorkbenchError('That does not look like a Monid key.', 400, 'CROSS_KEY_INVALID')
    /** Rejected keys are never written, so the settings badge cannot lie about being configured. */
    await cross.verify(key)
    await ctx.credentials.modifyRecord(MONID_RECORD, () => monidRecord(key))
    /** The status cache would otherwise still report the old key for 30s. */
    return { ...(await cross.status(true)), platforms: CROSS_PLATFORMS, saved: true }
  })

  route('/cross', ['GET'], async (request, params) => {
    const platforms = String(params.get('platforms') || '').split(',').map(item => item.trim()).filter(item => CROSS_PLATFORMS.includes(item))
    const limit = Number(params.get('limit'))
    const subreddits = String(params.get('subreddits') || '').split(/[,，\s]+/).map(item => item.trim()).filter(Boolean).slice(0, 3)
    return cross.search({
      query: params.get('q') || '',
      platforms: platforms.length ? platforms : CROSS_PLATFORMS,
      subreddits,
      limit: Number.isInteger(limit) && limit > 0 ? Math.min(MAX_ITEMS, limit) : MAX_ITEMS
    })
  })

  route('/settings', ['POST'], async request => {
    const patch = settingsPatch(await readJson(request))
    const state = await store.update(draft => { Object.assign(draft.settings, patch) })
    return { settings: { ...state.settings, downloadDir: state.settings.downloadDir || defaultDownloadDir(network.home) } }
  })

  route('/summaries', ['POST', 'DELETE'], async request => {
    const body = await readJson(request)
    const ids = bvids(body?.bvids)
    if (request.method === 'DELETE') {
      summaries.cancel(ids)
      return { jobs: summaries.status() }
    }
    const state = await store.read()
    const missing = ids.filter(bvid => !state.videos[bvid])
    if (missing.length) throw new WorkbenchError('Some videos are no longer on the board.', 404, 'VIDEO_NOT_FOUND')
    summaries.request(ids)
    return { jobs: summaries.status() }
  })

  route('/downloads', ['GET', 'POST', 'DELETE'], async request => {
    if (request.method === 'GET') return { downloads: downloads.list(await store.read()), tools: await tools() }
    if (request.method === 'DELETE') {
      await downloads.clear()
      return { downloads: downloads.list(await store.read()) }
    }
    const ids = bvids((await readJson(request))?.bvids)
    await downloads.enqueue(ids)
    return { downloads: downloads.list(await store.read()) }
  })

  route('/downloads/action', ['POST'], async request => {
    const body = await readJson(request)
    const id = typeof body?.id === 'string' ? body.id : null
    if (!id) throw new WorkbenchError('A download id is required.', 400, 'DOWNLOAD_NOT_FOUND')
    if (body.action === 'cancel') await downloads.cancel(id)
    else if (body.action === 'retry') await downloads.retry(id)
    else if (body.action === 'reveal') await downloads.reveal(id)
    else throw new WorkbenchError('Unknown download action.', 404, 'NOT_FOUND')
    return { downloads: downloads.list(await store.read()) }
  })

  route('/inspirations', ['GET', 'POST'], async request => {
    if (request.method === 'GET') return { items: inspirations.list(await store.read()) }
    return inspirations.add(await readJson(request, 512 * 1024))
  })

  route('/inspirations/action', ['POST'], async request => {
    const body = await readJson(request)
    const id = typeof body?.id === 'string' ? body.id : null
    if (!id) throw new WorkbenchError('An inspiration id is required.', 400, 'INSPIRATION_NOT_FOUND')
    if (body.action === 'retry') await inspirations.retry(id)
    else if (body.action === 'cancel') await inspirations.cancel(id)
    else if (body.action === 'delete') await inspirations.remove(id)
    else if (body.action === 'reveal') await inspirations.reveal(id)
    else throw new WorkbenchError('Unknown inspiration action.', 404, 'NOT_FOUND')
    return { items: inspirations.list(await store.read()) }
  })

  route('/x/sync', ['GET'], async () => xSync.view())

  route('/x/sync/start', ['POST'], async request => xSync.start(await readJson(request)))

  route('/x/sync/cancel', ['POST'], async () => xSync.cancel())

  route('/deps/install', ['GET', 'POST'], async (request, params) => {
    if (request.method === 'GET') return { install: await dependencies.status(params.get('name') || 'gallery-dl') }
    const body = await readJson(request)
    return { install: await dependencies.start(body?.name || 'gallery-dl') }
  })

  route('/x/import', ['POST'], async request => {
    const body = await readJson(request)
    const picked = await xSync.pick(body?.ids)
    const reply = await inspirations.add({ urls: picked.map(item => item.url) })
    await xSync.markImported(picked.map(item => item.id))
    return { ...reply, x: await xSync.view() }
  })

  route('/x/dismiss', ['POST'], async request => {
    const body = await readJson(request)
    return xSync.dismiss(body?.ids)
  })

  route('/x/restore', ['POST'], async request => {
    const body = await readJson(request)
    return xSync.restore(body?.ids)
  })

  route('/renders', ['GET', 'POST'], async request => {
    if (request.method === 'GET') return { renders: await renders.list() }
    await renders.enqueue(await readJson(request))
    return { renders: await renders.list() }
  })

  route('/plans', ['GET', 'POST'], async request => {
    if (request.method === 'GET') return plans.list()
    return plans.create(await readJson(request))
  })

  route('/plans/update', ['POST'], async request => plans.update(await readJson(request)))

  route('/plans/delete', ['POST'], async request => plans.remove(await readJson(request)))

  route('/plans/render', ['POST'], async request => plans.render(await readJson(request)))

  route('/plans/from-breakdown', ['POST'], async request => plans.fromBreakdown(await readJson(request)))

  route('/projects', ['GET', 'POST'], async request => {
    if (request.method === 'GET') return projects.list()
    return projects.create(await readJson(request))
  })

  route('/projects/update', ['POST'], async request => projects.update(await readJson(request)))

  route('/projects/delete', ['POST'], async request => {
    const body = await readJson(request)
    if (typeof body?.id !== 'string') throw new WorkbenchError('A project id is required.', 400, 'PROJECT_INVALID')
    const state = await store.update(draft => {
      if (!draft.projects.some(project => project.id === body.id)) throw new WorkbenchError('The project no longer exists.', 404, 'PROJECT_NOT_FOUND')
      draft.projects = draft.projects.filter(project => project.id !== body.id)
      if (draft.activeProject === body.id) draft.activeProject = null
    })
    return { projects: (await projects.list(state)).projects, activeProject: state.activeProject }
  })

  route('/projects/active', ['POST'], async request => {
    const body = await readJson(request)
    if (body?.id !== null && typeof body?.id !== 'string') throw new WorkbenchError('A project id is required.', 400, 'PROJECT_INVALID')
    const state = await store.update(draft => {
      if (body.id !== null && !draft.projects.some(project => project.id === body.id)) throw new WorkbenchError('The project no longer exists.', 404, 'PROJECT_NOT_FOUND')
      draft.activeProject = body.id
    })
    return { activeProject: state.activeProject }
  })

  route('/projects/attach', ['POST'], async request => projects.attach(await readJson(request)))

  route('/projects/detach', ['POST'], async request => {
    const body = await readJson(request)
    if (typeof body?.id !== 'string' || typeof body?.downloadId !== 'string') throw new WorkbenchError('Invalid project attachment.', 400, 'PROJECT_INVALID')
    let project
    await store.update(draft => {
      project = draft.projects.find(entry => entry.id === body.id)
      if (!project) throw new WorkbenchError('The project no longer exists.', 404, 'PROJECT_NOT_FOUND')
      project.downloadIds = project.downloadIds.filter(id => id !== body.downloadId)
      project.updatedAt = clock()
    })
    const state = await store.read()
    return { project: projects.viewOf(project, state, `${API_PREFIX}/media`) }
  })

  route('/projects/package', ['POST'], async request => projects.package(await readJson(request), request.signal))

  route('/projects/export', ['POST'], async request => {
    const body = await readJson(request)
    const { state, project } = await projects.find(body?.id)
    if (!project.publish) throw new WorkbenchError('Generate a package first.', 409, 'PROJECT_NEEDS_PACKAGE')
    const render = project.renderIds
      .map(id => state.renders.find(item => item.id === id))
      .filter(item => item?.status === 'done')
      .at(-1)
    if (!render) throw new WorkbenchError('Create a finished render first.', 409, 'PROJECT_NEEDS_RENDER')
    try {
      const found = await (network.tools || tools)()
      const directory = state.settings.downloadDir || defaultDownloadDir(network.home)
      return await buildMaitianProject({ project, render, state, dir: directory, ffprobe: found.ffprobe })
    } catch (error) {
      ctx.logger?.warn?.('video-workbench: Maitian export failed: %s', error?.message || error)
      throw new WorkbenchError('Export is unavailable.', 503, 'EXPORT_UNAVAILABLE')
    }
  })

  route('/projects/publish', ['POST'], async request => projects.publish(await readJson(request)))

  route('/projects/cover', ['GET'], async (request, params) => {
    const id = params.get('id')
    const rawAt = params.get('at')
    if (typeof id !== 'string' || !id || !/^(?:\d+)(?:\.\d{1,2})?$/.test(String(rawAt || ''))) {
      throw new WorkbenchError('Invalid cover request.', 400, 'COVER_INVALID')
    }
    const at = Number(rawAt)
    if (!Number.isFinite(at) || at < 0 || at > 86400) throw new WorkbenchError('Invalid cover request.', 400, 'COVER_INVALID')
    const { state, project } = await projects.find(id)
    const candidates = project.renderIds.map(renderId => state.renders.find(render => render.id === renderId)).filter(render => render?.status === 'done')
    const render = candidates.at(-1)
    if (!render) throw new WorkbenchError('Create a finished render first.', 409, 'PROJECT_NEEDS_RENDER')
    const found = await (network.tools || tools)()
    if (!found.ffmpeg) throw new WorkbenchError('Cover generation is unavailable.', 503, 'COVERS_UNAVAILABLE')
    const directory = state.settings.downloadDir || defaultDownloadDir(network.home)
    const output = coverFile(directory, id, at)
    if (!(await coverReady(output))) {
      try { await buildCover({ file: render.output, at, output, ffmpeg: found.ffmpeg, spawnImpl: network.spawn, signal: request.signal }) }
      catch (error) {
        if (error?.name === 'AbortError') throw error
        throw new WorkbenchError('Cover generation failed.', 503, 'COVERS_UNAVAILABLE')
      }
    }
    await store.update(draft => {
      const target = draft.projects.find(entry => entry.id === id)
      target.publish ||= { links: { youtube: null, tiktok: null }, sources: [], checks: {} }
      target.publish.coverAt = at
      target.publish.coverFile = output
      target.publish.checks = { ...(target.publish.checks || {}), cover: true }
      target.updatedAt = clock()
    })
    return { coverUrl: `${API_PREFIX}/media?kind=cover&id=${encodeURIComponent(id)}&at=${encodeURIComponent(at)}` }
  })

  route('/renders/action', ['POST'], async request => {
    const body = await readJson(request)
    await renders.action({ id: typeof body?.id === 'string' ? body.id : null, action: body?.action })
    return { renders: await renders.list() }
  })

  route('/media', ['GET', 'HEAD'], async (request, params) => media.response(request, params))

  route('/library', ['GET'], async () => library.list())

  route('/library/delete', ['POST'], async request => {
    const body = await readJson(request)
    const result = await library.delete(body)
    return { ...result, library: await library.list() }
  })

  route('/analyze', ['GET'], async (request, params) => ({
    ...(await library.analyze(params.get('downloadId'), params))
  }))

  route('/video', ['GET'], async (request, params) => {
    const bvid = params.get('bvid') || ''
    if (!BVID.test(bvid)) throw new WorkbenchError('Invalid video id.', 400, 'VIDEOS_INVALID')
    const state = await store.read()
    const video = state.videos[bvid]
    if (!video) throw new WorkbenchError('The video is no longer on the board.', 404, 'VIDEO_NOT_FOUND')
    return { video: { ...video, ...videoMetrics(video, (network.clock || Date.now)()) }, fansAge: Number.isFinite(state.fans[video.mid]?.fetchedAt) ? (network.clock || Date.now)() - state.fans[video.mid].fetchedAt : null }
  })

  route('/fans', ['POST'], async request => {
    const bvid = (await readJson(request))?.bvid
    if (typeof bvid !== 'string' || !BVID.test(bvid)) throw new WorkbenchError('Invalid video id.', 400, 'VIDEOS_INVALID')
    const state = await store.read()
    const video = state.videos[bvid]
    if (!video) throw new WorkbenchError('The video is no longer on the board.', 404, 'VIDEO_NOT_FOUND')
    const card = await bili.uploader(video.mid)
    const now = (network.clock || Date.now)()
    await store.update(draft => {
      draft.fans[video.mid] = { ...card, fetchedAt: now }
      if (draft.videos[bvid]) Object.assign(draft.videos[bvid], { fans: card.follower, official: card.official, officialTitle: card.title })
    })
    return { bvid, fans: card.follower, official: card.official }
  })

  route('/accounts', ['GET'], async () => accountView())

  route('/accounts/login/start', ['POST'], async request => {
    const body = await readJson(request)
    return { login: await accounts.startLogin(body?.platform) }
  })

  route('/accounts/login/poll', ['POST'], async request => {
    const body = await readJson(request)
    const result = await accounts.pollLogin(body?.id)
    return result.status === 'done' ? { ...result, accounts: await accountView() } : result
  })

  route('/accounts/login/cancel', ['POST'], async request => {
    const body = await readJson(request).catch(() => ({}))
    if (typeof body?.id === 'string') accounts.cancelLogin(body.id)
    return { ok: true }
  })

  route('/accounts/check', ['POST'], async request => {
    await accounts.check(accountId(await readJson(request)))
    return accountView()
  })

  route('/accounts/activate', ['POST'], async request => {
    await accounts.activate(accountId(await readJson(request)))
    return accountView()
  })

  route('/accounts/remove', ['POST'], async request => {
    await accounts.remove(accountId(await readJson(request)))
    return accountView()
  })

  route('/schedule/run', ['POST'], async () => {
    await schedule.tick()
    return { runner: runner.status() }
  })

  return { store, runner, summaries, downloads, renders, plans, projects, library, schedule, bili, accounts, inspirations, xSync }
}
