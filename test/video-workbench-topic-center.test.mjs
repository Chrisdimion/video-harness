import { describe, expect, it } from 'vitest'
import { clusterRows, createTopicCenter, rowRelevant, scoreTopics } from '../packages/dsh-video-workbench/lib/topic-center.js'
import { createSchedule } from '../packages/dsh-video-workbench/lib/schedule.js'

const row = (platform, title, overrides = {}) => ({
  platform, title, url: `https://${platform}.example/${encodeURIComponent(title)}`,
  author: 'author', play: 1000, likes: 100, comments: 10, publishedAt: 1_000_000, ...overrides
})

function makeStore(initial = {}) {
  const state = {
    topics: [],
    topicCenter: null,
    ...initial
  }
  return {
    state,
    read: async () => state,
    update: async mutator => {
      await mutator(state)
      return state
    }
  }
}

describe('topic center clustering and scoring', () => {
  it('excludes scan query tokens from row tokens', () => {
    const clusters = clusterRows([
      { platform: 'youtube', items: [row('youtube', '农村赶集做饭技巧'), row('youtube', '农村赶集交通攻略')] }
    ], '农村赶集')
    expect(clusters[0].rows[0].tokens).not.toContain('农村')
    expect(clusters[0].rows[0].tokens).not.toContain('赶集')
    expect(clusters).toHaveLength(2)
  })
  it('merges shared phrases across platforms and separates unrelated rows', () => {
    const clusters = clusterRows([
      { platform: 'youtube', items: [row('youtube', '乡村露营做饭技巧'), row('youtube', '乡村露营做饭装备')] },
      { platform: 'reddit', items: [row('reddit', '乡村露营做饭新手问题')] },
      { platform: 'tiktok', items: [row('tiktok', '城市通勤收纳技巧')] }
    ])
    expect(clusters).toHaveLength(2)
    expect(clusters.find(item => item.rows.some(value => value.platform === 'reddit')).rows).toHaveLength(3)
  })

  it('normalizes heat, rewards cross-platform coverage, and decays old rows deterministically', () => {
    const now = 1_000_000
    const clusters = [
      { rows: [row('youtube', 'alpha topic', { play: 1000, publishedAt: now })], tokens: new Set(['alpha']) },
      { rows: [row('youtube', 'beta topic', { play: 1000, publishedAt: now - 72 * 60 * 60 * 1000 })], tokens: new Set(['beta']) },
      { rows: [row('youtube', 'gamma topic', { play: 700, publishedAt: now }), row('reddit', 'gamma topic', { play: 700, publishedAt: now })], tokens: new Set(['gamma']) }
    ]
    const first = scoreTopics(clusters, now)
    const second = scoreTopics(clusters, now)
    expect(first.map(item => item.heat)).toEqual(second.map(item => item.heat))
    expect(first[0].heat).toBe(70.1)
    expect(first[2].heat).toBeGreaterThan(first[0].heat)
    expect(first[0].heat).toBeGreaterThan(first[1].heat)
    expect(first[0].heat).toBe(Math.round(Math.sqrt(1000 + 2 * 100 + 3 * 10) * 20) / 10)
  })
})

describe('topic center service', () => {
  it('detects tried topics, fit thresholds, and trend movement', async () => {
    let now = 2_000_000
    const store = makeStore({
      topics: [{ items: [{ title: '乡村露营做饭技巧' }] }],
      topicCenter: {
        at: 0, topics: [{ id: 'topic-1', heat: 800 }],
        source: { query: '露营', targets: [] }, intervalMinutes: 120, enabled: true
      }
    })
    const cross = {
      search: async () => ({
        groups: [
          { platform: 'youtube', items: [row('youtube', '乡村露营做饭技巧', { play: 100000, publishedAt: now })] },
          { platform: 'reddit', items: [row('reddit', '乡村露营做饭技巧 讨论', { play: 100000, publishedAt: now })] },
          { platform: 'tiktok', items: [] }
        ]
      })
    }
    const service = createTopicCenter({ store, cross, clock: () => now })
    const first = await service.refresh({ query: '露营', force: true })
    expect(first.topics[0].tried).toBe(true)
    expect(first.topics[0].fit).toBe('good')
    store.state.topicCenter.topics = first.topics.map(topic => ({ id: topic.id, heat: topic.heat }))

    cross.search = async () => ({
      groups: [{
        platform: 'youtube',
        items: [
          row('youtube', '乡村露营做饭技巧', { play: 1, publishedAt: now }),
          row('reddit', '乡村露营做饭技巧 讨论', { play: 1, publishedAt: now }),
          row('youtube', '完全不同的热门话题', { play: 1000000000000, publishedAt: now })
        ]
      }, { platform: 'reddit', items: [row('reddit', '乡村露营做饭技巧 讨论', { play: 1, publishedAt: now })] }]
    })
    now += 61_000
    const second = await service.refresh({ query: '露营', force: true })
    expect(second.topics.some(topic => ['up', 'steady', 'cool'].includes(topic.trend))).toBe(true)
  })

  it('shares the TTL result and force bypasses it', async () => {
    let now = 3_000_000
    let calls = 0
    const store = makeStore()
    const cross = { search: async () => { calls += 1; return { groups: [{ platform: 'youtube', items: [row('youtube', 'a useful topic')] }] } } }
    const service = createTopicCenter({ store, cross, clock: () => now })
    await service.refresh({ query: 'topic' })
    const cached = await service.refresh({ query: 'topic' })
    expect(calls).toBe(1)
    expect(cached.cached).toBe(true)
    now += 61_000
    await service.refresh({ query: 'topic', force: true })
    expect(calls).toBe(2)
  })

  it('keeps deterministic placeholders when enrichment fails or returns malformed JSON', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [{ platform: 'youtube', items: [row('youtube', 'a useful topic')] }] }) }
    const service = createTopicCenter({ store, cross, clock: () => 4_000_000, complete: async () => '{bad json' })
    const snapshot = await service.refresh({ query: 'topic' })
    expect(snapshot.topics[0].why).toContain('个平台同时有量')
    expect(snapshot.topics[0].angles).toEqual([])
    expect(snapshot.topics[0].questions).toEqual([])
  })

  it('uses one model grouping call and applies its schema', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [{ platform: 'youtube', items: [row('youtube', '第一条 #农村', { thumbnail: 'https://img/a.jpg' }), row('youtube', '第二条', { likes: 30 })] }] }) }
    let call
    const service = createTopicCenter({
      store, cross, clock: () => 6_000_000,
      complete: async payload => {
        call = payload
        return JSON.stringify({ topics: [{ title: '农村做饭', rows: [0, 1], why: '有 2 条输入', angles: ['实测：步骤', '对比：成本', '教程：做法'], questions: ['怎么做？', '要花多少钱？'] }] })
      }
    })
    const snapshot = await service.refresh({ query: '农村' })
    expect(call.system).toContain('rows')
    expect(snapshot.topics[0].title).toBe('农村做饭')
    expect(snapshot.topics[0].angles).toHaveLength(3)
    expect(snapshot.topics[0].cover).toBe('https://img/a.jpg')
    expect(snapshot.topics[0].metrics.reads).toBe(2000)
  })

  it('keeps stable ids when model titles change and keeps thumbnail overlap in related', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [{ platform: 'youtube', items: [
      row('youtube', '一个标题', { thumbnail: 'https://img/a.jpg', play: 100 }),
      row('youtube', '另一个标题', { thumbnail: 'https://img/b.jpg', play: 90 })
    ] }] }) }
    let title = '第一名称'
    let now = 7_000_000
    const service = createTopicCenter({ store, cross, clock: () => now, complete: async () => JSON.stringify({ topics: [{ title, rows: [0, 1], why: '理由', angles: ['实测：A', '对比：B', '教程：C'], questions: ['怎么做？', '为啥？'] }] }) })
    const first = await service.refresh({ query: '标题' })
    title = '第二名称'
    store.state.topicCenter.at = 0
    now += 61_000
    const second = await service.refresh({ query: '标题', force: true })
    expect(second.topics[0].id).toBe(first.topics[0].id)
    expect(second.topics[0].related).toHaveLength(2)
  })

  it('parses subreddit and handle targets without passing handles as subreddits', async () => {
    const store = makeStore()
    let input
    const cross = { search: async options => {
      input = options
      return { groups: [{ platform: 'youtube', items: [row('youtube', '账号发布', { author: 'Creator' })] }] }
    } }
    const service = createTopicCenter({ store, cross, clock: () => 8_000_000 })
    const snapshot = await service.refresh({ query: '主题', targets: ['r/farming', 'reddit.com/r/homestead', '@Creator'] })
    expect(input.subreddits).toEqual(['farming', 'homestead'])
    expect(input.subreddits).not.toContain('@Creator')
    expect(snapshot.source.handles).toEqual(['@Creator'])
    expect(snapshot.topics[0].tags[0]).toBe('对标账号在发')
  })

  it('runs schedule extra hook even when no watch is due', async () => {
    let extras = 0
    const store = { read: async () => ({ watches: [] }), update: async () => {} }
    const schedule = createSchedule({ store, clock: () => 9_000_000, extra: async () => { extras += 1 } })
    await schedule.tick()
    expect(extras).toBe(1)
  })

  it('looks up details and returns null for unknown ids', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [{ platform: 'youtube', items: [row('youtube', 'a useful topic')] }] }) }
    const service = createTopicCenter({ store, cross, clock: () => 5_000_000 })
    const snapshot = await service.refresh({ query: 'topic' })
    expect(await service.detail(snapshot.topics[0].id)).toEqual(snapshot.topics[0])
    expect(await service.detail('missing')).toBeNull()
  })

  it('drops irrelevant Reddit rows while retaining fetched counts', async () => {
    const store = makeStore()
    const offTopic = Array.from({ length: 12 }, (_, index) => row('reddit', `USDA policy headline ${index}`, { play: 198, likes: 198, author: 'r/farming' }))
    const cross = { search: async () => ({ groups: [
      { platform: 'reddit', items: offTopic },
      { platform: 'tiktok', items: [row('tiktok', '农村赶集实拍', { play: 1000 }), row('tiktok', '农村赶集攻略', { play: 900 })] }
    ] }) }
    const service = createTopicCenter({ store, cross, clock: () => 9_000_000 })
    const snapshot = await service.refresh({ query: '农村赶集' })
    const reddit = snapshot.platformStats.find(item => item.platform === 'reddit')
    expect(reddit).toMatchObject({ fetched: 12, count: 0 })
    expect(snapshot.topics.every(topic => topic.coverage.reddit === 0)).toBe(true)
  })

  it('translates Chinese queries and merges translated YouTube rows', async () => {
    const store = makeStore()
    const calls = []
    const cross = { search: async options => {
      calls.push(options)
      return { groups: [{ platform: 'youtube', items: [row('youtube', options.query === 'rural market vlog' ? 'rural market vlog' : '农村赶集', { url: `https://yt/${options.query}` })] }] }
    } }
    const service = createTopicCenter({
      store, cross, clock: () => 10_000_000,
      complete: async payload => payload.system.startsWith('把下面') ? '{"query":"rural market vlog"}' : '{"topics":[{"title":"农村赶集","rows":[0],"why":"理由","angles":["实测：A","对比：B","教程：C"],"questions":["怎么做？","哪里看？"]}]}'
    })
    const snapshot = await service.refresh({ query: '农村赶集' })
    expect(calls.some(call => call.query === 'rural market vlog')).toBe(true)
    expect(snapshot.platformStats.find(item => item.platform === 'youtube').fetched).toBe(2)
  })

  it('skips translation for English queries and cleans hashtag fallback titles', async () => {
    const store = makeStore()
    const cross = { search: async options => ({ groups: [{ platform: 'tiktok', items: [row('tiktok', '#万万没想到#社会百态#热点', { url: `https://tt/${options.query}` })] }] }) }
    const service = createTopicCenter({ store, cross, clock: () => 11_000_000 })
    const snapshot = await service.refresh({ query: 'social news' })
    expect(snapshot.topics[0].title).toBe('万万没想到·社会百态')
  })
})

describe('topic center source switches', () => {
  const ctxless = () => ({ store: makeStore(), clock: () => 1_000_000 })

  it('searches only the saved sources and remembers new ones without scanning', async () => {
    const calls = []
    const cross = { search: async options => { calls.push(options.platforms); return { groups: [] } } }
    const { store } = ctxless()
    let now = 1_000_000
    const service = createTopicCenter({ store, cross, clock: () => now })

    const first = await service.refresh({ query: 'rural market' })
    expect(calls[0]).toEqual(['youtube', 'tiktok', 'reddit', 'x'])
    expect(first.sources).toEqual(['youtube', 'tiktok', 'reddit', 'x'])

    /** Turning a source off is a setting, so it must not reach Monid. */
    const patched = await service.settings({ sources: ['youtube', 'tiktok'] })
    expect(patched.sources).toEqual(['youtube', 'tiktok'])
    expect(calls).toHaveLength(1)

    /** The force guard only blocks repeats inside 60s; past that a forced scan must honour the new pick. */
    now += 5 * 60_000
    const second = await service.refresh({ query: 'rural market', force: true })
    expect(calls[1]).toEqual(['youtube', 'tiktok'])
    expect(second.sources).toEqual(['youtube', 'tiktok'])
  })

  it('refuses to save an empty source list', async () => {
    const cross = { search: async () => ({ groups: [] }) }
    const { store, clock } = ctxless()
    const service = createTopicCenter({ store, cross, clock })
    const patched = await service.settings({ sources: [] })
    expect(patched.sources).toEqual(['youtube', 'tiktok', 'reddit', 'x'])
  })

  it('keeps interval settings from touching the network', async () => {
    let calls = 0
    const cross = { search: async () => { calls += 1; return { groups: [] } } }
    const { store, clock } = ctxless()
    const service = createTopicCenter({ store, cross, clock })
    await service.settings({ intervalMinutes: 30 })
    expect(calls).toBe(0)
  })
})

describe('honest counters', () => {
  it('leaves plays/likes null when no surviving row reported them', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [
      { platform: 'reddit', items: [row('reddit', 'USDA policy headline', { play: null, likes: 198, author: 'r/farming' })] },
      { platform: 'tiktok', items: [row('tiktok', '农村赶集实拍', { play: 5000, likes: 300 })] }
    ] }) }
    const service = createTopicCenter({ store, cross, clock: () => 12_000_000 })
    const snapshot = await service.refresh({ query: '农村赶集' })
    const reddit = snapshot.platformStats.find(item => item.platform === 'reddit')
    /** Fetched but unused: the card must not quote the unrelated post's score. */
    expect(reddit).toMatchObject({ fetched: 1, count: 0, likes: null, plays: null })
    const tiktok = snapshot.platformStats.find(item => item.platform === 'tiktok')
    expect(tiktok.likes).toBe(300)
    expect(tiktok.plays).toBe(5000)
  })

  it('strips hashtags from the source card detail line', async () => {
    const store = makeStore()
    const cross = { search: async () => ({ groups: [
      { platform: 'tiktok', items: [row('tiktok', '#农村生活 #赶集', { play: 9000, likes: 500 })] }
    ] }) }
    const service = createTopicCenter({ store, cross, clock: () => 13_000_000 })
    const snapshot = await service.refresh({ query: '农村赶集' })
    const tiktok = snapshot.platformStats.find(item => item.platform === 'tiktok')
    expect(tiktok.topTitle).not.toContain('#')
    expect(snapshot.topics[0].angle).not.toContain('#')
  })
})
