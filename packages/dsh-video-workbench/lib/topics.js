import { randomUUID } from 'node:crypto'
import { WorkbenchError } from './errors.js'
import { LIMITS } from './store.js'
import { benchmarkDigest } from './cross.js'

export const TOPIC_SYSTEM = [
  '你是短视频选题策划。输入是看板里真实抓到的视频清单与观众需求。',
  '只输出 JSON，不要 Markdown，不要解释。每个选题都必须有输入依据，依据里的数字必须来自输入，禁止编造。',
  '标题要具体、口语化，不要用书名号堆砌；形式只能从“短视频”“图文”“长文”“串帖”中选择。',
  '输出格式为 {"notes":"…","topics":[{"title":"…","why":"…","format":"短视频","evidence":[{"bvid":"BV…","metric":"play","value":"…","label":"…"}]}]}。',
  'metric 只能是 play、velocity、ratio、engagement、favorite、comment、demand。'
].join('\n')

const BVID = /^BV[0-9A-Za-z]{10}$/
const FORMATS = new Set(['短视频', '图文', '长文', '串帖'])
const METRICS = new Set(['play', 'velocity', 'ratio', 'engagement', 'favorite', 'comment', 'demand'])

const text = (value, limit) => typeof value === 'string' ? value.replace(/[\0-\x1f\x7f]/g, '').trim().slice(0, limit) : ''
const hasValue = value => typeof value === 'string' && value.trim().length > 0

function number(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function compactNumber(value) {
  if (number(value) === null) return ''
  if (value >= 100000000) return `${Math.round(value / 10000000) / 10}亿`
  if (value >= 10000) return `${Math.round(value / 1000) / 10}万`
  return String(value)
}

function compactRate(value) {
  if (number(value) === null) return ''
  return `${Math.round(value * 1000) / 10}%`
}

function duration(value) {
  if (!Number.isFinite(value) || value < 0) return ''
  const seconds = Math.floor(value)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function field(label, value) {
  return value === '' || value === null || value === undefined ? '' : `${label}${value}`
}

function digestLine(video) {
  const parts = [
    field('', typeof video?.bvid === 'string' ? video.bvid : ''),
    field('| ', text(video?.title, 70)),
    field('| 播放', compactNumber(video?.play)),
    field('| 增速', number(video?.velocity?.perHour) === null ? '' : `${Math.round(video.velocity.perHour)}/时`),
    field('| 播放粉丝比', number(video?.playFanRatio) === null ? '' : String(Math.round(video.playFanRatio * 10) / 10)),
    field('| 互动', compactRate(video?.engagement)),
    field('| 收藏', compactRate(video?.favoriteRate ?? video?.favoriteRate)),
    field('| 时长', duration(video?.duration)),
    field('| 标签', Array.isArray(video?.tags) && video.tags.length ? video.tags.filter(tag => hasValue(tag)).join('/') : ''),
    field('| 摘要', text(video?.summary?.summary, 30)),
    field('| 角度', text(video?.summary?.angle, 30))
  ]
  return parts.filter(Boolean).join(' ')
}

function demandText(demand) {
  const groups = Array.isArray(demand?.groups) ? demand.groups : []
  const lines = ['【观众需求】']
  for (const group of groups.filter(item => item?.count > 0).slice(0, 4)) {
    const quotes = (Array.isArray(group.quotes) ? group.quotes : []).slice(0, 2).map(quote => {
      const original = text(quote?.text, 120)
      const bvid = typeof quote?.bvid === 'string' ? quote.bvid : ''
      const like = number(quote?.like)
      const suffix = bvid ? `（${bvid}${like === null ? '' : `，赞 ${like}`}）` : ''
      return `${original}${suffix}`
    }).filter(Boolean)
    if (quotes.length) lines.push(`${group.label || group.tag || '其他'} ${group.count} 条：${quotes.join('；')}`)
    else lines.push(`${group.label || group.tag || '其他'} ${group.count} 条`)
  }
  return lines.length > 1 ? lines.join('\n') : ''
}

export function buildDigest(items, { limit = 24, demand = null, focus = '', benchmark = null } = {}) {
  const source = Array.isArray(items) ? items : []
  const maximum = Number.isInteger(limit) && limit > 0 ? limit : 24
  const selected = [...source].sort((left, right) =>
    (number(right?.heat?.score) ?? -Infinity) - (number(left?.heat?.score) ?? -Infinity)
  ).slice(0, maximum)
  const lines = selected.map(digestLine).filter(Boolean)
  const prefix = hasValue(focus) ? `【我的定位】${text(focus, 200)}\n` : ''
  const benchmarkText = typeof benchmark === 'string' && benchmark ? `\n${benchmark}` : ''
  const body = `${prefix}${lines.join('\n')}${demandText(demand) ? `\n${demandText(demand)}` : ''}${benchmarkText}`
  return { text: body.slice(0, 6000), videos: selected.length, used: selected.map(item => item?.bvid).filter(Boolean) }
}

function parseJson(output) {
  const stripped = String(output ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.parse(stripped) }
  catch { throw new WorkbenchError('The model returned invalid topics.', 502, 'TOPICS_INVALID') }
}

export function parseTopics(output) {
  const value = parseJson(output)
  if (!Array.isArray(value?.topics) || value.topics.length < 1 || value.topics.length > 12) {
    throw new WorkbenchError('The model returned invalid topics.', 502, 'TOPICS_INVALID')
  }
  const items = value.topics.flatMap(topic => {
    if (!topic || typeof topic !== 'object') return []
    const title = text(topic.title, 1000)
    const why = text(topic.why, 1000)
    if (!title || title.length > 80 || !why || why.length > 200 || !Array.isArray(topic.evidence) || topic.evidence.length < 1 || topic.evidence.length > 4) return []
    const evidence = topic.evidence.map(item => {
      if (!item || typeof item !== 'object' || !BVID.test(item.bvid) || !METRICS.has(item.metric)) return null
      const valueText = text(item.value, 1000)
      const label = text(item.label, 1000)
      if (!valueText || valueText.length > 40 || !label || label.length > 40) return null
      return { bvid: item.bvid, metric: item.metric, value: valueText, label }
    })
    if (evidence.some(item => !item)) return []
    return [{ title, why, format: FORMATS.has(topic.format) ? topic.format : '短视频', evidence }]
  })
  if (!items.length) throw new WorkbenchError('The model returned invalid topics.', 502, 'TOPICS_INVALID')
  return { notes: text(value.notes, 400), items }
}

async function prepareCall(ctx, signal) {
  const llm = ctx.get?.('llm') || ctx.llm
  const defaults = ctx.get?.('agentDefaultModel') || ctx.agentDefaultModel
  let selection = null
  try { selection = defaults?.currentSelection?.() } catch {}
  if (!llm?.prepareCall || !selection?.provider || !selection.model) {
    throw new WorkbenchError('Choose a default model first.', 409, 'MODEL_REQUIRED')
  }
  /** Topics are one short JSON answer; the host still gets a configure hook so the call matches its own defaults. */
  return llm.prepareCall({ provider: selection.provider, model: selection.model, maxTokens: 4096 }, signal, (controls, model) => ({
    ...controls, maxTokens: Math.min(model?.defaultMaxTokens || 4096, 4096)
  }))
}

async function streamText(call, signal, content) {
  let deltas = ''
  const blocks = []
  let finish = null
  for await (const chunk of call.stream({
    ...call.config, system: TOPIC_SYSTEM, signal,
    messages: [{ role: 'user', content: [{ type: 'text', text: content }] }]
  })) {
    signal?.throwIfAborted?.()
    if (chunk.type === 'text-delta') deltas += chunk.text || ''
    /** Block text is authoritative; keeping both would duplicate the answer. */
    if (chunk.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') {
      blocks.push([typeof chunk.index === 'number' ? chunk.index : blocks.length, chunk.block.text])
    }
    if (chunk.type === 'finish') finish = chunk.reason
  }
  if (finish?.kind !== 'stop') {
    console.warn('[video-workbench] model stream did not finish cleanly; finish=%o output_len=%d', finish, (blocks.length ? blocks.map(part => part[1]).join('') : deltas).length)
    throw new WorkbenchError('The model did not finish.', 502, 'TOPICS_FAILED')
  }
  if (blocks.length) return blocks.slice().sort((a, b) => a[0] - b[0]).map(part => part[1]).join('')
  return deltas
}

export function createTopics({ ctx, store, clock = Date.now, view, demand: demandProvider = null, cross = null }) {
  return {
    async list() {
      return (await store.read()).topics || []
    },
    async generate({ watchId = null, limit = 24, focus = '' } = {}, signal = new AbortController().signal) {
      try {
        const board = await view(watchId || null)
        if (!Array.isArray(board?.items) || !board.items.length) {
          throw new WorkbenchError('Scan a watch first.', 409, 'TOPICS_EMPTY')
        }
        let demand = null
        try {
          const provider = demandProvider || ctx.get?.('demand') || ctx.demand
          if (provider?.groups) demand = await provider.groups({ watchId: watchId || null, limit: 6 }, signal)
        } catch {}
        let benchmark = null
        try {
          if (cross?.search) {
            const tags = board.items.slice(0, 5).flatMap(v => v.tags || [])
            const topTags = [...new Map(tags.map(tag => [tag, tags.filter(t => t === tag).length])).entries()]
              .sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0])
            const q = topTags.length ? topTags.join(' ') : (board.items[0]?.title || '').slice(0, 40)
            const result = await cross.search({ query: q, platforms: ['youtube', 'tiktok'], limit: 5 }, signal)
            const snippet = benchmarkDigest(result.groups, 4)
            if (snippet) benchmark = snippet
          }
        } catch {}
        const digest = buildDigest(board.items, { limit, demand, focus, benchmark })
        const call = await prepareCall(ctx, signal)
        const output = await streamText(call, signal, digest.text)
        let parsed
        try { parsed = parseTopics(output) }
        catch (error) {
          console.warn('[video-workbench] model output rejected; output=%s', output.slice(0, 600))
          throw error
        }
        const topicSet = {
          id: randomUUID(), at: clock(), watchId: watchId || null, notes: parsed.notes,
          digest: { videos: digest.videos, used: digest.used.slice(0, 40), demand: Boolean(demand) }, items: parsed.items
        }
        await store.update(state => {
          state.topics = [topicSet, ...(Array.isArray(state.topics) ? state.topics : [])].slice(0, LIMITS.topics)
        })
        return topicSet
      } catch (error) {
        if (error instanceof WorkbenchError) throw error
        console.warn('[video-workbench] topic call failed; code=%s message=%s', error?.code || error?.name, error?.message || error)
        throw new WorkbenchError('The model could not draft topics.', 502, 'TOPICS_FAILED')
      }
    }
  }
}
