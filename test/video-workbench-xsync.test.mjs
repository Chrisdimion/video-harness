import { EventEmitter } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply, Config } from '../packages/dsh-video-workbench/index.js'
import { WorkbenchError } from '../packages/dsh-video-workbench/lib/errors.js'
import { createStore, emptyState, sanitizeXSync } from '../packages/dsh-video-workbench/lib/store.js'
import {
  DEFAULT_THEME, SYNC_LIMITS, createXSync, galleryArgs, matchTheme, normalizeXHandle, parseGalleryOutput,
  resyncTheme, xTargetUrl
} from '../packages/dsh-video-workbench/lib/xsync.js'

const temporary = []
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

async function directory(prefix = 'vwb-xsync-') {
  const path = await mkdtemp(join(tmpdir(), prefix))
  temporary.push(path)
  return path
}

const NOW = Date.UTC(2026, 11, 17, 4)

function memoryStore(initial = emptyState()) {
  let state = structuredClone(initial)
  return {
    get state() { return state },
    read: async () => structuredClone(state),
    update: async mutate => {
      const draft = structuredClone(state)
      await mutate(draft)
      state = draft
      return state
    }
  }
}

function galleryDump(options = {}) {
  const { id = '2128688863250157910', text = '橘猫偷吃被抓包 #橘猫', bio = '每天更新猫咪视频', views = 120000, likes = 8800 } = options
  return JSON.stringify([
    [2, {
      tweet_id: '__ID__', content: text,
      author: { name: 'catdaily', nick: '猫猫日常', description: bio },
      date: '2026-12-04 03:12:28', view_count: views, favorite_count: likes, retweet_count: 130, reply_count: 42
    }],
    [3, `https://video.twimg.com/amplify_video/${id}/vid/avc1/1080x1920/clip.mp4?tag=29`, {
      tweet_id: '__ID__', type: 'video', extension: 'mp4', duration: 12.5, width: 1080, height: 1920, bitrate: 3000000
    }],
    [3, `https://pbs.twimg.com/amplify_video_thumb/${id}/img/preview?format=jpg&name=orig`, {
      tweet_id: '__ID__', type: 'preview', extension: 'jpg', width: 1080, height: 1920
    }],
    [2, { tweet_id: 222, content: '只是一张照片', author: { name: 'photo', nick: '摄影' }, date: '2026-12-03 01:00:00', view_count: 500 }],
    [3, 'https://pbs.twimg.com/media/photo.jpg', { tweet_id: 222, type: 'photo', extension: 'jpg' }],
    [2, { tweet_id: 333, content: '没有媒体的文字帖', author: { name: 'writer', nick: '写手' } }]
  ]).replaceAll('"__ID__"', id)
}

function fakeGallery({ output = galleryDump(), code = 0, stderr = '', hang = false } = {}) {
  const calls = []
  let held = null
  const spawn = (command, args) => {
    calls.push({ command, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.killed = false
    child.kill = () => {
      child.killed = true
      if (hang) setTimeout(() => child.emit('close', null), 1)
    }
    if (hang) { held = child; return child }
    setTimeout(() => {
      if (output) child.stdout.emit('data', Buffer.from(output))
      if (stderr) child.stderr.emit('data', Buffer.from(stderr))
      child.emit('close', code)
    }, 1)
    return child
  }
  return { spawn, calls, get held() { return held } }
}

const fakeTools = async () => ({ galleryDl: '/fake/bin/gallery-dl' })

function makeService(overrides = {}) {
  const store = overrides.store || memoryStore()
  const fake = overrides.fake || fakeGallery()
  const service = createXSync({
    store, tools: overrides.tools || fakeTools, spawnImpl: fake.spawn, clock: () => NOW,
    logger: { warn() {}, info() {} }, ...overrides.options
  })
  return { service, store, fake }
}

describe('X sync helpers', () => {
  it('normalizes handles from usernames, @mentions and profile URLs', () => {
    expect(normalizeXHandle('@CatDaily')).toBe('CatDaily')
    expect(normalizeXHandle('https://x.com/CatDaily/likes')).toBe('CatDaily')
    expect(normalizeXHandle('x.com/CatDaily')).toBe('CatDaily')
    expect(normalizeXHandle('home')).toBeNull()
    expect(normalizeXHandle('bad handle')).toBeNull()
    expect(normalizeXHandle('this_name_is_too_long')).toBeNull()
  })

  it('matches pet themes with word boundaries and empty themes as all videos', () => {
    expect(matchTheme('橘猫偷吃被抓包 #橘猫', '萌宠')).toEqual({ matched: true, terms: expect.arrayContaining(['橘猫', '猫']) })
    expect(matchTheme('A funny cat jumps over the sofa', '萌宠').matched).toBe(true)
    expect(matchTheme('education and categories', '萌宠').matched).toBe(false)
    expect(matchTheme('city walk and coffee', '萌宠').matched).toBe(false)
    expect(matchTheme('city walk and coffee', '').matched).toBe(true)
    expect(matchTheme('一只柯基翻车了', '柯基').terms).toContain('柯基')
  })

  it('parses gallery-dl JSON into video candidates with metadata and previews', () => {
    const parsed = parseGalleryOutput(galleryDump(), { theme: DEFAULT_THEME, limit: 100 })
    expect(parsed.fetched).toBe(3)
    expect(parsed.videos).toBe(1)
    const item = parsed.candidates[0]
    expect(item).toMatchObject({
      id: '2128688863250157910',
      url: 'https://x.com/i/status/2128688863250157910',
      text: '橘猫偷吃被抓包 #橘猫',
      author: '猫猫日常',
      authorHandle: 'catdaily',
      duration: 12.5,
      width: 1080,
      height: 1920,
      mediaCount: 1,
      themeMatched: true,
      tags: ['橘猫']
    })
    expect(item.metrics).toEqual({ play: 120000, like: 8800, repost: 130, reply: 42 })
    expect(item.thumbnail).toContain('https://pbs.twimg.com/amplify_video_thumb/')
    expect(new Date(item.publishedAt).toISOString()).toBe('2026-12-04T03:12:28.000Z')
    expect(item.themeTerms).toEqual(expect.arrayContaining(['橘猫', '猫']))
  })

  it('keeps missing metrics as null, groups multi-video posts and respects the limit', () => {
    const output = JSON.stringify([
      [2, { tweet_id: 444, content: 'two videos', author: { name: 'clips', nick: 'Clips' }, view_count: 9 }],
      [3, 'https://video.twimg.com/a.mp4', { tweet_id: 444, type: 'video', extension: 'mp4', duration: 5, width: 720, height: 1280, bitrate: 1000 }],
      [3, 'https://video.twimg.com/b.mp4', { tweet_id: 444, type: 'video', extension: 'mp4', duration: 8, width: 1080, height: 1920, bitrate: 2000 }],
      [2, { tweet_id: 555, content: 'second', author: { name: 'clips', nick: 'Clips' } }],
      [3, 'https://video.twimg.com/c.mp4', { tweet_id: 555, type: 'animated_gif', extension: 'mp4', duration: 2, width: 480, height: 480 }]
    ])
    const parsed = parseGalleryOutput(output, { theme: '', limit: 1 })
    expect(parsed.candidates).toHaveLength(1)
    expect(parsed.candidates[0]).toMatchObject({ width: 1080, height: 1920, mediaCount: 2, themeMatched: true })
    expect(parsed.candidates[0].metrics).toEqual({ play: 9, like: null, repost: null, reply: null })
    const all = parseGalleryOutput(output, { theme: '', limit: 10 })
    expect(all.candidates).toHaveLength(2)
    expect(all.candidates[0].thumbnail).toBeNull()
  })

  it('rejects unreadable gallery-dl output', () => {
    expect(() => parseGalleryOutput('not json')).toThrowError(/unreadable metadata/)
    expect(() => parseGalleryOutput('{}')).toThrowError(/unreadable metadata/)
  })

  it('turns gallery-dl abort entries into an explicit timeline error', () => {
    const output = JSON.stringify([[-1, { error: 'AbortExtraction', message: 'Unable to retrieve Tweets from this timeline' }]])
    expect(() => parseGalleryOutput(output)).toThrowError(/Unable to retrieve/)
    try { parseGalleryOutput(output) } catch (error) {
      expect(error.code).toBe('X_TIMELINE_UNAVAILABLE')
    }
  })

  it('rescoring existing candidates updates the theme without downloading anything', () => {
    const [candidate] = parseGalleryOutput(galleryDump(), { theme: '萌宠' }).candidates
    const rescored = resyncTheme([candidate], '旅行')[0]
    expect(rescored.theme).toBe('旅行')
    expect(rescored.themeMatched).toBe(false)
    expect(rescored.themeTerms).toEqual([])
    expect(resyncTheme([rescored], '')[0].themeMatched).toBe(true)
  })

  it('keeps sensitive posts out of automatic theme matches while retaining them as candidates', () => {
    const output = JSON.stringify([
      [2, { tweet_id: 777, content: 'cat dog explicit caption', sensitive: true, author: { name: 'adult' } }],
      [3, 'https://video.twimg.com/a.mp4', { tweet_id: 777, type: 'video', extension: 'mp4', duration: 10 }]
    ])
    const [item] = parseGalleryOutput(output, { theme: '萌宠' }).candidates
    expect(item).toMatchObject({ sensitive: true, themeMatched: false })
    expect(item.themeTerms).toEqual(expect.arrayContaining(['cat', 'dog']))
    expect(resyncTheme([item], '萌宠')[0].themeMatched).toBe(false)
    expect(resyncTheme([item], '')[0].themeMatched).toBe(false)
    expect(sanitizeXSync({ candidates: [{ ...item, id: '777', source: 'likes' }] }).candidates[0].sensitive).toBe(true)
  })

  it('builds metadata-only gallery-dl arguments and target URLs', () => {
    expect(xTargetUrl('likes', '@CatDaily')).toBe('https://x.com/CatDaily/likes')
    expect(xTargetUrl('bookmarks', null)).toBe('https://x.com/i/bookmarks')
    const args = galleryArgs({ url: 'https://x.com/i/bookmarks', browser: 'chrome', limit: 200 })
    expect(args).toEqual(expect.arrayContaining([
      '--simulate', '--dump-json', '--cookies-from-browser', 'chrome',
      '--option', 'extractor.twitter.previews=true', '--post-range', '1-200',
      '--option', 'extractor.twitter.articles=false',
      '--option', 'extractor.twitter.showreplies=false',
      '--option', 'extractor.twitter.showmore=false',
      '--sleep-request', '1', '--sleep-429', '30'
    ]))
    expect(args.at(-1)).toBe('https://x.com/i/bookmarks')
    expect(args).not.toContain('--write-info-json')
  })

  it('sanitizes old or malformed X sync state without treating missing numbers as zero', () => {
    const next = sanitizeXSync({
      handle: '@CatDaily', theme: ' 萌宠 ',
      candidates: [{
        id: '123', source: 'likes', thumbnail: 'javascript:alert(1)', text: ' cat ',
        metrics: { play: 10, like: null, repost: undefined }, addedAt: 1,
        ignoredAt: 5, importedAt: 6, isNew: true
      }, { id: 'bad', source: 'likes' }],
      seen: { likes: ['123', 'bad', '123'], bookmarks: ['456'] }
    })
    expect(next.handle).toBe('CatDaily')
    expect(next.candidates).toHaveLength(1)
    expect(next.candidates[0].metrics).toEqual({ play: 10, like: null, repost: null, reply: null })
    expect(next.candidates[0].thumbnail).toBeNull()
    expect(next.candidates[0]).toMatchObject({ ignoredAt: 5, importedAt: 6, isNew: true })
    expect(next.seen).toEqual({ likes: ['123'], bookmarks: ['456'] })
    expect(emptyState().xSync).toMatchObject({ handle: null, theme: '萌宠', candidates: [] })
  })
})

describe('X sync service', () => {
  it('validates source, handle, limit, browser and gallery-dl before starting', async () => {
    const { service, store } = makeService()
    await expect(service.start({ source: 'likes', handle: 'catdaily', limit: 100 })).rejects.toMatchObject({ code: 'X_BROWSER_REQUIRED' })
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    await expect(service.start({ source: 'likes', handle: 'home', limit: 100 })).rejects.toMatchObject({ code: 'X_HANDLE_INVALID' })
    await expect(service.start({ source: 'nope', handle: 'catdaily', limit: 100 })).rejects.toMatchObject({ code: 'X_SOURCE_INVALID' })
    await expect(service.start({ source: 'bookmarks', limit: 5 })).rejects.toMatchObject({ code: 'X_LIMIT_INVALID' })
    const missing = makeService({ store, tools: async () => ({}) })
    await expect(missing.service.start({ source: 'bookmarks', limit: 100 })).rejects.toMatchObject({ code: 'GALLERYDL_MISSING' })
  })

  it('syncs likes metadata, persists only video candidates and dedupes later runs', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const fake = fakeGallery()
    const { service } = makeService({ store, fake })
    await service.start({ source: 'likes', handle: '@CatDaily', limit: 100, theme: '萌宠' })
    await service.idle()
    expect(fake.calls).toHaveLength(1)
    expect(fake.calls[0]).toMatchObject({ command: '/fake/bin/gallery-dl' })
    expect(fake.calls[0].args).toEqual(expect.arrayContaining([
      '--simulate', '--dump-json', '--cookies-from-browser', 'chrome', '--post-range', '1-100'
    ]))
    expect(fake.calls[0].args.at(-1)).toBe('https://x.com/CatDaily/likes')
    let view = await service.view()
    expect(view).toMatchObject({ handle: 'CatDaily', theme: '萌宠', browser: 'chrome', running: null, available: true })
    expect(view.counts).toMatchObject({ total: 1, matched: 1, pending: 1, pendingMatched: 1, imported: 0, ignored: 0 })
    expect(view.candidates[0]).toMatchObject({ id: '2128688863250157910', source: 'likes', themeMatched: true })
    expect(view.last.likes).toMatchObject({ fetched: 3, videos: 1, added: 1, skipped: 0, error: null })

    await service.start({ source: 'likes', handle: 'CatDaily', limit: 100, theme: '萌宠' })
    await service.idle()
    view = await service.view()
    expect(view.candidates).toHaveLength(1)
    expect(view.last.likes).toMatchObject({ added: 0, skipped: 1 })
  })

  it('syncs bookmarks without a handle and supports dismissing and restoring candidates', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'safari' })
    const { service, fake } = makeService({ store })
    await service.start({ source: 'bookmarks', limit: 50, theme: '' })
    await service.idle()
    expect(fake.calls[0].args.at(-1)).toBe('https://x.com/i/bookmarks')
    const view = await service.view()
    expect(view.candidates[0]).toMatchObject({ source: 'bookmarks', themeMatched: true })
    const picked = await service.pick([view.candidates[0].id])
    expect(picked).toHaveLength(1)
    const dismissed = await service.dismiss([view.candidates[0].id])
    expect(dismissed.candidates).toHaveLength(1)
    expect(dismissed.candidates[0].status).toBe('ignored')
    expect(dismissed.counts).toMatchObject({ pending: 0, ignored: 1 })
    await expect(service.pick([view.candidates[0].id])).rejects.toMatchObject({ code: 'X_CANDIDATE_NOT_FOUND' })
    await expect(service.pick([])).rejects.toMatchObject({ code: 'X_SELECTION_EMPTY' })
    const restored = await service.restore([view.candidates[0].id])
    expect(restored.candidates[0].status).toBe('pending')
    expect(await service.pick([view.candidates[0].id])).toHaveLength(1)

    await service.dismiss([view.candidates[0].id])
    await service.start({ source: 'bookmarks', limit: 50, theme: '' })
    await service.idle()
    const after = await service.view()
    expect(after.candidates).toHaveLength(1)
    expect(after.candidates[0]).toMatchObject({ id: view.candidates[0].id, status: 'ignored', isNew: false })
    expect(after.last.bookmarks).toMatchObject({ videos: 1, added: 0, skipped: 1 })
  })

  it('keeps imported candidates across re-syncs and reconciles them with the inspiration library', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const { service } = makeService({ store })
    await service.start({ source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' })
    await service.idle()
    const id = (await service.view()).candidates[0].id
    await store.update(draft => {
      draft.inspirations.push({ id: 'i1', url: `https://x.com/i/status/${id}`, platform: 'x', status: 'done' })
    })
    let view = await service.markImported([id])
    expect(view.candidates[0]).toMatchObject({ id, status: 'imported', inLibrary: true })
    expect(view.counts).toMatchObject({ total: 1, pending: 0, pendingMatched: 0, imported: 1, ignored: 0 })
    await expect(service.pick([id])).rejects.toMatchObject({ code: 'X_CANDIDATE_NOT_FOUND' })

    await service.start({ source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' })
    await service.idle()
    view = await service.view()
    expect(view.candidates).toHaveLength(1)
    expect(view.candidates[0]).toMatchObject({ id, status: 'imported', isNew: false })
    expect(view.counts.pending).toBe(0)
    expect(view.last.likes).toMatchObject({ videos: 1, added: 0, skipped: 1 })

    await store.update(draft => { draft.inspirations = [] })
    view = await service.view()
    expect(view.candidates[0]).toMatchObject({ status: 'pending', inLibrary: false })
    expect(await service.pick([id])).toHaveLength(1)
  })

  it('re-adds previously seen videos when legacy state has no candidates left', async () => {
    const store = memoryStore()
    await store.update(draft => {
      draft.settings.browserCookies = 'chrome'
      draft.xSync.seen.likes = ['2128688863250157910']
      draft.xSync.last.likes = { at: NOW - 1000, fetched: 100, videos: 1, added: 0, skipped: 1, error: null, message: null, cancelled: false }
    })
    const { service } = makeService({ store })
    expect((await service.view()).candidates).toEqual([])
    await service.start({ source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' })
    await service.idle()
    const view = await service.view()
    expect(view.candidates).toHaveLength(1)
    expect(view.candidates[0]).toMatchObject({ id: '2128688863250157910', status: 'pending', isNew: false })
    expect(view.last.likes).toMatchObject({ videos: 1, added: 1, skipped: 1 })
  })

  it('counts candidates by source and status', async () => {
    const store = memoryStore()
    await store.update(draft => {
      draft.xSync.candidates = [
        { id: '1', url: 'https://x.com/i/status/1', source: 'likes', themeMatched: true },
        { id: '2', url: 'https://x.com/i/status/2', source: 'likes', themeMatched: false, ignoredAt: 5 },
        { id: '3', url: 'https://x.com/i/status/3', source: 'bookmarks', themeMatched: true }
      ]
      draft.inspirations.push({ id: 'i3', url: 'https://x.com/i/status/3', platform: 'x', status: 'done' })
    })
    const { service } = makeService({ store })
    const view = await service.view()
    expect(view.counts).toMatchObject({
      total: 3, matched: 2, pending: 1, pendingMatched: 1, imported: 1, ignored: 1,
      bySource: {
        likes: { total: 2, matched: 1, pending: 1, pendingMatched: 1, imported: 0, ignored: 1 },
        bookmarks: { total: 1, matched: 1, pending: 0, pendingMatched: 0, imported: 1, ignored: 0 }
      }
    })
  })

  it('maps login and rate-limit failures while preserving earlier candidates', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const ok = fakeGallery()
    const first = makeService({ store, fake: ok })
    await first.service.start({ source: 'likes', handle: 'catdaily', limit: 100 })
    await first.service.idle()

    const auth = makeService({ store, fake: fakeGallery({ output: '', code: 1, stderr: '401 Unauthorized: cookies expired' }) })
    await auth.service.start({ source: 'likes', handle: 'catdaily', limit: 100 })
    await auth.service.idle()
    let view = await auth.service.view()
    expect(view.last.likes).toMatchObject({ error: 'X_AUTH_REQUIRED', added: 0 })
    expect(view.candidates).toHaveLength(1)

    const limited = makeService({ store, fake: fakeGallery({ output: '', code: 1, stderr: '429 Too Many Requests' }) })
    await limited.service.start({ source: 'likes', handle: 'catdaily', limit: 100 })
    await limited.service.idle()
    view = await limited.service.view()
    expect(view.last.likes).toMatchObject({ error: 'X_RATE_LIMITED' })
  })

  it('cancels a running sync and records the cancellation', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const fake = fakeGallery({ hang: true })
    const { service } = makeService({ store, fake })
    await service.start({ source: 'likes', handle: 'catdaily', limit: 100 })
    expect((await service.view()).running).toMatchObject({ source: 'likes' })
    await service.cancel()
    await service.idle()
    expect(fake.held.killed).toBe(true)
    expect((await service.view()).last.likes).toMatchObject({ cancelled: true, error: 'X_SYNC_CANCELLED' })
  })

  it('aborts a timed-out gallery-dl run without hanging the queue', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const fake = fakeGallery({ hang: true })
    const { service } = makeService({ store, fake, options: { timeoutMs: 10 } })
    await service.start({ source: 'bookmarks', limit: 50 })
    await service.idle()
    expect((await service.view()).last.bookmarks).toMatchObject({ error: 'X_SYNC_TIMEOUT' })
  })

  it('updates theme matching for existing candidates when the theme changes', async () => {
    const store = memoryStore()
    await store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const { service } = makeService({ store })
    await service.start({ source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' })
    await service.idle()
    expect((await service.view()).counts).toMatchObject({ total: 1, matched: 1 })
    await service.start({ source: 'likes', handle: 'catdaily', limit: 100, theme: '旅行' })
    await service.idle()
    expect((await service.view()).counts).toMatchObject({ total: 1, matched: 0, pendingMatched: 0 })
  })
})

function fakeModel() {
  const llm = {
    prepareCall: async () => ({
      config: { provider: 'p', model: 'm' }, inputModalities: ['text'],
      stream: async function* () {
        yield {
          type: 'text-delta', index: 0, text: JSON.stringify({
            pet: '猫', genre: '反差搞笑', tags: ['橘猫'], summary: '橘猫偷吃被抓包。', hook: '', funnyPoints: [], idea: ''
          })
        }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
    })
  }
  return { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) }, logger: { warn() {} } }
}

function pipelineSpawn(control = {}) {
  let downloads = 0
  return (command, args) => {
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.killed = false
    child.kill = () => { child.killed = true; setTimeout(() => child.emit('close', null), 1) }
    const name = basename(command)
    setTimeout(() => {
      if (name === 'gallery-dl') {
        child.stdout.emit('data', Buffer.from(control.gallery || galleryDump()))
        child.emit('close', 0)
        return
      }
      if (name === 'yt-dlp') {
        downloads++
        const dir = args[args.indexOf('-P') + 1]
        const output = join(dir, `cat-${downloads}.mp4`)
        mkdirSync(dir, { recursive: true })
        writeFileSync(output, 'fake-video-bytes')
        child.stdout.emit('data', Buffer.from(`VWB_FILE ${output}\n`))
        child.stdout.emit('data', Buffer.from(`VWB_META ${JSON.stringify({
          title: '橘猫偷吃被抓包', uploader: '猫猫日常', duration: 12.5, width: 720, height: 1280,
          description: '橘猫跳上桌偷吃。', view_count: 120000, like_count: 8800, comment_count: 42, repost_count: 130
        })}\n`))
        child.emit('close', 0)
        return
      }
      if (name === 'ffprobe') {
        child.stdout.emit('data', Buffer.from(JSON.stringify({
          streams: [{ codec_type: 'video', width: 720, height: 1280, avg_frame_rate: '30/1' }],
          format: { duration: '12.5' }
        })))
        child.emit('close', 0)
        return
      }
      if (name === 'ffmpeg') {
        const output = args.at(-1)
        if (args.includes('-filter_complex')) { mkdirSync(dirname(output), { recursive: true }); writeFileSync(output, 'fake-jpeg') }
        child.emit('close', 0)
        return
      }
      child.emit('close', 0)
    }, 1)
    return child
  }
}

function pluginServer(network = {}) {
  return directory('vwb-xserver-').then(root => {
    const routes = new Map()
    const model = fakeModel()
    const instance = apply({
      connection: { fetch: { register: route => routes.set(route.path, route) } },
      logger: { warn() {}, info() {} }, credentials: { readRecord: async () => null, modifyRecord: async (key, fn) => fn(null) },
      llm: model.llm, agentDefaultModel: model.agentDefaultModel,
      attachments: { saveImages: async inputs => inputs.map((_, index) => ({ attachmentId: `a${index}` })) }
    }, Config({ root }), {
      clock: () => NOW, pause: async () => {}, home: join(root, 'home'), platform: 'darwin',
      whisper: async () => ({ cli: null, model: null }),
      transcribe: async () => ({ lines: [], model: 'fake' }),
      frames: () => async () => ({ frames: [], scenes: 0 }),
      tools: async () => ({ ytDlp: '/fake/bin/yt-dlp', ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin', galleryDl: '/fake/bin/gallery-dl' }),
      spawn: pipelineSpawn(), ...network
    })
    const call = async (path, { method = 'GET', body } = {}) => {
      const route = routes.get(`/api/video-workbench${path}`)
      if (!route) throw new Error(`no route ${path}`)
      const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${path}`, {
        method, headers: body === undefined ? {} : { 'content-type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      }))
      return { status: response.status, body: await response.json() }
    }
    return { root, call, instance }
  })
}

describe('X sync routes', () => {
  it('syncs X metadata, imports picked videos into inspirations, and keeps them as imported candidates', async () => {
    const server = await pluginServer()
    await server.instance.store.update(draft => { draft.settings.browserCookies = 'chrome' })
    const started = await server.call('/x/sync/start', { method: 'POST', body: { source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' } })
    expect(started.status).toBe(200)
    await server.instance.xSync.idle()
    const synced = await server.call('/x/sync')
    expect(synced.body.candidates).toHaveLength(1)
    expect(synced.body.candidates[0].id).toBe('2128688863250157910')
    const imported = await server.call('/x/import', { method: 'POST', body: { ids: ['2128688863250157910'] } })
    expect(imported.status).toBe(200)
    expect(imported.body.added).toBe(1)
    expect(imported.body.x.candidates).toHaveLength(1)
    expect(imported.body.x.candidates[0]).toMatchObject({ id: '2128688863250157910', status: 'imported' })
    expect(imported.body.x.counts).toMatchObject({ pending: 0, imported: 1 })
    const dismissed = await server.call('/x/dismiss', { method: 'POST', body: { ids: [] } })
    expect(dismissed.status).toBe(400)
    expect(dismissed.body.error.code).toBe('X_SELECTION_EMPTY')
    await vi.waitFor(async () => {
      const list = await server.call('/inspirations')
      expect(list.body.items[0].status).toBe('done')
    })
    const list = await server.call('/inspirations')
    expect(list.body.items[0]).toMatchObject({ platform: 'x', url: 'https://x.com/i/status/2128688863250157910', status: 'done' })
    expect(list.body.items[0].analysis.summary).toContain('橘猫')
  })

  it('dismisses and restores candidates through the API without losing them on re-sync', async () => {
    const server = await pluginServer()
    await server.instance.store.update(draft => { draft.settings.browserCookies = 'chrome' })
    await server.call('/x/sync/start', { method: 'POST', body: { source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' } })
    await server.instance.xSync.idle()
    const id = '2128688863250157910'
    const ignored = await server.call('/x/dismiss', { method: 'POST', body: { ids: [id] } })
    expect(ignored.status).toBe(200)
    expect(ignored.body.candidates[0]).toMatchObject({ id, status: 'ignored' })
    const restored = await server.call('/x/restore', { method: 'POST', body: { ids: [id] } })
    expect(restored.status).toBe(200)
    expect(restored.body.candidates[0]).toMatchObject({ id, status: 'pending' })
    await server.call('/x/sync/start', { method: 'POST', body: { source: 'likes', handle: 'catdaily', limit: 100, theme: '萌宠' } })
    await server.instance.xSync.idle()
    const synced = await server.call('/x/sync')
    expect(synced.body.candidates).toHaveLength(1)
    expect(synced.body.candidates[0].status).toBe('pending')
  })
})
