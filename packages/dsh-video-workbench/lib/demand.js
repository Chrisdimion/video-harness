export const DEMAND_TAGS = ['question', 'complaint', 'request', 'more', 'other']
export const DEMAND_LABELS = { question: '提问', complaint: '抱怨', request: '求推荐', more: '想要更多', other: '其他' }

const contains = (value, terms) => terms.some(term => value.includes(term))
const normalize = value => typeof value === 'string' ? value.trim().toLocaleLowerCase() : ''

export function classifyComment(text) {
  const value = normalize(text)
  if (contains(value, ['求推荐', '推荐一下', '想要链接', '求教程', '求资源', '哪里买', '叫什么', 'recommend', 'link', 'source', 'tutorial'])) return 'request'
  if (contains(value, ['下期', '续集', '更新', '多做', '还想看', '求更', 'more', 'next', 'part 2', 'sequel'])) return 'more'
  if (contains(value, ['太假', '假的', '不好看', '听不懂', '废话', '水', '失望', '退钱', '坑', 'scam', 'fake', 'waste', 'boring'])) return 'complaint'
  if (contains(value, ['吗', '么', '怎么', '为什么', '为啥', '哪', '多少', '求问', '有没有', '请问', '?', '？', 'how', 'what', 'why', 'where', 'which', 'can i'])) return 'question'
  return 'other'
}

const clip = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : ''

export function groupDemand(comments) {
  const grouped = Object.fromEntries(DEMAND_TAGS.map(tag => [tag, []]))
  const valid = (Array.isArray(comments) ? comments : []).filter(comment => clip(comment?.text, 120).length >= 2)
  for (const comment of valid) grouped[classifyComment(comment.text)].push(comment)
  const groups = DEMAND_TAGS.map(tag => ({
    tag, label: DEMAND_LABELS[tag], count: grouped[tag].length,
    quotes: grouped[tag].sort((left, right) => (Number(right.like) || 0) - (Number(left.like) || 0)).slice(0, 3).map(comment => ({
      text: clip(comment.text, 120), like: Number.isFinite(comment.like) ? comment.like : 0,
      bvid: typeof comment.bvid === 'string' ? comment.bvid : '', title: clip(comment.title, 40)
    }))
  }))
  return { groups, sample: { videos: new Set(valid.map(comment => comment.bvid).filter(Boolean)).size, comments: valid.length } }
}

export function createDemand({ store, bili, clock = Date.now }) {
  async function collect({ watchId = null, limit = 6 } = {}, signal) {
    const state = await store.read()
    const watch = watchId ? state.watches?.find(item => item.id === watchId) : null
    const ids = watchId ? (watch?.lastRun?.matched || []) : Object.keys(state.videos || {})
    const videos = ids.map(bvid => state.videos?.[bvid]).filter(Boolean)
      .sort((left, right) => (Number(right.play) || 0) - (Number(left.play) || 0))
      .slice(0, Number.isInteger(limit) && limit > 0 ? limit : 6)
    const comments = []
    const warnings = []
    for (const video of videos) {
      try {
        const replies = await bili.hotReplies(video.aid, signal)
        for (const reply of Array.isArray(replies) ? replies : []) {
          comments.push({ text: reply?.text, like: reply?.like, bvid: video.bvid, title: video.title })
          for (const child of Array.isArray(reply?.replies) ? reply.replies : []) {
            comments.push({ text: child?.text, like: child?.like, bvid: video.bvid, title: video.title })
          }
        }
      } catch (error) {
        if (signal?.aborted) throw error
        warnings.push(error?.code || 'DEMAND_VIDEO_FAILED')
      }
    }
    return { ...groupDemand(comments), warnings }
  }
  return { collect, groups: collect, clock }
}
