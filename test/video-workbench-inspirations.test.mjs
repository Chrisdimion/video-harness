import { EventEmitter } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply, Config } from '../packages/dsh-video-workbench/index.js'
import { WorkbenchError } from '../packages/dsh-video-workbench/lib/errors.js'
import { createStore, emptyState } from '../packages/dsh-video-workbench/lib/store.js'
import {
  FRAME_SAMPLES, GENRES, IMPORT_LIMIT, PETS, SYSTEM, buildInspirationCover, coverAt, createInspirations,
  extractLinks, generateInspiration, inspirationArgs, inspirationCoverArgs, normalizeLink, parseInspiration, platformOf, probeVideo
} from '../packages/dsh-video-workbench/lib/inspirations.js'
import { whisperArgs } from '../packages/dsh-video-workbench/lib/asr.js'

const temporary = []
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

async function directory(prefix = 'vwb-insp-') {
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

const defaultMeta = {
  title: '橘猫偷吃被抓包', uploader: '猫猫日常', duration: 12.5, width: 720, height: 1280,
  description: '橘猫跳上桌偷吃，被主人抓个正着。', view_count: 1200000, like_count: 88000, comment_count: 420, repost_count: 130
}

function fakePipeline(control = {}) {
  const calls = []
  let downloads = 0
  let held = null
  const spawn = (command, args) => {
    calls.push({ command, args })
    const child = new EventEmitter()
    child.stdout = new EventEmitter()
    child.stderr = new EventEmitter()
    child.killed = false
    child.kill = () => { child.killed = true; setTimeout(() => child.emit('close', null), 1) }
    const name = basename(command)
    setTimeout(() => {
      if (name === 'yt-dlp') {
        downloads++
        if (control.hangDownload && downloads === control.hangDownload) { held = child; return }
        if (control.failDownload && downloads === control.failDownload) {
          child.stderr.emit('data', Buffer.from('ERROR: This video is not available\n'))
          child.emit('close', 1)
          return
        }
        const dir = args[args.indexOf('-P') + 1]
        const output = join(dir, `cat-${downloads}.mp4`)
        mkdirSync(dir, { recursive: true })
        writeFileSync(output, 'fake-video-bytes')
        child.stdout.emit('data', Buffer.from('VWB_PROGRESS  45.0%\n'))
        child.stdout.emit('data', Buffer.from(`VWB_FILE ${output}\n`))
        child.stdout.emit('data', Buffer.from(`VWB_META ${JSON.stringify(control.meta || defaultMeta)}\n`))
        child.stdout.emit('data', Buffer.from('VWB_PROGRESS 100.0%\n'))
        child.emit('close', 0)
        return
      }
      if (name === 'ffprobe') {
        if (control.failProbe) { child.emit('close', 1); return }
        child.stdout.emit('data', Buffer.from(JSON.stringify({
          streams: [{ codec_type: 'video', width: 720, height: 1280, avg_frame_rate: '30/1' }],
          format: { duration: '12.5' }
        })))
        child.emit('close', 0)
        return
      }
      if (name === 'ffmpeg') {
        if (args.includes('-filter_complex')) {
          const output = args.at(-1)
          if (control.failCover) { child.emit('close', 1); return }
          mkdirSync(dirname(output), { recursive: true })
          writeFileSync(output, 'fake-jpeg')
        }
        child.emit('close', 0)
        return
      }
      child.emit('close', 0)
    }, 1)
    return child
  }
  return { spawn, calls, get downloads() { return downloads }, get held() { return held } }
}

function fakeModel({ inputModalities = ['text', 'image'], output, fail = false } = {}) {
  const requests = []
  const answer = output ?? JSON.stringify({
    pet: '猫', genre: '反差搞笑', tags: ['橘猫', '偷吃', '抓包'],
    summary: '橘猫偷吃被主人抓个正着，立刻装无辜。',
    hook: '先给猫一个偷吃特写',
    funnyPoints: [
      { t: '00:03', moment: '猫正啃鸡腿', why: '偷吃行为被当场发现', craft: '先给特写再切主人视角' },
      { t: '00:08', moment: '猫瞬间定住装无辜', why: '反应与吃货本能反差', craft: '用定格放大表情' }
    ],
    idea: '让猫以为主人没看见，其实全程被拍下'
  })
  const llm = {
    prepareCall: async (_options, _signal, adjust) => {
      const controls = adjust({ maxTokens: 1024 }, { reasoning: { efforts: [{ id: 'medium' }] }, defaultMaxTokens: 8192 })
      return {
        config: { provider: 'p', model: 'm', ...controls }, inputModalities,
        stream: async function* (request) {
          requests.push(request)
          if (fail) throw new Error('model exploded')
          yield { type: 'text-delta', index: 0, text: answer }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      }
    }
  }
  return { requests, ctx: { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) }, logger: { warn() {} } } }
}

const fakeTools = async () => ({ ytDlp: '/fake/bin/yt-dlp', ffmpeg: '/fake/bin/ffmpeg', ffprobe: '/fake/bin/ffprobe', ffmpegDir: '/fake/bin' })
const fakeWhisper = async () => ({ cli: '/fake/bin/whisper-cli', model: '/fake/model.bin' })
const fakeTranscribe = async () => ({ lines: [{ from: 0, to: 3, content: '橘猫又偷吃了' }], model: 'fake-whisper' })
const fakeFrames = () => () => async () => ({ frames: [{ t: 3, data: new Uint8Array([1, 2, 3]), mediaType: 'image/jpeg' }], scenes: 2 })
const fakeAttachments = () => {
  const saved = []
  return {
    saved,
    saveImages: async inputs => {
      saved.push(...inputs)
      return inputs.map((_, index) => ({ attachmentId: `a${index}`, mediaType: 'image/jpeg', bytes: 3, width: 1, height: 1 }))
    }
  }
}

function makeService(overrides = {}) {
  const store = overrides.store || memoryStore()
  const fake = overrides.fake || fakePipeline()
  const model = overrides.model || fakeModel()
  const attachments = overrides.attachments || fakeAttachments()
  const ctx = { ...model.ctx, attachments, ...(overrides.ctx || {}) }
  const service = createInspirations({
    ctx, store, tools: overrides.tools || fakeTools, spawnImpl: fake.spawn, clock: () => NOW,
    home: overrides.home || '/tmp/home', platform: 'darwin', whisper: fakeWhisper,
    settings: async () => ({ downloadDir: overrides.downloadDir || '/tmp/videos-workbench' }),
    transcribe: overrides.transcribe === undefined ? fakeTranscribe : overrides.transcribe,
    frames: overrides.frames || fakeFrames(),
    generate: overrides.generate || ((c, evidence, signal, options) => generateInspiration(c, evidence, signal, options)),
    ...overrides.options
  })
  return { service, store, fake, model, attachments, ctx }
}

describe('inspiration links', () => {
  it('recognizes supported platforms and rejects unrelated hosts', () => {
    expect(platformOf('https://x.com/a/status/1')).toBe('x')
    expect(platformOf('https://mobile.twitter.com/a/status/1')).toBe('x')
    expect(platformOf('https://v.douyin.com/abc/')).toBe('douyin')
    expect(platformOf('https://www.xiaohongshu.com/explore/1')).toBe('xiaohongshu')
    expect(platformOf('https://example.com/video/1')).toBeNull()
    expect(platformOf('javascript:alert(1)')).toBeNull()
  })

  it('normalizes X, Bilibili and YouTube links to one canonical form', () => {
    expect(normalizeLink('https://twitter.com/cat/status/123?s=20&t=abc')).toEqual({ url: 'https://x.com/i/status/123', platform: 'x', key: 'x:123' })
    expect(normalizeLink('x.com/cat/status/123/photo/1')).toEqual({ url: 'https://x.com/i/status/123', platform: 'x', key: 'x:123' })
    expect(normalizeLink('https://www.bilibili.com/video/BV1xx411c7mD/?spm_id_from=333&p=2')).toEqual({
      url: 'https://www.bilibili.com/video/BV1xx411c7mD?p=2', platform: 'bilibili', key: 'bili:BV1xx411c7mD?p=2'
    })
    expect(normalizeLink('https://b23.tv/abcDEF')).toEqual({ url: 'https://b23.tv/abcDEF', platform: 'bilibili', key: 'url:https://b23.tv/abcDEF' })
    expect(normalizeLink('https://youtu.be/abcDEF12345?t=10')).toEqual({ url: 'https://www.youtube.com/watch?v=abcDEF12345', platform: 'youtube', key: 'yt:abcDEF12345' })
    expect(normalizeLink('https://www.youtube.com/shorts/abcDEF12345?feature=share')).toEqual({ url: 'https://www.youtube.com/watch?v=abcDEF12345', platform: 'youtube', key: 'yt:abcDEF12345' })
    expect(normalizeLink('https://x.com/cat')).toBeNull()
    expect(normalizeLink('https://www.bilibili.com/read/cv123')).toBeNull()
    expect(normalizeLink('https://evil.example.com/video/1')).toBeNull()
  })

  it('extracts links from bookmark exports while skipping media URLs and duplicates', () => {
    const text = JSON.stringify([
      { url: 'https://x.com/cat/status/111?s=20', media: 'https://pbs.twimg.com/media/abc.jpg' },
      { url: 'https://twitter.com/cat/status/111' },
      { url: 'https://x.com/dog/status/222', note: 'see https://www.youtube.com/shorts/abcDEF12345' },
      { url: 'https://example.com/not-video' }
    ])
    const links = extractLinks(text)
    expect(links.map(link => link.key)).toEqual(['x:111', 'x:222', 'yt:abcDEF12345'])
    expect(extractLinks('nothing here')).toEqual([])
    expect(extractLinks('')).toEqual([])
  })
})

describe('inspiration output parsing', () => {
  it('parses fenced JSON and normalizes categories, tags and timestamps', () => {
    const parsed = parseInspiration('```json\n' + JSON.stringify({
      pet: '狗', genre: '意外翻车', tags: [' 柯基 ', '柯基', '', '翻车'],
      summary: '  柯基跳上沙发失败  ', hook: '起跳前信心满满',
      funnyPoints: [
        { t: '00:05', moment: '柯基跳到一半掉下来', why: '预期落空', craft: '先拍起跳再拍落地' },
        { t: '99:00', moment: '超时时间码', why: '越界', craft: '' },
        { moment: '' },
        { t: 'bad', moment: '没有有效时间码', why: '', craft: '' }
      ],
      idea: '让猫在旁边看狗出糗'
    }, null, 2) + '\n```', { duration: 20 })
    expect(parsed).toMatchObject({ pet: '狗', genre: '意外翻车', summary: '柯基跳上沙发失败', hook: '起跳前信心满满', idea: '让猫在旁边看狗出糗' })
    expect(parsed.tags).toEqual(['柯基', '翻车'])
    expect(parsed.funnyPoints).toHaveLength(3)
    expect(parsed.funnyPoints[0]).toEqual({ t: '00:05', moment: '柯基跳到一半掉下来', why: '预期落空', craft: '先拍起跳再拍落地' })
    expect(parsed.funnyPoints[1].t).toBe('')
    expect(parsed.funnyPoints[2]).toEqual({ t: '', moment: '没有有效时间码', why: '', craft: '' })
  })

  it('falls back on unknown enums and rejects unusable output', () => {
    const parsed = parseInspiration(JSON.stringify({ pet: '恐龙', genre: '未知类别', summary: '一段视频', tags: 'oops' }))
    expect(parsed.pet).toBe('未知')
    expect(parsed.genre).toBe('其他')
    expect(parsed.tags).toEqual([])
    expect(parsed.funnyPoints).toEqual([])
    expect(() => parseInspiration('not json')).toThrowError(/usable inspiration/)
    expect(() => parseInspiration(JSON.stringify({ summary: '', funnyPoints: [] }))).toThrowError(/usable inspiration/)
  })

  it('keeps the model categories constrained to the documented sets', () => {
    expect(PETS).toContain('猫')
    expect(GENRES).toContain('反差搞笑')
    expect(SYSTEM).toContain('funnyPoints')
    expect(SYSTEM).toContain('1–4')
  })
})

describe('inspiration download helpers', () => {
  it('builds yt-dlp arguments for a generic link and prefers the account cookie jar', () => {
    const args = inspirationArgs({ url: 'https://x.com/i/status/1', directory: '/videos/灵感', ffmpegDir: '/bin', browserCookies: 'chrome', cookieFile: '/tmp/jar.txt' })
    expect(args.at(-1)).toBe('https://x.com/i/status/1')
    expect(args).toEqual(expect.arrayContaining(['--no-playlist', '-f', 'bv*+ba/b', '--merge-output-format', 'mp4', '-P', '/videos/灵感']))
    expect(args).toEqual(expect.arrayContaining(['--print', 'after_move:VWB_FILE %(filepath)s', '--print', 'after_move:VWB_META %()j']))
    expect(args).toEqual(expect.arrayContaining(['--cookies', '/tmp/jar.txt']))
    expect(args).not.toContain('--cookies-from-browser')
    const fresh = inspirationArgs({ url: 'https://x.com/i/status/1', directory: '/videos', ffmpegDir: '/bin', browserCookies: 'chrome' })
    expect(fresh).toEqual(expect.arrayContaining(['--cookies-from-browser', 'chrome']))
    const guest = inspirationArgs({ url: 'https://x.com/i/status/1', directory: '/videos', ffmpegDir: '/bin', browserCookies: 'none' })
    expect(guest).not.toContain('--cookies-from-browser')
    expect(guest).not.toContain('--cookies')
  })

  it('keeps vertical covers readable on a 16:9 card and picks a safe timestamp', () => {
    const args = inspirationCoverArgs({ file: '/a.mp4', at: 1.5, output: '/out.jpg' })
    expect(args[args.indexOf('-filter_complex') + 1]).toContain('640:360')
    expect(args).toEqual(expect.arrayContaining(['-frames:v', '1', '/out.jpg']))
    expect(coverAt(12)).toBeCloseTo(1.44, 2)
    expect(coverAt(null)).toBe(0.5)
    expect(coverAt(0.2)).toBeCloseTo(0.1)
  })

  it('passes the auto language through to whisper without a Chinese prompt', () => {
    const auto = whisperArgs({ model: '/m.bin', wav: '/a.wav', output: '/o', language: 'auto', prompt: null })
    expect(auto[auto.indexOf('-l') + 1]).toBe('auto')
    expect(auto).not.toContain('--prompt')
    expect(whisperArgs({ model: '/m.bin', wav: '/a.wav', output: '/o' })).toEqual(expect.arrayContaining(['-l', 'zh', '--prompt']))
  })
})

describe('inspiration service', () => {
  it('downloads, transcribes, analyzes with frames and persists the result', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const { service, store, fake, model, attachments } = makeService({ downloadDir })
    const added = await service.add({ text: '看看这个 https://x.com/cat/status/123?s=20' })
    expect(added.added).toBe(1)
    expect(added.skipped).toBe(0)
    expect(added.items[0]).toMatchObject({ url: 'https://x.com/i/status/123', platform: 'x', status: 'queued' })
    await service.idle()
    const item = store.state.inspirations[0]
    expect(item.status).toBe('done')
    expect(item).toMatchObject({
      title: '橘猫偷吃被抓包', author: '猫猫日常', duration: 12.5, width: 720, height: 1280, size: 16
    })
    expect(item.file).toBe(join(downloadDir, '灵感', 'cat-1.mp4'))
    expect(item.cover).toBe(join(downloadDir, '灵感', '封面', `${item.id}.jpg`))
    expect(item.metrics).toEqual({ play: 1200000, like: 88000, comment: 420, share: 130 })
    expect(item.analysis).toMatchObject({
      pet: '猫', genre: '反差搞笑', summary: '橘猫偷吃被主人抓个正着，立刻装无辜。',
      basis: ['meta', 'asr', 'frames'], model: 'm', asr: { status: 'done', model: 'fake-whisper' }
    })
    expect(item.analysis.frames).toMatchObject({ status: 'done', count: 1 })
    expect(item.analysis.funnyPoints[0]).toMatchObject({ t: '00:03', moment: '猫正啃鸡腿' })
    const call = fake.calls.find(entry => entry.command.endsWith('yt-dlp'))
    expect(call.args).toEqual(expect.arrayContaining(['--no-playlist', 'bv*+ba/b', '--merge-output-format', 'mp4', '-P', join(downloadDir, '灵感')]))
    expect(call.args.at(-1)).toBe('https://x.com/i/status/123')
    const content = model.requests[0].messages[0].content
    expect(content.map(part => part.type)).toEqual(['text', 'text', 'image'])
    expect(content[1].text).toBe('关键帧 00:03')
    const evidence = JSON.parse(content[0].text)
    expect(evidence.video).toMatchObject({ platform: 'x', title: '橘猫偷吃被抓包', url: 'https://x.com/i/status/123' })
    expect(evidence.transcript).toContain('[00:00] 橘猫又偷吃了')
    expect(attachments.saved).toHaveLength(1)
    expect(service.list(store.state)[0]).toMatchObject({ status: 'done', progress: 100, hasFile: true, hasCover: true })
  })

  it('skips duplicates, requeues a failed download on retry and removes owned files', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const fake = fakePipeline({ failDownload: 1 })
    const { service, store } = makeService({ downloadDir, fake })
    const first = await service.add({ urls: ['https://www.bilibili.com/video/BV1xx411c7mD'] })
    expect(first.added).toBe(1)
    await service.idle()
    let item = store.state.inspirations[0]
    expect(item).toMatchObject({ status: 'failed', error: 'DOWNLOAD_FAILED', file: null })
    expect(item.message).toContain('not available')
    const duplicate = await service.add({ text: 'https://www.bilibili.com/video/BV1xx411c7mD?spm_id_from=1' })
    expect(duplicate).toMatchObject({ added: 1, skipped: 0 })
    expect(store.state.inspirations).toHaveLength(1)
    await service.idle()
    item = store.state.inspirations[0]
    expect(item.status).toBe('done')
    const file = item.file
    const cover = item.cover
    expect((await stat(file)).isFile()).toBe(true)
    expect((await stat(cover)).isFile()).toBe(true)
    await service.remove(item.id)
    expect(store.state.inspirations).toEqual([])
    await expect(stat(file)).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(stat(cover)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('keeps the downloaded video when analysis fails and retries without downloading again', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const failing = fakeModel()
    const { service, store, fake } = makeService({ downloadDir, model: failing, generate: async () => { throw new WorkbenchError('Choose a default model first.', 409, 'MODEL_REQUIRED') } })
    await service.add({ text: 'https://x.com/cat/status/555' })
    await service.idle()
    let item = store.state.inspirations[0]
    expect(item).toMatchObject({ status: 'failed', error: 'MODEL_REQUIRED' })
    expect(item.file).toBeTruthy()
    expect((await stat(item.file)).isFile()).toBe(true)
    const downloadsBefore = fake.downloads
    const retried = makeService({
      downloadDir, store, fake,
      generate: (ctx, evidence, signal, options) => generateInspiration(ctx, evidence, signal, options),
      model: failing
    })
    await retried.service.retry(item.id)
    await retried.service.idle()
    item = store.state.inspirations[0]
    expect(item.status).toBe('done')
    expect(item.analysis.summary).toContain('橘猫偷吃')
    expect(fake.downloads).toBe(downloadsBefore)
  })

  it('survives ASR failures and text-only model routes', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const model = fakeModel({ inputModalities: ['text'] })
    const { service, store } = makeService({
      downloadDir, model,
      transcribe: async () => { throw Object.assign(new Error('no speech'), { code: 'ASR_EMPTY' }) },
      generate: (ctx, evidence, signal, options) => generateInspiration(ctx, evidence, signal, options)
    })
    await service.add({ text: 'https://x.com/cat/status/777' })
    await service.idle()
    const item = store.state.inspirations[0]
    expect(item.status).toBe('done')
    expect(item.analysis.asr).toEqual({ status: 'failed', reason: 'ASR_EMPTY' })
    expect(item.analysis.frames).toEqual({ status: 'skipped', reason: 'MODEL_TEXT_ONLY' })
    expect(item.analysis.basis).toEqual(['meta'])
    const content = model.requests[0].messages[0].content
    expect(content.map(part => part.type)).toEqual(['text'])
  })

  it('cancels a running download and a queued item', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const fake = fakePipeline({ hangDownload: 1 })
    const { service, store } = makeService({ downloadDir, fake })
    await service.add({ text: 'https://x.com/cat/status/111 https://x.com/cat/status/222' })
    await vi.waitFor(() => expect(fake.held).toBeTruthy())
    const first = store.state.inspirations.find(item => item.status === 'downloading')
    const second = store.state.inspirations.find(item => item.status === 'queued')
    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
    await service.cancel(second.id)
    await service.cancel(first.id)
    await service.idle()
    expect(store.state.inspirations.map(item => item.status)).toEqual(['cancelled', 'cancelled'])
    expect(fake.held.killed).toBe(true)
  })

  it('marks interrupted jobs failed on recovery and resumes queued ones', async () => {
    const downloadDir = await directory('vwb-insp-media-')
    const file = join(downloadDir, '灵感', 'cat-1.mp4')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, 'fake-video-bytes')
    const initial = emptyState()
    initial.inspirations = [
      { id: 'a', url: 'https://x.com/i/status/1', platform: 'x', status: 'downloading', createdAt: NOW, updatedAt: NOW },
      { id: 'b', url: 'https://x.com/i/status/2', platform: 'x', status: 'queued', file, title: '已下载', createdAt: NOW, updatedAt: NOW }
    ]
    const store = memoryStore(initial)
    const { service } = makeService({ downloadDir, store })
    await service.recover()
    await service.idle()
    const [first, second] = store.state.inspirations
    expect(first).toMatchObject({ status: 'failed', error: 'INSPIRATION_INTERRUPTED' })
    expect(second.status).toBe('done')
    expect(second.analysis).toBeTruthy()
  })

  it('enforces import limits and reports an empty link list', async () => {
    const { service } = makeService()
    await expect(service.add({ text: 'nothing to see' })).rejects.toMatchObject({ code: 'INSPIRATION_NO_LINKS' })
    const many = Array.from({ length: IMPORT_LIMIT + 1 }, (_, index) => `https://x.com/cat/status/${1000 + index}`).join('\n')
    await expect(service.add({ text: many })).rejects.toMatchObject({ code: 'INSPIRATION_TOO_MANY' })
  })
})

describe('inspiration model and media helpers', () => {
  it('attaches keyframes only to image routes and retries as text when images are rejected', async () => {
    const evidence = { video: { platform: 'x', title: '猫', durationSeconds: 12 } }
    const frames = vi.fn(async () => ({ frames: [{ t: 3, data: new Uint8Array([1]), mediaType: 'image/jpeg' }], scenes: 1 }))
    const attachments = fakeAttachments()
    const image = fakeModel({ inputModalities: ['text', 'image'] })
    const result = await generateInspiration({ ...image.ctx, attachments }, evidence, new AbortController().signal, { frames })
    expect(image.requests[0].messages[0].content.map(part => part.type)).toEqual(['text', 'text', 'image'])
    expect(result).toMatchObject({ pet: '猫', model: 'm', frames: { status: 'done', count: 1, scenes: 1 } })
    expect(result.frames.at).toEqual(['00:03'])
    const bad = fakeModel({ inputModalities: ['text', 'image'] })
    let calls = 0
    bad.ctx.llm.prepareCall = (orig => async (...args) => {
      const call = await orig(...args)
      const stream = call.stream
      call.stream = async function* (request) {
        calls++
        if (calls === 1) throw new Error('image rejected')
        yield* stream(request)
      }
      return call
    })(bad.ctx.llm.prepareCall)
    const retried = await generateInspiration({ ...bad.ctx, attachments }, evidence, new AbortController().signal, { frames })
    expect(calls).toBe(2)
    expect(bad.requests[0].messages[0].content.map(part => part.type)).toEqual(['text'])
    expect(retried.frames).toEqual({ status: 'failed', reason: 'FRAMES_REJECTED' })
  })

  it('probes a video and builds a cover only when ffmpeg writes a file', async () => {
    const fake = fakePipeline()
    const probed = await probeVideo({ ffprobe: '/fake/bin/ffprobe', file: '/a.mp4', spawnImpl: fake.spawn, signal: new AbortController().signal })
    expect(probed).toMatchObject({ duration: 12.5, width: 720, height: 1280, fps: 30 })
    expect(await probeVideo({ ffprobe: null, file: '/a.mp4', spawnImpl: fake.spawn })).toBeNull()
    const dir = await directory('vwb-insp-cover-')
    const output = join(dir, 'c.jpg')
    expect(await buildInspirationCover({ ffmpeg: '/fake/bin/ffmpeg', file: '/a.mp4', at: 1, output, spawnImpl: fake.spawn })).toBe(true)
    expect(await readFile(output, 'utf8')).toBe('fake-jpeg')
  })
})

function fakeCredentials() {
  const records = new Map()
  return {
    records,
    readRecord: async key => structuredClone(records.get(key)),
    modifyRecord: async (key, mutate) => {
      const next = await mutate(structuredClone(records.get(key)))
      if (next === undefined) return
      records.set(key, structuredClone(next))
    },
    deleteRecord: async key => { records.delete(key) },
    describeRecord: async key => ({ configured: records.has(key), writable: true })
  }
}

async function pluginServer(network = {}, services = {}) {
  const root = await directory('vwb-insp-server-')
  const routes = new Map()
  const instance = apply({
    connection: { fetch: { register: route => routes.set(route.path, route) } },
    logger: { warn() {}, info() {} }, credentials: fakeCredentials(), ...services
  }, Config({ root }), {
    clock: () => NOW, pause: async () => {}, home: join(root, 'home'), platform: 'darwin',
    whisper: fakeWhisper, ...network
  })
  const call = async (path, { method = 'GET', body } = {}) => {
    const [pathname, query] = path.split('?')
    const route = routes.get(`/api/video-workbench${pathname}`)
    if (!route) throw new Error(`no route ${pathname}`)
    const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, {
      method, headers: body === undefined ? {} : { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) })
    }))
    return { status: response.status, body: await response.json() }
  }
  const raw = (path, { method = 'GET', headers = {} } = {}) => {
    const [pathname, query] = path.split('?')
    return routes.get(`/api/video-workbench${pathname}`).fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, { method, headers }))
  }
  return { root, routes, call, raw, instance }
}

describe('inspiration server routes', () => {
  it('adds links, analyzes them, serves media and reports the count in state', async () => {
    const fake = fakePipeline()
    const model = fakeModel()
    const attachments = fakeAttachments()
    const server = await pluginServer(
      { spawn: fake.spawn, tools: fakeTools, transcribe: fakeTranscribe, frames: fakeFrames() },
      { llm: model.ctx.llm, agentDefaultModel: model.ctx.agentDefaultModel, attachments }
    )
    await server.instance.store.update(draft => { draft.settings.downloadDir = join(server.root, 'videos') })
    expect((await server.call('/inspirations')).body).toEqual({ items: [] })
    const empty = await server.call('/inspirations', { method: 'POST', body: { text: 'https://example.com/nope' } })
    expect(empty.status).toBe(400)
    expect(empty.body.error.code).toBe('INSPIRATION_NO_LINKS')
    const created = await server.call('/inspirations', { method: 'POST', body: { text: 'https://x.com/cat/status/123 https://x.com/cat/status/123' } })
    expect(created.status).toBe(200)
    expect(created.body.added).toBe(1)
    const id = created.body.items[0].id
    await vi.waitFor(async () => {
      const list = await server.call('/inspirations')
      expect(list.body.items[0].status).toBe('done')
    })
    const listed = (await server.call('/inspirations')).body.items[0]
    expect(listed).toMatchObject({ id, status: 'done', progress: 100, title: '橘猫偷吃被抓包', hasFile: true, hasCover: true })
    expect(listed.analysis.funnyPoints).toHaveLength(2)
    const state = await server.call('/state')
    expect(state.body.inspirationCount).toBe(1)
    const video = await server.raw(`/media?kind=inspiration&id=${id}`)
    expect(video.status).toBe(200)
    expect(video.headers.get('content-type')).toBe('video/mp4')
    expect(await video.text()).toBe('fake-video-bytes')
    const cover = await server.raw(`/media?kind=inspiration-cover&id=${id}`)
    expect(cover.status).toBe(200)
    expect(cover.headers.get('content-type')).toBe('image/jpeg')
    expect(await cover.text()).toBe('fake-jpeg')
    const missing = await server.raw('/media?kind=inspiration&id=nope')
    expect(missing.status).toBe(404)
    const action = await server.call('/inspirations/action', { method: 'POST', body: { id, action: 'delete' } })
    expect(action.body.items).toEqual([])
    expect((await server.call('/state')).body.inspirationCount).toBe(0)
  })

  it('keeps legacy state files readable and defaults inspirations to an empty list', async () => {
    const root = await directory('vwb-insp-state-')
    await writeFile(join(root, 'state.json'), JSON.stringify({ version: 1, revision: 4, settings: {}, watches: [], videos: {} }))
    const store = createStore(root)
    const state = await store.read()
    expect(state.inspirations).toEqual([])
    expect(state.revision).toBe(4)
  })

  it('tolerates malformed inspiration records in state.json', async () => {
    const root = await directory('vwb-insp-state-')
    await writeFile(join(root, 'state.json'), JSON.stringify({
      version: 1, inspirations: [
        null,
        { id: 'ok', url: 'https://x.com/i/status/1', status: 'done', title: 't', duration: 3, analysis: {
          pet: '猫', summary: 's', funnyPoints: [{ t: '00:01', moment: 'm', why: 'w', craft: 'c' }, null],
          asr: { status: 'done', model: 'ggml.bin', ms: 1200 }, frames: { status: 'done', count: 6, scenes: 4, at: ['00:01', '00:02'] }
        } },
        { id: 'bad' }
      ]
    }))
    const state = await createStore(root).read()
    expect(state.inspirations).toHaveLength(1)
    expect(state.inspirations[0]).toMatchObject({ id: 'ok', status: 'done', title: 't' })
    expect(state.inspirations[0].analysis.funnyPoints).toEqual([{ t: '00:01', moment: 'm', why: 'w', craft: 'c' }])
    expect(state.inspirations[0].analysis.asr).toEqual({ status: 'done', model: 'ggml.bin', ms: 1200 })
    expect(state.inspirations[0].analysis.frames).toEqual({ status: 'done', count: 6, scenes: 4, at: ['00:01', '00:02'] })
  })
})
