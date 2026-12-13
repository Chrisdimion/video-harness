import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  captionCues, createBreakdowns, dumpMeta, heatPeaks, json3Cues, normaliseChapters,
  parseBreakdown, pickCaption, platformOf, transcriptOf, vttCues
} from '../packages/dsh-video-workbench/lib/breakdown.js'
import { LIMITS, createStore, emptyState } from '../packages/dsh-video-workbench/lib/store.js'

const URL = 'https://www.youtube.com/watch?v=mEzL4oiPSiw'
const POST = {
  platform: 'youtube', title: 'Historic Market in Yunnan, China', author: 'farm',
  url: URL, thumbnail: '', play: 2_400_000, likes: 51_000, comments: 890
}

const directory = () => mkdtemp(join(tmpdir(), 'dsh-vw-breakdown-'))

function fakeChild({ out = '', err = '', code = 0 } = {}) {
  const child = new EventEmitter()
  child.stdout = new EventEmitter()
  child.stderr = new EventEmitter()
  child.stdout.setEncoding = () => {}
  child.stderr.setEncoding = () => {}
  child.kill = () => {}
  queueMicrotask(() => {
    if (out) child.stdout.emit('data', out)
    if (err) child.stderr.emit('data', err)
    child.emit('close', code)
  })
  return child
}

const spawnOf = results => {
  const calls = []
  const spawn = (bin, args) => {
    calls.push(args)
    return fakeChild(results[Math.min(calls.length - 1, results.length - 1)])
  }
  return { spawn, calls }
}

function makeStore(initial = {}) {
  const state = { ...emptyState(), ...initial }
  return {
    state,
    read: async () => state,
    update: async mutator => { await mutator(state); return state }
  }
}

const META = {
  title: 'Historic Market in Yunnan, China', uploader: 'farm', duration: 180, upload_date: '20250501',
  chapters: [{ start_time: 0, title: '开场' }, { start_time: 24, title: '赶集' }, { start_time: 'x', title: '' }],
  heatmap: [
    { start_time: 0, value: 0.2 }, { start_time: 30, value: 0.94 }, { start_time: 31, value: 0.9 },
    { start_time: 120, value: 0.71 }
  ],
  automatic_captions: { 'zh-Hans': [{ ext: 'vtt', url: 'https://cdn.test/a.vtt' }], en: [{ ext: 'json3', url: 'https://cdn.test/b.json3' }] }
}

const VTT = ['WEBVTT', '', '00:00:01.000 --> 00:00:03.000', '人好多', '', '00:00:03.000 --> 00:00:05.000', '人好多', '', '00:00:06.000 --> 00:00:08.000', '今天赶集'].join('\n')

const GENERATED = {
  hook: '镜头直接怼进人堆', timeline: [{ t: '00:24', label: '赶集开场', note: '俯拍人流再落下' }],
  highlights: [{ t: '00:30', why: '摊主砍价最常被回看' }], visual: '手持跟拍', why: '集市声音密度高',
  shoot: ['先去早市收声', '前 3 秒给最挤的摊位'], model: 'test-model'
}

describe('video source parsing', () => {
  it('accepts only known video hosts', () => {
    expect(platformOf(URL)).toBe('youtube')
    expect(platformOf('https://youtu.be/mEzL4oiPSiw')).toBe('youtube')
    expect(platformOf('https://www.tiktok.com/@farm/video/1')).toBe('tiktok')
    expect(platformOf('https://x.com/who/status/1')).toBe('x')
    expect(platformOf('https://www.reddit.com/r/farming/comments/1/x')).toBe('reddit')
  })

  it('rejects anything that is not a known video site', () => {
    expect(platformOf('http://127.0.0.1:8080/admin')).toBeNull()
    expect(platformOf('file:///etc/passwd')).toBeNull()
    expect(platformOf('')).toBeNull()
    expect(platformOf('not a url')).toBeNull()
  })

  it('picks distinct replay peaks and drops neighbours', () => {
    const peaks = heatPeaks(META.heatmap)
    expect(peaks.map(point => point.t)).toEqual(['00:30', '02:00'])
    expect(heatPeaks([{ start_time: 0, value: 0.05 }, { start_time: 9, value: 0.6 }])).toHaveLength(1)
    expect(heatPeaks([])).toEqual([])
    expect(heatPeaks(undefined)).toEqual([])
  })

  it('keeps only well-formed chapters', () => {
    expect(normaliseChapters(META.chapters)).toEqual([{ t: '00:00', title: '开场' }, { t: '00:24', title: '赶集' }])
    expect(normaliseChapters(null)).toEqual([])
  })

  it('reads vtt and json3 captions, preferring Chinese', () => {
    expect(vttCues(VTT).map(cue => cue.content)).toEqual(['人好多', '今天赶集'])
    expect(vttCues(VTT)[0].from).toBe(1)
    expect(json3Cues(JSON.stringify({ events: [{ tStartMs: 5000, segs: [{ utf8: '赶集' }] }] }))[0]).toEqual({ from: 5, to: 5, content: '赶集' })
    expect(captionCues('{bad json')).toEqual([])
    expect(pickCaption(META)).toEqual({ lang: 'zh-Hans', url: 'https://cdn.test/a.vtt', ext: 'vtt' })
    expect(pickCaption({})).toBeNull()
  })

  it('stamps the transcript and drops rolling duplicates', () => {
    const text = transcriptOf(vttCues(VTT))
    expect(text).toContain('[00:01] 人好多')
    expect(text).toContain('[00:06] 今天赶集')
    expect(text.match(/人好多/g)).toHaveLength(1)
    expect(transcriptOf(vttCues(VTT), 12).length).toBeLessThanOrEqual(12)
  })
})

describe('breakdown output', () => {
  it('keeps the bounded shape and trims unknown fields', () => {
    const parsed = parseBreakdown(`\`\`\`json\n${JSON.stringify({ ...GENERATED, extra: 1, timeline: [...GENERATED.timeline, { label: '' }, 'nope'] })}\n\`\`\``)
    expect(parsed.hook).toBe('镜头直接怼进人堆')
    expect(parsed.timeline).toHaveLength(1)
    expect(parsed.shoot).toHaveLength(2)
    expect(parsed.extra).toBeUndefined()
  })

  it('rejects an empty answer instead of rendering a blank panel', () => {
    expect(() => parseBreakdown('{"hook":"","timeline":[],"shoot":[]}')).toThrow(/BREAKDOWN_INVALID|可用的拆解/)
    expect(() => parseBreakdown('not json')).toThrow()
  })
})

describe('metadata reader', () => {
  it('parses the single json dump', async () => {
    const { spawn, calls } = spawnOf([{ out: JSON.stringify(META) }])
    const found = await dumpMeta({ url: URL, bin: '/bin/yt-dlp', spawnImpl: spawn })
    expect(found.ok).toBe(true)
    expect(found.data.title).toBe(META.title)
    expect(calls[0]).toContain('--dump-single-json')
    expect(calls[0]).toContain('--skip-download')
  })

  it('reports a bot wall and retries once with browser cookies', async () => {
    const { spawn, calls } = spawnOf([
      { code: 1, err: "ERROR: Sign in to confirm you're not a bot" },
      { code: 1, err: "ERROR: Sign in to confirm you're not a bot" }
    ])
    const found = await dumpMeta({ url: URL, bin: '/bin/yt-dlp', spawnImpl: spawn, cookies: 'chrome' })
    expect(found).toEqual({ ok: false, error: 'BREAKDOWN_BLOCKED' })
    expect(calls).toHaveLength(2)
    expect(calls[1]).toContain('--cookies-from-browser')
  })

  it('never retries with cookies when none is configured', async () => {
    const { spawn, calls } = spawnOf([{ code: 1, err: 'ERROR: Sign in to confirm' }])
    const found = await dumpMeta({ url: URL, bin: '/bin/yt-dlp', spawnImpl: spawn, cookies: 'none' })
    expect(found.error).toBe('BREAKDOWN_BLOCKED')
    expect(calls).toHaveLength(1)
  })
})

describe('breakdown jobs', () => {
  const make = (overrides = {}) => {
    const store = overrides.store || makeStore()
    const seen = []
    const breakdowns = createBreakdowns({
      ctx: {}, store, clock: () => 1_000,
      meta: async () => ({ ok: true, data: META }),
      caption: async () => VTT,
      generate: async (_ctx, evidence) => { seen.push(evidence); return { ...GENERATED } },
      ...overrides
    })
    return { store, breakdowns, seen }
  }

  it('reads the source, then stores one breakdown per url', async () => {
    const { store, breakdowns, seen } = make()
    const started = await breakdowns.request({ url: URL, item: POST })
    expect(['queued', 'running']).toContain(started.status)
    await breakdowns.idle()
    const done = await breakdowns.status(URL)
    expect(done.status).toBe('done')
    expect(done.result.basis).toEqual(['public', 'meta', 'subs', 'heatmap'])
    expect(done.result.timeline[0].label).toBe('赶集开场')
    expect(done.result.elapsedMs).toBe(0)
    expect(seen[0].video.play).toBe(2_400_000)
    expect(seen[0].transcript).toContain('[00:01] 人好多')
    expect(seen[0].meta.chapters).toHaveLength(2)
    expect(seen[0].heatmap).toEqual(['00:30', '02:00'])
    expect(store.state.topicCenter.breakdowns[URL].why).toBe('集市声音密度高')
  })

  it('still answers from public numbers when the platform blocks the source', async () => {
    const { store, breakdowns, seen } = make({ meta: async () => ({ ok: false, error: 'BREAKDOWN_BLOCKED' }) })
    await breakdowns.request({ url: URL, item: POST })
    await breakdowns.idle()
    const done = await breakdowns.status(URL)
    expect(done.status).toBe('done')
    expect(done.result.basis).toEqual(['public'])
    expect(done.result.note).toBe('BREAKDOWN_BLOCKED')
    expect(seen[0].meta).toBeUndefined()
    expect(seen[0].transcript).toBeUndefined()
    expect(store.state.topicCenter.breakdowns[URL].title).toBe(POST.title)
  })

  it('serves a stored breakdown without calling the model again', async () => {
    const store = makeStore({ topicCenter: { topics: [], breakdowns: { [URL]: { ...GENERATED, url: URL, basis: ['public'], generatedAt: 5 } } } })
    let calls = 0
    const breakdowns = createBreakdowns({ ctx: {}, store, generate: async () => { calls += 1; return { ...GENERATED } } })
    expect((await breakdowns.status(URL)).result.generatedAt).toBe(5)
    const started = await breakdowns.request({ url: URL, item: POST })
    expect(started.status).toBe('done')
    expect(calls).toBe(0)
  })

  it('refuses links that are not video posts', async () => {
    const { breakdowns } = make()
    await expect(breakdowns.request({ url: 'http://127.0.0.1/admin', item: POST })).rejects.toThrow(/没有可拆的原片/)
    await expect(breakdowns.request({})).rejects.toThrow()
    expect(await breakdowns.status('')).toBeNull()
  })

  it('reports a failed job instead of hanging', async () => {
    const { breakdowns } = make({ generate: async () => { throw new Error('boom') } })
    await breakdowns.request({ url: URL, item: POST })
    await breakdowns.idle()
    const done = await breakdowns.status(URL)
    expect(done.status).toBe('failed')
    expect(done.error).toBe('BREAKDOWN_FAILED')
  })
})

describe('breakdown persistence', () => {
  it('survives a reload and stays inside its limit', async () => {
    const root = await directory()
    const breakdowns = {}
    for (let index = 0; index < LIMITS.breakdowns + 5; index += 1) {
      breakdowns[`https://www.youtube.com/watch?v=v${index}`] = {
        ...GENERATED, url: `https://www.youtube.com/watch?v=v${index}`, basis: ['public'], generatedAt: index,
        timeline: Array.from({ length: 12 }, (_, at) => ({ t: '00:01', label: `段 ${at}` })), shoot: Array.from({ length: 9 }, () => '拍')
      }
    }
    await writeFile(join(root, 'state.json'), JSON.stringify({ version: 1, revision: 2, topicCenter: { topics: [], breakdowns } }))
    const state = await createStore(root).read()
    const keys = Object.keys(state.topicCenter.breakdowns)
    expect(keys).toHaveLength(LIMITS.breakdowns)
    expect(keys).toContain('https://www.youtube.com/watch?v=v64')
    expect(keys).not.toContain('https://www.youtube.com/watch?v=v0')
    const kept = state.topicCenter.breakdowns[keys[0]]
    expect(kept.timeline).toHaveLength(8)
    expect(kept.shoot).toHaveLength(6)
    expect(JSON.parse(await readFile(join(root, 'state.json'), 'utf8')).revision).toBe(2)
  })
})
