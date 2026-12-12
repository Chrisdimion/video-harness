import { describe, expect, it, vi } from 'vitest'
import { WorkbenchError } from '../packages/dsh-video-workbench/lib/errors.js'
import { channelFormula, createChannel, detectSplit, median, splitBuckets, titlePatterns } from '../packages/dsh-video-workbench/lib/channel.js'

const NOW = Date.UTC(2026, 11, 12)
const video = (overrides = {}) => ({ bvid: `BV${String(Math.random()).slice(2, 12)}`, aid: 1, title: '标题', duration: 120, play: 0, pubdate: NOW, ...overrides })

describe('channel analysis', () => {
  it('computes medians without mutating input', () => {
    const values = [9, 1, 5, 3]
    expect(median([])).toBe(0)
    expect(median([1, 5, 3])).toBe(3)
    expect(median(values)).toBe(4)
    expect(values).toEqual([9, 1, 5, 3])
  })

  it('splits buckets and ranks top videos', () => {
    const result = splitBuckets([
      video({ bvid: 'a', duration: 100, play: 10 }),
      video({ bvid: 'b', duration: 240, play: 30 }),
      video({ bvid: 'c', duration: 241, play: 90 }),
      video({ bvid: 'd', duration: 500, play: 20 })
    ])
    expect(result.split).toBe(240)
    expect(result.short).toMatchObject({ count: 2, medianPlay: 20 })
    expect(result.long).toMatchObject({ count: 2, medianPlay: 55 })
    expect(result.long.top.map(item => item.bvid)).toEqual(['c', 'd'])
  })

  it('detects fixed, median, and fallback split points', () => {
    expect(detectSplit([...Array(4)].map((_, index) => video({ duration: 100 + index }))).toString()).toBe('240')
    expect(detectSplit([...Array(4)].map((_, index) => video({ duration: 100 + index })).concat([...Array(4)].map((_, index) => video({ duration: 300 + index })))).toString()).toBe('240')
    expect(detectSplit([...Array(7)].map((_, index) => video({ duration: index + 1 }))).toString()).toBe('240')
    expect(detectSplit([...Array(8)].map((_, index) => video({ duration: index < 2 ? 10 : 300 + index })))).toBe(304)
  })

  it('counts six explainable title patterns and caps samples', () => {
    const titles = [
      '第1集为什么免费', '第二集怎么做', '最顶级的第一名', '却反而翻车', '凌晨赶集的一年', '一斤十元价格'
    ].map((title, index) => video({ title, play: 100 - index }))
    const patterns = titlePatterns([...titles, video({ title: '第3集', play: 1 })])
    expect(patterns.map(item => item.key)).toEqual(expect.arrayContaining(['number', 'question', 'superlative', 'contrast', 'time', 'cost']))
    expect(patterns.find(item => item.key === 'number')).toMatchObject({ count: 6, share: 6 / 7, samples: ['第1集为什么免费', '第二集怎么做'] })
  })

  it('builds a bounded formula and skips empty segments', () => {
    const videos = [
      video({ bvid: 's1', duration: 100, play: 100, title: '数字1？', pubdate: NOW }),
      video({ bvid: 's2', duration: 100, play: 100, title: '数字2？', pubdate: NOW - 2 * 86400000 }),
      video({ bvid: 'l1', duration: 500, play: 10, title: '普通', pubdate: NOW - 4 * 86400000 })
    ]
    const result = channelFormula(videos, { run: { openings: ['但结果翻车了', '但结果又翻车了'] } })
    expect(result.line).toContain('短片的中位播放')
    expect(result.line).toContain('带数字 + 疑问句')
    expect(result.line).toContain('冲突式开头（2/2 条）')
    expect(result.line.length).toBeLessThanOrEqual(200)
    expect(channelFormula([])).toEqual({ content: '', timing: '', title: '', opening: '', line: '' })
  })
})

describe('channel client', () => {
  it('resolves names and rejects blank names', async () => {
    const bili = { resolveUser: vi.fn(async (name, signal) => ({ mid: 7, name, signal })) }
    const channel = createChannel({ bili, store: {}, pause: async () => {} })
    await expect(channel.resolve('  阿婆主  ', 'signal')).resolves.toEqual({ mid: 7, name: '阿婆主', signal: 'signal' })
    await expect(channel.resolve('  ')).rejects.toMatchObject({ code: 'CHANNEL_INVALID' })
  })

  it('scans pages, deduplicates, and stops at the time window', async () => {
    const calls = []
    const pages = [
      { count: 9, items: [video({ bvid: 'a', pubdate: NOW }), video({ bvid: 'b', pubdate: NOW - 1 })] },
      { count: 9, items: [video({ bvid: 'b', pubdate: NOW - 2 }), video({ bvid: 'c', pubdate: NOW - 3 })] },
      { count: 9, items: [video({ bvid: 'old', pubdate: NOW - 8 * 86400000 })] }
    ]
    const bili = { spaceVideos: vi.fn(async (mid, page) => { calls.push([mid, page]); return pages[page - 1] }) }
    const channel = createChannel({ bili, store: {}, clock: () => NOW, pause: async () => {} })
    const result = await channel.scan({ kind: 'channel', channel: { mid: 5 }, pages: 5, days: 7 })
    expect(calls.map(call => call[1])).toEqual([1, 2, 3])
    expect(result.videos.map(item => item.bvid)).toEqual(['a', 'b', 'c'])
    expect(result.pages).toBe(3)
    expect(result.count).toBe(9)
    expect(result.warnings).toEqual([])
    expect(result.analysis).not.toBeNull()
  })

  it('keeps partial pages, records warnings, and fails when all pages fail', async () => {
    const first = video({ bvid: 'a' })
    const bili = { spaceVideos: vi.fn(async (_, page) => {
      if (page === 2) throw new WorkbenchError('bad', 502, 'BILIBILI_FAILED')
      if (page === 1) return { count: 1, items: [first] }
      throw new Error('offline')
    }) }
    const channel = createChannel({ bili, store: {}, clock: () => NOW, pause: async () => {} })
    const result = await channel.scan({ kind: 'channel', channel: { mid: 5 }, pages: 2, days: 7 })
    expect(result.videos).toEqual([first])
    expect(result.warnings).toEqual([{ code: 'BILIBILI_FAILED', page: 2 }])

    const failing = createChannel({ bili: { spaceVideos: vi.fn(async () => { throw new Error('offline') }) }, store: {}, pause: async () => {} })
    await expect(failing.scan({ kind: 'channel', channel: { mid: 5 }, pages: 2 })).rejects.toMatchObject({ code: 'CHANNEL_SCAN_FAILED' })
  })

  it('leaves analysis null for fewer than three videos', async () => {
    const channel = createChannel({
      bili: { spaceVideos: async () => ({ count: 2, items: [video({ bvid: 'a' }), video({ bvid: 'b' })] }) },
      store: {}, clock: () => NOW, pause: async () => {}
    })
    await expect(channel.scan({ kind: 'channel', channel: { mid: 5 }, pages: 1, days: 7 })).resolves.toMatchObject({ analysis: null })
  })

  it('returns successful transcript openings and skips failures', async () => {
    const bili = {
      transcript: vi.fn(async ({ bvid }) => {
        if (bvid === 'bad') throw new Error('no subtitle')
        return { lines: [{ content: '第一句' }, { content: '第二句' }, { content: '第三句' }, { content: '忽略' }] }
      })
    }
    const channel = createChannel({ bili, store: {} })
    const result = await channel.openings([
      video({ bvid: 'good', duration: 100, play: 100 }),
      video({ bvid: 'bad', duration: 500, play: 90 })
    ], { limit: 3 })
    expect(result).toEqual({ good: '第一句 第二句 第三句' })
  })
})
