import { describe, expect, it } from 'vitest'
import { createDemand, classifyComment, groupDemand } from '../packages/dsh-video-workbench/lib/demand.js'
import { buildDigest, createTopics, parseTopics } from '../packages/dsh-video-workbench/lib/topics.js'
import { WorkbenchError } from '../packages/dsh-video-workbench/lib/errors.js'

const bvid = index => `BV1${String(index).padStart(9, '0')}a`

function video(index, heat, overrides = {}) {
  return {
    bvid: bvid(index), title: `标题 ${index}`, heat: { score: heat }, play: 88000, fans: 12500,
    velocity: { perHour: 795 }, playFanRatio: 7, engagement: 0.067, favoriteRate: 0.031,
    duration: 306, tags: ['AI', '剪辑'], summary: { summary: '摘要', angle: '角度' }, ...overrides
  }
}

describe('topics helpers', () => {
  it('sorts and limits digest input, injects focus and demand, and truncates', () => {
    const result = buildDigest([
      video(1, 0.2), video(2, 0.9), video(3, 0.5, { title: 'x'.repeat(100), play: 0, fans: null, engagement: null, favoriteRate: null, duration: null, tags: [] })
    ], {
      limit: 2, focus: '定位\n测试', demand: { groups: [{ label: '提问', count: 12, quotes: [{ text: '怎么做', like: 88, bvid: bvid(2) }] }] }
    })
    expect(result.videos).toBe(2)
    expect(result.used).toEqual([bvid(2), bvid(3)])
    expect(result.text).toContain('【我的定位】定位测试')
    expect(result.text).toContain('【观众需求】')
    expect(result.text).toContain('提问 12 条：怎么做（')
    expect(result.text).not.toContain('null')
    expect(result.text.length).toBeLessThanOrEqual(6000)
    expect(buildDigest(Array.from({ length: 100 }, (_, index) => video(index, 1, { title: '长'.repeat(100) })), { limit: 100 }).text.length).toBe(6000)
  })

  it('parses fenced topics, drops invalid evidence, and applies format fallback', () => {
    const parsed = parseTopics('```json\n{"notes":"备注","topics":[{"title":"具体选题","why":"因为数据","format":"未知","evidence":[{"bvid":"BV1xx411c7mD","metric":"play","value":"8.8万","label":"播放高"}]},{"title":"坏证据","why":"丢弃","evidence":[{"bvid":"bad","metric":"play","value":"x","label":"坏"}]},{"title":"坏指标","why":"丢弃","evidence":[{"bvid":"BV1xx411c7mD","metric":"bad","value":"x","label":"坏"}]}]}\n```')
    expect(parsed).toEqual({
      notes: '备注',
      items: [{ title: '具体选题', why: '因为数据', format: '短视频', evidence: [{ bvid: 'BV1xx411c7mD', metric: 'play', value: '8.8万', label: '播放高' }] }]
    })
  })

  it('drops invalid topic rows and rejects empty results', () => {
    const parsed = parseTopics(JSON.stringify({
      topics: [
        { title: '无效', why: 'x', format: '图文', evidence: [{ bvid: 'bad', metric: 'play', value: '1', label: 'x' }] },
        { title: '有效', why: 'x', format: '长文', evidence: [{ bvid: 'BV1xx411c7mD', metric: 'demand', value: '12', label: '提问' }] }
      ]
    }))
    expect(parsed.items).toHaveLength(1)
    expect(() => parseTopics('{"topics":[{"title":"坏","why":"坏","evidence":[]}]}')).toThrowError(new WorkbenchError('The model returned invalid topics.', 502, 'TOPICS_INVALID'))
  })
})

describe('demand helpers', () => {
  it('classifies Chinese and English comments in all five categories', () => {
    expect(classifyComment('求推荐一个剪辑软件')).toBe('request')
    expect(classifyComment('Can I get the link?')).toBe('request')
    expect(classifyComment('下期还想看')).toBe('more')
    expect(classifyComment('please make a sequel')).toBe('more')
    expect(classifyComment('太假了，听不懂')).toBe('complaint')
    expect(classifyComment('This is boring and fake')).toBe('complaint')
    expect(classifyComment('为什么这样做？')).toBe('question')
    expect(classifyComment('How does this work?')).toBe('question')
    expect(classifyComment('很有帮助')).toBe('other')
  })

  it('groups by likes, clips quotes, and counts sampled videos', () => {
    const comments = [
      { text: '怎么做', like: 2, bvid: 'BV1xx411c7mD', title: '标题' },
      { text: '请问'.repeat(100), like: 10, bvid: 'BV1xx411c7mD', title: '长标题'.repeat(20) },
      { text: '求推荐', like: 4, bvid: 'BV1yy411c7mE', title: '推荐' },
      { text: 'x', like: 99, bvid: 'BV1yy411c7mE', title: '忽略' }
    ]
    const result = groupDemand(comments)
    expect(result.groups.find(group => group.tag === 'question').quotes[0].like).toBe(10)
    expect(result.groups.find(group => group.tag === 'question').quotes[0].text).toHaveLength(120)
    expect(result.groups.find(group => group.tag === 'question').quotes[0].title).toHaveLength(40)
    expect(result.sample).toEqual({ videos: 2, comments: 3 })
  })
})

describe('demand and topic services', () => {
  it('collects demand while surviving one video failure', async () => {
    const state = {
      watches: [{ id: 'w1', lastRun: { matched: ['BV1', 'BV2'] } }],
      videos: {
        BV1: { bvid: 'BV1', aid: 1, title: '一', play: 20 },
        BV2: { bvid: 'BV2', aid: 2, title: '二', play: 10 }
      }
    }
    const demand = createDemand({
      store: { read: async () => state },
      bili: { hotReplies: async aid => {
        if (aid === 2) throw new Error('no')
        return [{ text: '怎么做？', like: 4, replies: [{ text: '求推荐', like: 2 }] }]
      } }
    })
    const result = await demand.collect({ watchId: 'w1' })
    expect(result.sample.comments).toBe(2)
    expect(result.warnings).toHaveLength(1)
  })

  it('generates and retains at most ten topic sets', async () => {
    const state = { topics: Array.from({ length: 10 }, (_, index) => ({ id: String(index) })) }
    const store = { read: async () => state, update: async mutate => { mutate(state); return state } }
    const llm = {
      prepareCall: async options => ({
        config: options, stream: async function* () {
          yield { type: 'text-delta', text: '{"notes":"n","topics":[{"title":"选题","why":"依据","format":"图文","evidence":[{"bvid":"BV1xx411c7mD","metric":"play","value":"1","label":"播放"}]}]}' }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      })
    }
    const ctx = { get: name => name === 'llm' ? llm : name === 'agentDefaultModel' ? { currentSelection: () => ({ provider: 'p', model: 'm' }) } : null }
    const topics = createTopics({ ctx, store, clock: () => 1, view: async () => ({ items: [video(1, 1)] }) })
    const generated = await topics.generate()
    expect(generated.items[0].format).toBe('图文')
    expect(state.topics).toHaveLength(10)
    expect(state.topics[0]).toBe(generated)
  })

  it('requires a default model', async () => {
    const ctx = { get: () => null }
    const topics = createTopics({ ctx, store: { read: async () => ({ topics: [] }), update: async () => {} }, view: async () => ({ items: [video(1, 1)] }) })
    await expect(topics.generate()).rejects.toMatchObject({ code: 'MODEL_REQUIRED', status: 409 })
  })

  it('sends the prompt as structured content parts', async () => {
    const answer = '{"notes":"n","topics":[{"title":"选题","why":"依据","format":"图文","evidence":[{"bvid":"BV1xx411c7mD","metric":"play","value":"1","label":"播放"}]}]}'
    let sent = null
    const llm = {
      prepareCall: async options => ({
        config: options, stream: async function* (payload) {
          sent = payload
          yield { type: 'block-end', index: 0, block: { type: 'text', text: answer } }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      })
    }
    const ctx = { get: name => name === 'llm' ? llm : name === 'agentDefaultModel' ? { currentSelection: () => ({ provider: 'p', model: 'm' }) } : null }
    const topics = createTopics({ ctx, store: { read: async () => ({ topics: [] }), update: async () => {} }, view: async () => ({ items: [video(1, 1)] }) })
    const generated = await topics.generate()
    expect(generated.items[0].title).toBe('选题')
    expect(Array.isArray(sent.messages[0].content)).toBe(true)
    expect(sent.messages[0].content[0]).toMatchObject({ type: 'text' })
    expect(sent.messages[0].content[0].text).toContain('标题 1')
  })

  it('does not duplicate text when both deltas and blocks arrive', async () => {
    const answer = '{"notes":"n","topics":[{"title":"选题","why":"依据","format":"短视频","evidence":[{"bvid":"BV1xx411c7mD","metric":"play","value":"1","label":"播放"}]}]}'
    const llm = {
      prepareCall: async options => ({
        config: options, stream: async function* () {
          yield { type: 'text-delta', text: answer }
          yield { type: 'block-end', index: 0, block: { type: 'text', text: answer } }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      })
    }
    const ctx = { get: name => name === 'llm' ? llm : name === 'agentDefaultModel' ? { currentSelection: () => ({ provider: 'p', model: 'm' }) } : null }
    const topics = createTopics({ ctx, store: { read: async () => ({ topics: [] }), update: async () => {} }, view: async () => ({ items: [video(1, 1)] }) })
    const generated = await topics.generate()
    expect(generated.items).toHaveLength(1)
    expect(generated.items[0].format).toBe('短视频')
  })
})
