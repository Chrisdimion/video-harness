import { WorkbenchError } from './errors.js'
import { LIMITS } from './store.js'
import { PLATFORM_LABELS } from './cross.js'

const PLATFORMS = ['youtube', 'tiktok', 'reddit', 'x']
const WEIGHTS = { youtube: 1, tiktok: 1, reddit: 0.8, x: 0.5 }
/**
 * Topic ideation, not a news feed: a month-old 2.5M-view video is still good evidence of what works,
 * so the half-life is measured in weeks and the floor keeps old hits from vanishing.
 */
const HALF_LIFE_MS = 14 * 24 * 60 * 60 * 1000
const DECAY_FLOOR = 0.15
const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'how', 'what', 'why', 'you', 'your',
  'are', 'was', 'has', 'have', 'into', 'about', '在', '的', '了', '和', '与', '是', '我', '你',
  '这', '那', '如何', '什么', '为什么', '一个', '可以', '怎么', '以及'
])

const cleanText = (value, limit = 240) => typeof value === 'string'
  ? value.replace(/[\0-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim().slice(0, limit)
  : ''

const finite = value => typeof value === 'number' && Number.isFinite(value) ? value : null
const timestamp = value => {
  if (finite(value) !== null) return value
  if (typeof value === 'string' && Number.isFinite(Date.parse(value))) return Date.parse(value)
  return null
}
const nonNegative = value => finite(value) !== null && value >= 0 ? value : 0
const titleOf = row => cleanText(row?.title || row?.text, 240)
const platformOf = row => PLATFORMS.includes(row?.platform) ? row.platform : ''

export function topicTokens(value) {
  const source = cleanText(value, 500).toLocaleLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/www\.\S+/g, ' ')
    .replace(/[^\p{L}\p{N}\u3400-\u9fff]+/gu, ' ')
  const result = new Set()
  for (const part of source.split(/\s+/).filter(Boolean)) {
    if (/^[\u3400-\u9fff]+$/u.test(part)) {
      if (part.length >= 2 && !STOPWORDS.has(part)) result.add(part)
      for (let index = 0; index < part.length - 1; index += 1) {
        const pair = part.slice(index, index + 2)
        if (!STOPWORDS.has(pair)) result.add(pair)
      }
    } else if (part.length >= 3 && !STOPWORDS.has(part)) result.add(part)
  }
  return [...result]
}

function tokens(value, excluded = []) {
  const blocked = new Set(excluded.flatMap(item => topicTokens(item)))
  return topicTokens(value).filter(token => !blocked.has(token))
}

function compactTitle(value) {
  return cleanText(value, 500).toLocaleLowerCase().replace(/https?:\/\/\S+/g, '').replace(/[^\p{L}\p{N}\u3400-\u9fff]+/gu, '')
}

function withoutQuery(value, query) {
  let result = cleanText(value, 500)
  for (const token of topicTokens(query)) result = result.replaceAll(token, ' ')
  return result
}

function hasPhrase(left, right) {
  const a = compactTitle(left)
  const b = compactTitle(right)
  if (!a || !b) return false
  const chinese = /[\u3400-\u9fff]/u.test(a) && /[\u3400-\u9fff]/u.test(b)
  const minimum = chinese ? 6 : 12
  if (a.length < minimum || b.length < minimum) return false
  return a.includes(b) || b.includes(a)
}

function similar(left, right) {
  if (hasPhrase(left.phraseTitle || left.title, right.phraseTitle || right.title)) return true
  const a = new Set(left.tokens)
  const b = new Set(right.tokens)
  if (!a.size || !b.size) return false
  const intersection = [...a].filter(token => b.has(token)).length
  return intersection / new Set([...a, ...b]).size >= 0.28
}

function hash(value) {
  let result = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return (result >>> 0).toString(36)
}

function topicId(cluster) {
  const top = [...(cluster.rows || [])].sort(rowSort)[0]
  return `topic-${hash(top?.url || [...cluster.tokens].sort().join('|'))}`
}

function rowEngagement(row) {
  return nonNegative(row.play) + 2 * nonNegative(row.likes) + 3 * nonNegative(row.comments)
}

function recency(row, now) {
  const published = finite(row.publishedAt)
  if (published === null || !Number.isFinite(now) || now <= published) return 1
  return Math.max(DECAY_FLOOR, Math.pow(0.5, Math.max(0, now - published) / HALF_LIFE_MS))
}

function rowSort(left, right) {
  return (nonNegative(right.play) - nonNegative(left.play))
    || (nonNegative(right.likes) - nonNegative(left.likes))
    || titleOf(left).localeCompare(titleOf(right))
}

function normaliseRow(row, order, query = '') {
  const platform = platformOf(row)
  const title = titleOf(row)
  if (!platform || !title) return null
  return {
    ...row,
    platform,
    title,
    phraseTitle: withoutQuery(title, query),
    author: cleanText(row.author, 120),
    url: cleanText(row.url, 600),
    thumbnail: cleanText(row.thumbnail || row.thumbnailUrl, 600),
    play: finite(row.play),
    likes: finite(row.likes),
    comments: finite(row.comments),
    publishedAt: timestamp(row.publishedAt),
    _order: order,
    tokens: tokens(title, [query])
  }
}

function clusterRows(groups, query = '') {
  const rows = []
  for (const group of Array.isArray(groups) ? groups : []) {
    for (const item of Array.isArray(group?.items) ? group.items : []) {
      const row = normaliseRow({ ...item, platform: item?.platform || group?.platform }, rows.length, query)
      if (row) rows.push(row)
    }
  }
  const parent = rows.map((_, index) => index)
  const find = index => {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]]
      index = parent[index]
    }
    return index
  }
  const join = (left, right) => {
    const a = find(left)
    const b = find(right)
    if (a !== b) parent[b] = a
  }
  for (let left = 0; left < rows.length; left += 1) {
    for (let right = left + 1; right < rows.length; right += 1) {
      if (similar(rows[left], rows[right])) join(left, right)
    }
  }
  const clusters = []
  const byRoot = new Map()
  rows.forEach((row, index) => {
    const root = find(index)
    let cluster = byRoot.get(root)
    if (!cluster) {
      cluster = { rows: [], tokens: new Set(), first: index }
      byRoot.set(root, cluster)
      clusters.push(cluster)
    }
    cluster.rows.push(row)
    row.tokens.forEach(token => cluster.tokens.add(token))
  })
  return clusters
}

export function scoreTopics(clusters, now = Date.now()) {
  const source = Array.isArray(clusters) ? clusters : []
  const scored = source.map((cluster, index) => {
    const rows = Array.isArray(cluster?.rows) ? cluster.rows : []
    const platforms = new Set(rows.map(row => platformOf(row)).filter(Boolean))
    const engagement = rows.reduce((sum, row) => sum + rowEngagement(row) * (WEIGHTS[row.platform] || 0.5) * recency(row, now), 0)
    const raw = engagement * (1 + 0.25 * Math.max(0, platforms.size - 1))
    const heat = Math.min(9999, Math.round(Math.sqrt(raw) * 2 * 10) / 10)
    return { ...cluster, rows, platforms, engagement, rawScore: raw, _index: index, id: cluster.id || topicId(cluster), heat }
  })
  return scored.map(item => ({ ...item, score: item.rawScore }))
}

function compactNumber(value) {
  if (finite(value) === null) return ''
  if (value >= 100000000) return `${Math.round(value / 10000000) / 10}亿`
  if (value >= 10000) return `${Math.round(value / 1000) / 10}万`
  return String(Math.round(value))
}

function stripDecoration(value) {
  /** Hashtags are stripped wherever they sit: a TikTok caption can be nothing but a run of them. */
  return cleanText(value, 400).replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/#[\p{L}\p{N}_-]+/gu, ' ').replace(/\s+/g, ' ').trim()
}

function fallbackTitle(cluster) {
  const title = cleanText([...cluster.rows].sort(rowSort)[0]?.title || '', 400)
  return readableTitle(title)
}

/** A caption can be nothing but hashtags; the bodies still read better than the raw runs. */
function readableTitle(value) {
  const title = cleanText(value, 400)
  const hashBodies = [...title.matchAll(/#([\p{L}\p{N}_-]+)/gu)].map(match => match[1]).filter(Boolean)
  const firstHash = title.indexOf('#')
  const beforeHash = firstHash >= 0 ? title.slice(0, firstHash).trim() : title
  const remainder = stripDecoration(firstHash >= 0 ? title.slice(firstHash) : title)
  if (beforeHash.length >= 6) return beforeHash.slice(0, 40)
  if (remainder.length >= 6) return remainder.slice(0, 40)
  if (hashBodies.length) return hashBodies.slice(0, 2).join('·').slice(0, 40)
  return stripDecoration(title).slice(0, 40)
}

/** The card's one-line detail: same cleanup, but it may be longer than a title. */
function sourceTitle(row) {
  const raw = cleanText(row?.title || row?.text, 120)
  if (!raw) return ''
  const clean = stripDecoration(raw)
  if (clean.length >= 6) return clean.slice(0, 120)
  return readableTitle(raw).slice(0, 120)
}

function makeTags(cluster, handles = []) {
  const tags = []
  const normalizedHandles = handles.map(handle => handle.replace(/^@/, '').toLocaleLowerCase())
  if (cluster.rows.some(row => normalizedHandles.includes(cleanText(row.author, 120).replace(/^@/, '').toLocaleLowerCase()))) tags.push('对标账号在发')
  if (cluster.platforms.size >= 2) tags.push('多平台')
  const top = [...cluster.rows].sort(rowSort)[0]
  if (top?.platform === 'youtube' && nonNegative(top.play) > 0) tags.push('YouTube 高播放')
  if (cluster.platforms.has('reddit')) tags.push('Reddit 热议')
  if (cluster.platforms.has('tiktok') && !tags.includes('多平台')) tags.push('TikTok 热门')
  return tags.slice(0, 3)
}

function representative(row) {
  return {
    platform: row.platform, title: row.title, author: row.author, url: row.url, thumbnail: row.thumbnail,
    play: row.play, likes: row.likes, comments: row.comments, publishedAt: row.publishedAt
  }
}

function related(row) {
  const ratio = finite(row.likes) !== null && finite(row.play) !== null && row.play > 0 ? row.likes / row.play : null
  const note = finite(row.play) !== null ? `${compactNumber(row.play)} 播放` : finite(row.likes) !== null ? `${compactNumber(row.likes)} 赞` : ''
  return { platform: row.platform, title: row.title, author: row.author, url: row.url, thumbnail: row.thumbnail, play: row.play, ratio, note }
}

function clusterMetrics(rows) {
  const plays = rows.map(row => finite(row.play)).filter(value => value !== null)
  const likes = rows.map(row => finite(row.likes)).filter(value => value !== null)
  return {
    reads: plays.length ? plays.reduce((sum, value) => sum + value, 0) : null,
    likes: likes.length ? likes.reduce((sum, value) => sum + value, 0) : null,
    posters: new Set(rows.map(row => row.author).filter(Boolean)).size
  }
}

function representativeRows(rows) {
  const groups = new Map()
  for (const row of [...rows].sort(rowSort)) {
    if (!groups.has(row.platform)) groups.set(row.platform, [])
    groups.get(row.platform).push(row)
  }
  const platforms = [...groups.keys()].sort((left, right) => rowSort(groups.get(right)[0], groups.get(left)[0]))
  const result = []
  while (result.length < 4 && platforms.some(platform => groups.get(platform).length)) {
    for (const platform of platforms) {
      const next = groups.get(platform).shift()
      if (next) result.push(next)
      if (result.length >= 4) break
    }
  }
  return result.map(representative)
}

function topicFromCluster(cluster, now, previous, existingTitles, handles = []) {
  const id = cluster.id || topicId(cluster)
  const rows = [...cluster.rows].sort(rowSort)
  const phrase = fallbackTitle(cluster)
  const previousHeat = previous.get(id)
  const heat = Number.isFinite(cluster.heat) ? cluster.heat : 0
  let trend = 'steady'
  if (previousHeat === undefined) trend = heat >= 500 ? 'up' : 'steady'
  else if (heat >= previousHeat * 1.12) trend = 'up'
  else if (heat <= previousHeat * 0.88) trend = 'cool'
  const platforms = [...cluster.platforms]
  const topPlatform = rows[0]?.platform || platforms[0] || 'youtube'
  const n = platforms.length
  const tried = [...existingTitles].some(existing => {
    const existingText = compactTitle(existing)
    if (!existingText) return false
    return compactTitle(phrase).length >= 6 && existingText.includes(compactTitle(phrase))
      || rows.some(row => {
        const candidate = compactTitle(row.title)
        return candidate.length >= 6 && (existingText.includes(candidate) || candidate.includes(existingText))
      })
  })
  const fit = platforms.length >= 2 || heat >= 600 ? 'good' : heat >= 250 ? 'stretch' : 'avoid'
  const representatives = representativeRows(rows)
  const relatedItems = rows.filter(row => row.thumbnail).slice(0, 6).map(related)
  const cover = rows.find(row => row.thumbnail)?.thumbnail || ''
  return {
    /** The one-line subtitle is the most-played row's title with hashtags stripped, never the raw caption wall. */
    id, title: cleanText(phrase || rows[0]?.title, 40), angle: cleanText(stripDecoration(rows[0]?.title) || phrase, 60),
    tags: makeTags(cluster, handles), heat, trend, fit, tried, cover, metrics: clusterMetrics(rows),
    coverage: { x: 0, youtube: 0, tiktok: 0, reddit: 0, ...Object.fromEntries(platforms.map(platform => [platform, rows.filter(row => row.platform === platform).length])) },
    updatedAt: now, why: `${cleanText(phrase || rows[0]?.title, 80)} 在 ${n} 个平台同时有量，${PLATFORM_LABELS[topPlatform] || topPlatform} 最热。`,
    representative: representatives, angles: [], questions: [], related: relatedItems
  }
}

function modelText(value) {
  if (typeof value === 'string') return value
  if (typeof value?.text === 'string') return value.text
  if (typeof value?.content === 'string') return value.content
  if (Array.isArray(value?.content)) return value.content.map(item => item?.text || '').join('')
  return ''
}

function parseGrouping(value, count) {
  const text = modelText(value).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const parsed = typeof value === 'object' && value && !Array.isArray(value) ? value : JSON.parse(text)
  if (!Array.isArray(parsed?.topics)) throw new Error('invalid grouping')
  const used = new Set()
  const groups = []
  for (const item of parsed.topics.slice(0, 12)) {
    if (!item || !Array.isArray(item.rows) || !item.rows.length || new Set(item.rows).size !== item.rows.length || item.rows.some(index => !Number.isInteger(index) || index < 0 || index >= count || used.has(index))) throw new Error('invalid grouping rows')
    const indices = item.rows
    indices.forEach(index => used.add(index))
    const title = cleanText(item.title, 24)
    const why = cleanText(item.why, 90)
    if (!title || !why || typeof item.title !== 'string' || item.title.trim().length > 24 || typeof item.why !== 'string' || item.why.trim().length > 90) throw new Error('invalid grouping title')
    const angles = Array.isArray(item.angles)
      ? item.angles.map(value => {
        if (typeof value !== 'string' || value.trim().length > 120) throw new Error('invalid grouping angles')
        return cleanText(value, 120)
      }).filter(value => /^[^：:]{2,8}[：:]/u.test(value)).slice(0, 4)
      : []
    const questions = Array.isArray(item.questions)
      ? item.questions.map(value => {
        if (typeof value !== 'string' || value.trim().length > 120) throw new Error('invalid grouping questions')
        return cleanText(value, 120)
      }).filter(Boolean).slice(0, 3)
      : []
    if (angles.length < 3 || questions.length < 2) throw new Error('invalid grouping enrichment')
    groups.push({ title, rows: indices, why, angles, questions })
  }
  return { groups, used }
}

async function modelCall({ ctx, complete, prompt, signal, system = groupingSystem() }) {
  if (typeof complete === 'function') {
    return complete({ system, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }], maxTokens: 4096 }, signal)
  }
  const llm = ctx?.get?.('llm') || ctx?.llm
  const defaults = ctx?.get?.('agentDefaultModel') || ctx?.agentDefaultModel
  let selection = null
  try { selection = defaults?.currentSelection?.() } catch {}
  if (!llm?.prepareCall || !selection?.provider || !selection.model) throw new WorkbenchError('Choose a default model first.', 409, 'MODEL_REQUIRED')
  const call = await llm.prepareCall({ provider: selection.provider, model: selection.model, maxTokens: 4096 }, signal, (controls, model) => ({
    ...controls, maxTokens: Math.min(model?.defaultMaxTokens || 4096, 4096)
  }))
  let output = ''
  const blocks = []
  let finish = null
  for await (const chunk of call.stream({
    ...call.config, system, signal,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }]
  })) {
    if (chunk.type === 'text-delta') output += chunk.text || ''
    if (chunk.type === 'block-end' && chunk.block?.type === 'text') blocks.push([chunk.index ?? blocks.length, chunk.block.text || ''])
    if (chunk.type === 'finish') finish = chunk.reason
  }
  if (!finish || finish.kind !== 'stop') throw new Error('model stream did not finish')
  return blocks.length ? blocks.sort((left, right) => left[0] - right[0]).map(item => item[1]).join('') : output
}

function groupingSystem() {
  return '你是短视频选题策划。只输出 JSON，格式为 {"topics":[{"title":"≤24 个中文字的选题名","rows":[0,3,7],"why":"≤90 字，只能引用输入里的数字","angles":["实测：…","对比：…","教程：…"],"questions":["观众可能追问的问题"]}]}。最多12个topic，每个输入行最多使用一次，每个topic至少一行。中文输出；angles每项必须以2-4字标签和“：”开头，共3-4项；questions为2-3个观众可能追问的问题。'
}

async function modelGroups(rows, query, options) {
  const selected = [...rows].sort(rowSort).slice(0, 48)
  const prompt = `${groupingSystem()}\n用户定位关键词：${query}${options.translation ? `\n英文搜索提示：${options.translation}` : ''}\n输入行：${JSON.stringify(selected.map((row, index) => ({
    i: index, p: row.platform, t: cleanText(row.title, 100), play: row.play, likes: row.likes, comments: row.comments
  })))}`
  const parsed = parseGrouping(await modelCall({ ...options, prompt }), selected.length)
  return {
    groups: parsed.groups.map(group => ({ ...group, rows: group.rows.map(index => selected[index]) })),
    used: new Set([...parsed.used].map(index => selected[index]))
  }
}

async function translateQuery(query, options) {
  if (!/[\u3400-\u9fff]/u.test(query)) return ''
  const system = '把下面的中文选题方向翻译成 1 条适合在 YouTube 搜索的英文关键词，只输出 JSON {"query":"..."}，不超过 8 个词，保留专有名词。'
  try {
    const output = await modelCall({ ...options, system, prompt: `${system}\n中文选题方向：${query}` })
    const text = modelText(output).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    const parsed = JSON.parse(text)
    return typeof parsed?.query === 'string' && parsed.query.trim().split(/\s+/).length <= 8 ? cleanText(parsed.query, 100) : ''
  } catch {
    return ''
  }
}

function targetInfo(rawTargets) {
  const targets = Array.isArray(rawTargets) ? rawTargets.map(value => cleanText(value, 100)).filter(Boolean).slice(0, 12) : []
  const subreddits = []
  const handles = []
  for (const target of targets) {
    const subreddit = target.match(/^(?:r\/|(?:https?:\/\/)?(?:www\.)?reddit\.com\/r\/)([A-Za-z0-9_-]+)/i)
    if (subreddit && !subreddits.includes(subreddit[1])) subreddits.push(subreddit[1])
    if (target.startsWith('@')) handles.push(target)
  }
  return { targets, subreddits: subreddits.slice(0, 3), handles }
}

export function rowRelevant(row, { query = '', peers = [], handles = [], subreddits = [] } = {}) {
  const queryTokens = new Set(topicTokens(query))
  const rowTokens = new Set(topicTokens(row.title))
  if ([...rowTokens].some(token => queryTokens.has(token))) return true
  if (peers.some(peer => {
    const peerTokens = new Set(peer.tokens || topicTokens(peer.title))
    return [...rowTokens].filter(token => peerTokens.has(token)).length >= 2
  })) return true
  const author = cleanText(row.author, 120).replace(/^@/, '').toLocaleLowerCase()
  if (handles.some(handle => handle.replace(/^@/, '').toLocaleLowerCase() === author)) return true
  const subreddit = author.replace(/^r\//i, '').toLocaleLowerCase()
  return subreddits.some(value => value.toLocaleLowerCase() === subreddit)
}

function modelClusters(groupedRows, leftovers) {
  const clusters = groupedRows.map(group => ({
    rows: group.rows,
    tokens: new Set(group.rows.flatMap(row => row.tokens)),
    id: topicId({ rows: group.rows, tokens: new Set() }),
    model: group
  }))
  for (const row of leftovers) clusters.push({ rows: [row], tokens: new Set(row.tokens) })
  return clusters
}

function plain(value) {
  return JSON.parse(JSON.stringify(value, (_, item) => item === undefined ? null : item))
}

function clampInterval(value, fallback = 120) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(1440, Math.max(60, Math.round(number / 30) * 30))
}

export function createTopicCenter({ ctx = null, store, cross, clock = Date.now, logger, complete } = {}) {
  let inFlight = null
  const getState = async () => {
    const state = await store.read()
    return state?.topicCenter && typeof state.topicCenter === 'object' ? plain(state.topicCenter) : {
      at: 0, scanning: false, source: { query: '', targets: [], subreddits: [], handles: [] }, sources: [...PLATFORMS],
      platformStats: [], topics: [], intervalMinutes: 120, enabled: true
    }
  }
  const save = snapshot => store.update(state => { state.topicCenter = plain(snapshot) })
  const refresh = (options = {}, signal) => {
    if (inFlight) return inFlight
    inFlight = (async () => {
      const previous = await getState()
      const query = cleanText(options.query ?? previous.source?.query, 120)
      const intervalMinutes = clampInterval(options.intervalMinutes, clampInterval(previous.intervalMinutes))
      const enabled = options.enabled === undefined ? previous.enabled !== false : options.enabled === true
      if (!query) {
        if (options.intervalMinutes !== undefined || options.enabled !== undefined) {
          const settingsOnly = { ...previous, intervalMinutes, enabled }
          await save(settingsOnly)
          return plain(settingsOnly)
        }
        throw new WorkbenchError('请输入选题关键词。', 400, 'TOPIC_QUERY_REQUIRED')
      }
      const age = clock() - (Number(previous.at) || 0)
      if (previous.at && age < 60_000 && options.force) {
        return plain({ ...previous, intervalMinutes, enabled, cached: true })
      }
      if (!options.force && previous.at && age < 15 * 60_000) {
        const cached = { ...previous, intervalMinutes, enabled, cached: true }
        if (intervalMinutes !== previous.intervalMinutes || enabled !== previous.enabled) await save(cached)
        return plain(cached)
      }
      /** The chosen lanes are remembered, so a scan by interval keeps using the same sources. */
      const wanted = Array.isArray(options.platforms) ? options.platforms : previous.sources
      const picked = (Array.isArray(wanted) ? wanted : PLATFORMS).filter(platform => PLATFORMS.includes(platform))
      const sources = picked.length ? picked : [...PLATFORMS]
      const info = targetInfo(options.targets === undefined ? previous.source?.targets : options.targets)
      await save({ ...previous, scanning: true, intervalMinutes, enabled })
      const translation = await translateQuery(query, { ctx, complete, signal })
      let result
      try {
        result = await cross.search({
          query, platforms: sources, targets: info.targets, handles: info.handles, subreddits: info.subreddits, limit: 12,
          queries: Object.fromEntries(sources.map(platform => [platform, query]))
        }, signal)
      } catch (error) {
        if (error?.code === 'CROSS_QUOTA' || error?.code === 'CROSS_KEY_REQUIRED') throw error
        throw error instanceof WorkbenchError ? error : new WorkbenchError('选题中心刷新失败。', 502, 'TOPIC_CENTER_FAILED')
      }
      let groups = Array.isArray(result?.groups) ? result.groups : []
      if (translation) {
        try {
          const translated = await cross.search({ query: translation, platforms: ['youtube'], limit: 12 }, signal)
          const translatedGroup = translated?.groups?.find(group => group.platform === 'youtube')
          const youtube = groups.find(group => group.platform === 'youtube')
          if (translatedGroup) {
            const seen = new Set((youtube?.items || []).map(item => item.url).filter(Boolean))
            const additions = (translatedGroup.items || []).filter(item => !item.url || !seen.has(item.url)).map(item => ({ ...item, platform: 'youtube' }))
            if (youtube) youtube.items = [...(youtube.items || []), ...additions]
            else groups = [...groups, { ...translatedGroup, platform: 'youtube', items: additions }]
          }
        } catch (error) {
          logger?.warn?.('video-workbench: translated YouTube lane skipped; message=%s', error?.message || error)
        }
      }
      const allRows = groups.flatMap(group => (Array.isArray(group.items) ? group.items : []).map(item => ({ ...item, platform: item?.platform || group.platform })))
        .map((row, index) => normaliseRow(row, index, query)).filter(Boolean)
      const peers = allRows.filter(row => ['youtube', 'tiktok', 'x'].includes(row.platform))
      const rows = allRows.filter(row => rowRelevant(row, { query, peers, handles: info.handles, subreddits: info.subreddits }))
      let grouped = null
      try { grouped = await modelGroups(rows, query, { ctx, complete, signal, translation }) } catch (error) {
        logger?.warn?.('video-workbench: topic-center grouping skipped; message=%s', error?.message || error)
      }
      /** Clustering runs on the relevance-filtered rows; the raw groups still feed the source cards. */
      const deterministic = clusterRows([{ platform: 'mixed', items: rows }], query)
      const groupedRows = grouped?.groups || []
      const used = grouped ? new Set(groupedRows.flatMap(group => group.rows)) : new Set()
      /**
       * When the model already grouped the material, the rows it left over are the leftovers of the topic
       * set — a single unmatched video becomes a "#乡村生活"-style title with no angle. Only keep the
       * meaningful ones (cross-platform, or heavy enough to stand alone).
       */
      const leftovers = grouped
        ? rows.filter(row => !used.has(row)).filter(row => {
          const play = nonNegative(row.play)
          const likes = nonNegative(row.likes)
          return play >= 300_000 || likes >= 5_000
        })
        : rows
      const sourceClusters = grouped ? modelClusters(groupedRows, leftovers) : deterministic
      const clusters = scoreTopics(sourceClusters, clock())
      const oldById = new Map((Array.isArray(previous.topics) ? previous.topics : []).map(topic => [topic.id, topic.heat]))
      const existingTitles = (await store.read()).topics?.flatMap(set => set?.items?.map(item => item?.title) || []) || []
      const topics = clusters.slice().sort((left, right) => right.heat - left.heat || left._index - right._index).slice(0, LIMITS.topicCenter)
        .map(cluster => {
          const topic = topicFromCluster(cluster, clock(), oldById, existingTitles, info.handles)
          if (cluster.model) {
            topic.title = cluster.model.title || topic.title
            topic.why = cluster.model.why || topic.why
            topic.angles = cluster.model.angles
            topic.questions = cluster.model.questions
          }
          return topic
        })
      const platformStats = groups.map(group => {
        const items = Array.isArray(group.items) ? group.items : []
        const relevant = rows.filter(row => row.platform === group.platform)
        /** Totals follow the rows the scan actually uses: a subreddit's unrelated hot posts must not inflate the card. */
        const plays = relevant.map(item => finite(item.play)).filter(value => value !== null)
        const likes = relevant.map(item => finite(item.likes)).filter(value => value !== null)
        const status = group.error === 'CROSS_KEY_REQUIRED' ? 'key' : group.error ? 'error' : 'ok'
        return {
          platform: group.platform, count: relevant.length, fetched: items.length, error: group.error || null, at: clock(), status, label: PLATFORM_LABELS[group.platform] || group.platform,
          /** Hashtag walls are useless in a one-line card detail; fall back to the raw title only if nothing is left. */
          topTitle: sourceTitle(relevant[0] || items[0]),
          plays: plays.length ? plays.reduce((sum, value) => sum + value, 0) : null,
          likes: likes.length ? likes.reduce((sum, value) => sum + value, 0) : null, unit: group.platform === 'reddit' ? '赞' : '播放'
        }
      })
      const snapshot = {
        at: clock(), scanning: false, source: { query, targets: info.targets, subreddits: info.subreddits, handles: info.handles }, sources, platformStats, topics,
        intervalMinutes, enabled
      }
      await save(snapshot)
      return plain(snapshot)
    })().catch(async error => {
      await store.update(state => { if (state.topicCenter) state.topicCenter.scanning = false }).catch(() => {})
      if (error instanceof WorkbenchError && ['TOPIC_QUERY_REQUIRED', 'CROSS_QUOTA', 'CROSS_KEY_REQUIRED'].includes(error.code)) throw error
      logger?.warn?.('video-workbench: topic-center refresh failed; message=%s', error?.message || error)
      throw new WorkbenchError('选题中心刷新失败。', 502, 'TOPIC_CENTER_FAILED')
    }).finally(() => { inFlight = null })
    return inFlight
  }
  return {
    async get() { return getState() },
    refresh,
    async detail(id) {
      const snapshot = await getState()
      return snapshot.topics?.find(topic => topic.id === id) || null
    },
    async settings({ intervalMinutes, enabled, sources } = {}) {
      const snapshot = await getState()
      const picked = Array.isArray(sources) ? sources.filter(platform => PLATFORMS.includes(platform)) : null
      const next = {
        ...snapshot,
        intervalMinutes: clampInterval(intervalMinutes, clampInterval(snapshot.intervalMinutes)),
        enabled: enabled === undefined ? snapshot.enabled !== false : enabled === true,
        sources: picked && picked.length ? picked : Array.isArray(snapshot.sources) && snapshot.sources.length ? snapshot.sources : [...PLATFORMS]
      }
      await save(next)
      return plain(next)
    },
    async plan() {
      const snapshot = await getState()
      const intervalMinutes = clampInterval(snapshot.intervalMinutes)
      const enabled = snapshot.enabled !== false
      return { intervalMinutes, enabled, nextAt: enabled && snapshot.at ? snapshot.at + intervalMinutes * 60_000 : null }
    },
    async due(now = clock()) {
      const plan = await this.plan()
      const snapshot = await getState()
      return plan.enabled && Boolean(snapshot.source?.query) && Number.isFinite(plan.nextAt) && now >= plan.nextAt
    }
  }
}

export { clusterRows }
