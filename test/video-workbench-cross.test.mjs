import { describe, expect, it } from 'vitest'
import { firstRows, normalizeVideo, normalizePost, normalizeXPost, normalize, sortByPlay, benchmarkDigest, createCross, PLATFORMS } from '../packages/dsh-video-workbench/lib/cross.js'

// ---- pure helpers ----
describe('firstRows', () => {
  it('returns a top-level array of objects', () => {
    const rows = firstRows([{ id: '1' }, { id: '2' }])
    expect(rows).toHaveLength(2)
  })
  it('unwraps one level of wrapping', () => {
    const rows = firstRows({ videos: [{ id: 'a' }] })
    expect(rows[0].id).toBe('a')
  })
  it('unwraps nested wrapper (posts inside data)', () => {
    expect(firstRows({ data: { posts: [{ id: 'x' }] } })[0].id).toBe('x')
  })
  it('returns empty array for primitives', () => {
    expect(firstRows('hello')).toEqual([])
    expect(firstRows(null)).toEqual([])
    expect(firstRows(42)).toEqual([])
  })
  it('returns empty when array contains no objects', () => {
    expect(firstRows(['a', 'b'])).toEqual([])
  })
})

describe('normalizeVideo', () => {
  const yt = {
    id: '69yO1uRtl0A',
    url: 'https://www.youtube.com/watch?v=69yO1uRtl0A',
    title: 'farmers market vlog',
    author: { handle: 'kc.cibran', displayName: 'KC Cibran' },
    views: 10517,
    likes: 530,
    durationSeconds: 1441,
    postedAt: '2026-05-06T17:47:02.000Z'
  }
  it('maps YouTube row', () => {
    const v = normalizeVideo(yt, 'youtube')
    expect(v.platform).toBe('youtube')
    expect(v.id).toBe('69yO1uRtl0A')
    expect(v.play).toBe(10517)
    expect(v.likes).toBe(530)
    expect(v.duration).toBe(1441)
    expect(v.publishedAt).toBe(Date.parse('2026-05-06T17:47:02.000Z'))
  })
  it('maps TikTok text field to title', () => {
    const tt = { id: 'abc', url: 'https://www.tiktok.com/@x/video/abc', text: 'hello', views: 999 }
    const v = normalizeVideo(tt, 'tiktok')
    expect(v.title).toBe('hello')
    expect(v.play).toBe(999)
  })
  it('decodes percent-encoded handles and leaves plain ones alone', () => {
    const v = normalizeVideo({ url: 'https://www.youtube.com/watch?v=abc12345678', title: 't', author: { handle: '%E5%86%9C%E6%B0%91' } }, 'youtube')
    expect(v.author).toBe('农民')
    expect(normalizeVideo({ url: 'https://www.youtube.com/watch?v=abc12345678', title: 't', author: { handle: '100%real' } }, 'youtube').author).toBe('100%real')
  })
  it('drops entry without url', () => {
    expect(normalizeVideo({ id: 'x', title: 't' }, 'youtube')).toBeNull()
  })
  it('drops entry without title', () => {
    expect(normalizeVideo({ id: 'x', url: 'https://www.youtube.com/watch?v=abc1234abc1', text: '', title: '' }, 'tiktok')).toBeNull()
  })
})

describe('normalizePost', () => {
  const rd = {
    id: '1xx72yz',
    url: 'https://www.reddit.com/r/Homesteading/comments/1xx72yz/small_books/',
    title: 'Small books from a more hopeful time',
    subreddit: 'Homesteading',
    likes: 157,
    comments: 17
  }
  it('maps Reddit row', () => {
    const p = normalizePost(rd)
    expect(p.platform).toBe('reddit')
    /** Reddit reports a score, not plays: `play` stays empty so the two are never summed. */
    expect(p.play).toBeNull()
    expect(p.likes).toBe(157)
    expect(p.comments).toBe(17)
    expect(p.author).toBe('r/Homesteading')
  })
  it('drops entry without title', () => {
    expect(normalizePost({ id: 'x', url: 'https://www.reddit.com/r/x/1', title: '' })).toBeNull()
  })
})

describe('sortByPlay', () => {
  it('sorts descending by play', () => {
    const items = [{ play: 100, title: 'a' }, { play: 500, title: 'b' }, { play: null, title: 'c' }]
    const sorted = sortByPlay(items)
    expect(sorted[0].play).toBe(500)
    expect(sorted[2].play).toBeNull()
  })

  it('falls back to likes so Reddit rows still rank among videos', () => {
    const sorted = sortByPlay([
      { play: null, likes: 900, title: 'reddit big' },
      { play: 100, likes: 3, title: 'video small' },
      { play: null, likes: 5, title: 'reddit small' }
    ])
    expect(sorted.map(item => item.title)).toEqual(['reddit big', 'video small', 'reddit small'])
  })
})

describe('benchmarkDigest', () => {
  it('builds a text block from groups', () => {
    const groups = [
      { platform: 'youtube', items: [{ title: 'YT vid', play: 100 }, { title: 'YT vid 2', play: 50 }] },
      { platform: 'tiktok', items: [] },
      { platform: 'reddit', items: [{ title: 'RD post', play: 200 }] }
    ]
    const text = benchmarkDigest(groups, 4)
    expect(text).toContain('【跨平台对标】')
    expect(text).toContain('YouTube')
    expect(text).toContain('YT vid')
    expect(text).toContain('Reddit')
    expect(text).toContain('200 赞')
    expect(text).not.toContain('TikTok')
  })
  it('returns empty string when all groups are empty', () => {
    expect(benchmarkDigest([{ platform: 'youtube', items: [] }])).toBe('')
  })
})

// ---- createCross with fake Monid ----

function fakeMonid(output, status = 'COMPLETED') {
  let callCount = 0
  return async (_url, _init) => {
    callCount++
    return { ok: true, status: 200, json: async () => ({ runId: `run-${callCount}`, status, output }) }
  }
}

describe('createCross.search', () => {
  it('returns YouTube items via Monid when key is set', async () => {
    const ctx = {
      credentials: {
        readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }),
        modifyRecord: async () => {}
      }
    }
    const youtubePayload = { videos: [
      { id: 'abc12345678', url: 'https://www.youtube.com/watch?v=abc12345678', title: 'farm vlog', views: 5000, durationSeconds: 300 }
    ] }
    const mockFetch = fakeMonid(youtubePayload)
    const cross = createCross({ ctx, fetchImpl: mockFetch })
    const result = await cross.search({ query: 'farm', platforms: ['youtube'], limit: 5 })
    expect(result.groups[0].platform).toBe('youtube')
    expect(result.groups[0].items[0].play).toBe(5000)
    expect(result.monid).toBe(true)
  })

  it('falls back to yt-dlp YouTube when no key', async () => {
    const ctx = { credentials: { readRecord: async () => ({}) } }
    const ytOutput = JSON.stringify({ entries: [
      { id: 'aaaaaaaaaaa', title: 'local yt', view_count: 999, duration: 120, channel: 'ch1' }
    ] })
    const fakeSpawn = () => {
      const ee = { stdout: null, _cbs: {} }
      ee.on = (event, cb) => { ee._cbs[event] = cb; return ee }
      setTimeout(() => { ee._cbs['close']?.(0) }, 5)
      ee.kill = () => {}
      const stdout = { _cbs: {}, setEncoding: () => {}, on(event, cb) { this._cbs[event] = cb; return this } }
      setTimeout(() => { stdout._cbs['data']?.(ytOutput); }, 1)
      ee.stdout = stdout
      return ee
    }
    const cross = createCross({ ctx, tools: async () => ({ ytDlp: '/usr/bin/yt-dlp' }), spawnImpl: fakeSpawn })
    const result = await cross.search({ query: 'farm', platforms: ['youtube'], limit: 5 })
    expect(result.monid).toBe(false)
    expect(result.groups[0].items[0].title).toBe('local yt')
  })

  it('falls back to the default subreddits so Reddit is never silently empty', async () => {
    const seen = []
    const fetchImpl = async (_url, init) => {
      const body = JSON.parse(init.body)
      const name = body.input.body.subreddit
      seen.push(name)
      return { ok: true, status: 200, json: async () => ({ runId: 'r', status: 'COMPLETED', output: { posts: [
        { id: name, url: `https://www.reddit.com/r/${name}/comments/${name}/`, title: `${name} market day`, subreddit: name, likes: 12, comments: 3 }
      ] } }) }
    }
    const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }
    const cross = createCross({ ctx, fetchImpl, clock: () => 0 })
    const result = await cross.search({ query: '赶集', platforms: ['reddit'], limit: 3 })
    expect(seen).toEqual(['homesteading', 'farming', 'urbanhomestead'])
    expect(result.groups[0].error).toBeUndefined()
    expect(result.groups[0].items.map(item => item.title).sort()).toEqual([
      'farming market day', 'homesteading market day', 'urbanhomestead market day'
    ])
  })

  it('keeps the other subreddits when one answers 404', async () => {
    const fetchImpl = async (_url, init) => {
      const name = JSON.parse(init.body).input.body.subreddit
      if (name === 'farming') return { ok: true, status: 200, json: async () => ({ runId: 'r', status: 'FAILED', providerResponse: { httpStatus: 404, error: { error: { code: 'not_found', message: 'Nothing was found for this input.' } } } }) }
      return { ok: true, status: 200, json: async () => ({ runId: 'r', status: 'COMPLETED', output: { posts: [
        { id: name, url: `https://www.reddit.com/r/${name}/comments/${name}/`, title: `${name} post`, subreddit: name, likes: 5 }
      ] } }) }
    }
    const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }
    const cross = createCross({ ctx, fetchImpl, clock: () => 0 })
    const result = await cross.search({ query: 'market', platforms: ['reddit'], limit: 6 })
    expect(result.groups[0].error).toBeUndefined()
    expect(result.groups[0].items.map(item => item.title).sort()).toEqual(['homesteading post', 'urbanhomestead post'])
  })

  it('reports CROSS_KEY_REQUIRED for TikTok without key', async () => {
    const ctx = { credentials: { readRecord: async () => ({}) } }
    const cross = createCross({ ctx })
    const result = await cross.search({ query: 'farm', platforms: ['tiktok'], limit: 5 })
    expect(result.groups[0].error).toBe('CROSS_KEY_REQUIRED')
    expect(result.groups[0].items).toHaveLength(0)
  })

  it('requires a non-empty query', async () => {
    const ctx = { credentials: { readRecord: async () => ({}) } }
    const cross = createCross({ ctx })
    await expect(cross.search({ query: '  ' })).rejects.toMatchObject({ code: 'CROSS_QUERY_REQUIRED' })
  })

  it('status reflects key presence', async () => {
    const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }
    const cross = createCross({ ctx, tools: async () => ({ ytDlp: '/usr/bin/yt-dlp' }) })
    const s = await cross.status(true)
    expect(s.monid).toBe(true)
    expect(s.ytdlp).toBe(true)
    expect(PLATFORMS).toContain('youtube')
  })
})

describe('X normalization and search', () => {
  const post = {
    id: '2001',
    url: 'https://x.com/farmer/status/2001',
    author: { handle: 'farmers_daily', displayName: 'Farmers Daily' },
    text: 'A market day in the countryside https://t.co/marketday',
    likes: 321,
    comments: 18,
    reposts: 47,
    views: 12000,
    postedAt: '2026-11-21T17:51:38.000Z',
    thumbnailUrl: 'https://pbs.twimg.com/media/marketday.jpg'
  }

  it('normalizes an X post and strips trailing t.co links', () => {
    const row = normalizeXPost(post)
    expect(row).toMatchObject({
      platform: 'x',
      id: '2001',
      title: 'A market day in the countryside',
      author: '@farmers_daily',
      play: 12000,
      likes: 321,
      duration: null,
      comments: 18,
      publishedAt: Date.parse('2026-11-21T17:51:38.000Z'),
      thumbnail: 'https://pbs.twimg.com/media/marketday.jpg',
      url: 'https://x.com/farmer/status/2001',
      reposts: 47
    })
  })

  it('rejects an X post without an https URL', () => {
    expect(normalizeXPost({ ...post, url: '' })).toBeNull()
  })

  it('merges X rows through normalize and firstRows', () => {
    expect(normalize('x', { data: { posts: [post] } })).toEqual([normalizeXPost(post)])
  })

  it('sends each platform its query override and endpoint', async () => {
    const calls = []
    const fetchImpl = async (_url, init) => {
      const body = JSON.parse(init.body)
      calls.push(body)
      if (body.endpoint === '/free/x/search') {
        return { ok: true, status: 200, json: async () => ({ runId: 'x-run', status: 'COMPLETED', output: { posts: [post] } }) }
      }
      return { ok: true, status: 200, json: async () => ({ runId: 'yt-run', status: 'COMPLETED', output: { videos: [
        { id: 'abc12345678', url: 'https://www.youtube.com/watch?v=abc12345678', title: 'farm vlog', views: 5000 }
      ] } }) }
    }
    const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }
    const cross = createCross({ ctx, fetchImpl })
    const result = await cross.search({
      query: 'shared fallback',
      queries: { youtube: 'market videos', x: 'market posts' },
      platforms: ['youtube', 'x'],
      limit: 2
    })
    expect(calls.map(call => [call.endpoint, call.input.body.query]).sort()).toEqual([
      ['/free/x/search', 'market posts'],
      ['/free/youtube/search', 'market videos']
    ])
    expect(result.groups.map(group => group.platform).sort()).toEqual(['x', 'youtube'])
  })

  it('allows an empty query when every requested platform has an override', async () => {
    const seen = []
    const fetchImpl = async (_url, init) => {
      const body = JSON.parse(init.body)
      seen.push(body.input.body.query)
      return { ok: true, status: 200, json: async () => ({ runId: 'x-run', status: 'COMPLETED', output: { posts: [post] } }) }
    }
    const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }
    const cross = createCross({ ctx, fetchImpl })
    await cross.search({ query: '', queries: { x: 'market posts' }, platforms: ['x'], limit: 1 })
    expect(seen).toEqual(['market posts'])
  })

  it('reports CROSS_KEY_REQUIRED for X without a Monid key', async () => {
    const ctx = { credentials: { readRecord: async () => ({}) } }
    const cross = createCross({ ctx })
    const result = await cross.search({ query: 'farm', platforms: ['x'], limit: 5 })
    expect(result.groups[0].error).toBe('CROSS_KEY_REQUIRED')
    expect(result.groups[0].items).toHaveLength(0)
  })

  it('renders X likes as 赞 in the benchmark digest', () => {
    expect(benchmarkDigest([{ platform: 'x', items: [{ title: 'X post', play: 321 }] }])).toContain('X：X post（321 赞）')
  })
})

describe('lane limits', () => {
  /** Each lane caps `limit` server-side, so an oversized request must be clamped, never sent as-is. */
  const capture = () => {
    const seen = []
    const fetchImpl = async (_url, init) => {
      const body = JSON.parse(init.body)
      seen.push({ endpoint: body.endpoint, limit: body.input.body.limit })
      return { ok: true, status: 200, json: async () => ({ runId: 'r', status: 'COMPLETED', output: { videos: [], posts: [] } }) }
    }
    return { seen, fetchImpl }
  }
  const ctx = { credentials: { readRecord: async () => ({ kind: 'grant', payload: { key: 'monid_live_test' } }) } }

  it('clamps YouTube and X to 10', async () => {
    const { seen, fetchImpl } = capture()
    const cross = createCross({ ctx, fetchImpl, clock: () => 0 })
    await cross.search({ query: 'farm', platforms: ['youtube', 'x'], limit: 12 })
    expect(seen.map(item => [item.endpoint, item.limit]).sort()).toEqual([
      ['/free/x/search', 10],
      ['/free/youtube/search', 10]
    ])
  })

  it('clamps TikTok to 20 and Reddit to 25', async () => {
    const { seen, fetchImpl } = capture()
    const cross = createCross({ ctx, fetchImpl, clock: () => 0 })
    await cross.search({ query: 'farm', platforms: ['tiktok'], limit: 40 })
    expect(seen[0]).toEqual({ endpoint: '/free/tiktok/search', limit: 20 })
    seen.length = 0
    await cross.search({ query: 'farm', platforms: ['reddit'], subreddits: ['farming'], limit: 40 })
    expect(seen[0]).toEqual({ endpoint: '/free/reddit/subreddit-posts', limit: 25 })
  })
})

describe('missing counters', () => {
  it('treats a reported zero as unknown rather than printing 0 赞', () => {
    const video = normalizeVideo({ id: 'abc', url: 'https://www.youtube.com/watch?v=abc', title: 'farm', views: 200000, likes: 0, comments: 0 }, 'youtube')
    expect(video.play).toBe(200000)
    expect(video.likes).toBeNull()
    expect(video.comments).toBeNull()
  })

  it('keeps a real positive count on every lane', () => {
    const post = normalizePost({ id: 'x', url: 'https://www.reddit.com/r/f/1', title: 't', subreddit: 'f', likes: 42, comments: 7 })
    expect(post.likes).toBe(42)
    expect(post.comments).toBe(7)
    expect(normalizeXPost({ id: '1', url: 'https://x.com/a/status/1', text: 'hi', views: 9, likes: 0 }).likes).toBeNull()
  })
})
