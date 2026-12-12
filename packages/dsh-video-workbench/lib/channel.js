import { WorkbenchError } from './errors.js'

const DAY_MS = 86400000

export function median(values) {
  const numbers = (Array.isArray(values) ? values : []).filter(value => Number.isFinite(value)).slice().sort((left, right) => left - right)
  if (!numbers.length) return 0
  const middle = Math.floor(numbers.length / 2)
  return numbers.length % 2 ? numbers[middle] : (numbers[middle - 1] + numbers[middle]) / 2
}

export function detectSplit(videos) {
  const durations = (Array.isArray(videos) ? videos : [])
    .map(video => Number(video?.duration))
    .filter(Number.isFinite)
    .sort((left, right) => left - right)
  const short = durations.filter(duration => duration <= 240).length
  const long = durations.length - short
  if (short >= 4 && long >= 4) return 240
  if (durations.length >= 8) return Math.round(median(durations))
  return 240
}

function playOf(video) {
  return Number.isFinite(Number(video?.play)) ? Number(video.play) : 0
}

function bucket(videos, key, label, split) {
  const selected = videos.filter(video => key === 'short' ? Number(video?.duration) <= split : Number(video?.duration) > split)
  const ranked = selected.slice().sort((left, right) => playOf(right) - playOf(left))
  return {
    key,
    label,
    count: selected.length,
    medianPlay: median(selected.map(playOf)),
    top: ranked.slice(0, 3).map(video => ({
      bvid: video?.bvid,
      title: video?.title,
      play: playOf(video),
      duration: Number.isFinite(Number(video?.duration)) ? Number(video.duration) : 0
    }))
  }
}

export function splitBuckets(videos, splitSeconds = 240) {
  const list = Array.isArray(videos) ? videos : []
  const split = Number.isFinite(Number(splitSeconds)) ? Math.round(Number(splitSeconds)) : 240
  return {
    split,
    short: bucket(list, 'short', '短片', split),
    long: bucket(list, 'long', '长片', split)
  }
}

const PATTERNS = [
  ['number', '带数字', /[0-9０-９一二三十百千万]/],
  ['question', '疑问句', /[？?]|吗|为什么|怎么|如何/],
  ['superlative', '极限词', /最|第一|顶级|唯一|天花板|史诗/],
  ['contrast', '反差', /却|但|反而|竟然|没想到|原来/],
  ['time', '时间或场景', /分钟|小时|天|年|岁|凌晨|半夜|冬天|麦收|过年|赶集/],
  ['cost', '价格', /块|元|斤|价格|免费|白嫖/]
]

export function titlePatterns(videos, { limit = 40 } = {}) {
  const selected = (Array.isArray(videos) ? videos : [])
    .filter(video => typeof video?.title === 'string' && video.title)
    .slice().sort((left, right) => playOf(right) - playOf(left))
    .slice(0, Math.max(0, Number(limit) || 0))
  const total = selected.length
  if (!total) return []
  return PATTERNS.map(([key, label, rule]) => {
    const matches = selected.filter(video => rule.test(video.title))
    return {
      key,
      label,
      count: matches.length,
      share: matches.length / total,
      samples: matches.slice(0, 2).map(video => video.title)
    }
  }).filter(item => item.count > 0).sort((left, right) => right.count - left.count)
}

function formulaContent(buckets) {
  const short = buckets.short
  const long = buckets.long
  if (!short.count && !long.count) return ''
  if (!short.count || !long.count) return `${short.count ? short.label : long.label}暂无可比较的另一类视频`
  if (short.medianPlay === long.medianPlay) return '短片与长片的中位播放相近'
  const higher = short.medianPlay > long.medianPlay ? short : long
  const lower = higher === short ? long : short
  const ratio = lower.medianPlay > 0 ? Math.round((higher.medianPlay / lower.medianPlay) * 10) / 10 : 0
  return ratio ? `${higher.label}的中位播放是${lower.label}的 ${ratio} 倍` : `${higher.label}的中位播放更高`
}

function runSamples(run) {
  if (Array.isArray(run)) return run
  if (!run || typeof run !== 'object') return []
  for (const key of ['openings', 'samples', 'transcripts', 'lines']) if (Array.isArray(run[key])) return run[key]
  if (Object.values(run).some(value => typeof value === 'string')) return Object.values(run)
  return []
}

function sampleText(sample) {
  if (typeof sample === 'string') return sample
  if (!sample || typeof sample !== 'object') return ''
  if (typeof sample.open === 'string') return sample.open
  if (typeof sample.text === 'string') return sample.text
  if (typeof sample.content === 'string') return sample.content
  if (Array.isArray(sample.lines)) return sample.lines.map(line => line?.content || '').join('')
  return ''
}

function openingFormula(run) {
  const samples = runSamples(run).map(sampleText).filter(Boolean)
  if (!samples.length) return ''
  const types = [
    ['对白', text => /["“”「」『』：:]/.test(text)],
    ['提问', text => /[？?]|吗|怎么/.test(text)],
    ['结论', text => /就是|其实|直接|一句话/.test(text)],
    ['冲突', text => /却|但|结果|没想到|翻车/.test(text)]
  ]
  const counts = types.map(([label, test]) => [label, samples.filter(text => test(text.slice(0, 60))).length])
  counts.sort((left, right) => right[1] - left[1])
  const [label, count] = counts[0]
  return count ? `${label}式开头（${count}/${samples.length} 条）` : ''
}

export function channelFormula(videos, { run = null } = {}) {
  const list = Array.isArray(videos) ? videos : []
  const buckets = splitBuckets(list)
  const patterns = titlePatterns(list)
  const top = list.slice().sort((left, right) => playOf(right) - playOf(left)).slice(0, 5)
  const dates = top.map(video => Number(video?.pubdate)).filter(value => Number.isFinite(value) && value > 0)
  const span = dates.length ? Math.max(0, Math.ceil((Math.max(...dates) - Math.min(...dates)) / DAY_MS)) : null
  const parts = {
    content: formulaContent(buckets),
    timing: span === null ? '' : `头部集中在最近 ${span} 天`,
    title: patterns.length ? patterns.slice(0, 2).map(pattern => pattern.label).join(' + ') : '',
    opening: openingFormula(run)
  }
  return { ...parts, line: Object.values(parts).filter(Boolean).join('；').slice(0, 200) }
}

export function createChannel({ bili, store, clock = Date.now, pause = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  async function resolve(name, signal) {
    const value = typeof name === 'string' ? name.trim() : ''
    if (!value) throw new WorkbenchError('Enter an uploader name or id.', 400, 'CHANNEL_INVALID')
    return bili.resolveUser(value, signal)
  }

  async function scan(watch, signal) {
    if (!watch || watch.kind !== 'channel' || !watch.channel?.mid) {
      throw new WorkbenchError('Choose an uploader.', 400, 'CHANNEL_INVALID')
    }
    const pages = Math.min(5, Math.max(1, Number.isInteger(watch.pages) ? watch.pages : 2))
    const days = Number.isFinite(Number(watch.days)) ? Number(watch.days) : 7
    const cutoff = clock() - days * DAY_MS
    const videos = []
    const seen = new Set()
    const warnings = []
    let total = 0
    let countSet = false
    let successful = 0
    let lastError = null
    let fetchedPages = 0
    for (let page = 1; page <= pages; page++) {
      if (page > 1) await pause(250)
      fetchedPages = page
      let result
      try {
        result = await bili.spaceVideos(watch.channel.mid, page, signal)
        successful += 1
        if (!countSet) {
          total = Number.isFinite(Number(result?.count)) ? Number(result.count) : 0
          countSet = true
        }
      } catch (error) {
        lastError = error
        warnings.push({ code: error?.code || 'CHANNEL_SCAN_FAILED', page })
        continue
      }
      const items = Array.isArray(result?.items) ? result.items : []
      for (const video of items) {
        if (Number(video?.pubdate) < cutoff) continue
        if (!seen.has(video?.bvid)) {
          seen.add(video?.bvid)
          videos.push(video)
        }
      }
      const dates = items.map(video => Number(video?.pubdate)).filter(Number.isFinite)
      if (!items.length || dates.some(date => date < cutoff)) break
    }
    if (!successful) {
      if (lastError instanceof WorkbenchError) throw lastError
      throw new WorkbenchError('The uploader videos could not be loaded.', 502, 'CHANNEL_SCAN_FAILED')
    }
    const analysis = videos.length >= 3
      ? { buckets: splitBuckets(videos), patterns: titlePatterns(videos), formula: channelFormula(videos) }
      : null
    return { videos, pages: fetchedPages, count: total, warnings, analysis }
  }

  async function openings(videos, { limit = 3, signal } = {}) {
    const list = Array.isArray(videos) ? videos : []
    const output = {}
    const byBvid = new Map(list.map(video => [video?.bvid, video]))
    const maximum = Math.max(0, Number(limit) || 0)
    const buckets = splitBuckets(list)
    const seen = new Set()
    for (const bucket of [buckets.short, buckets.long]) {
      for (const item of bucket.top.slice(0, maximum)) {
        if (seen.has(item.bvid)) continue
        seen.add(item.bvid)
        const source = byBvid.get(item.bvid) || item
        try {
          const transcript = await bili.transcript({ bvid: item.bvid, aid: source.aid, duration: item.duration }, signal)
          const lines = Array.isArray(transcript?.lines) ? transcript.lines : []
          const text = lines.slice(0, 3).map(line => String(line?.content || '').slice(0, 60)).filter(Boolean).join(' ')
          if (text) output[item.bvid] = text
        } catch {}
      }
    }
    return output
  }

  return { resolve, scan, openings }
}
