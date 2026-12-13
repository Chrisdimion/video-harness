import { randomUUID } from 'node:crypto'
import { WorkbenchError } from './errors.js'
import { LIMITS, projectInput, watchInput } from './store.js'

const TARGETS = new Set(['youtube', 'tiktok'])
const LINK_HOSTS = {
  youtube: new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']),
  tiktok: new Set(['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'])
}
const CHECK_KEYS = ['title', 'description', 'tags', 'aspect', 'duration', 'source', 'transform', 'cover', 'license']

const text = (value, maximum) => typeof value === 'string' ? value.replace(/[\0-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim().slice(0, maximum) : ''

function parseModelJson(output) {
  const stripped = String(output || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.parse(stripped) } catch { throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID') }
}

function packageInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID')
  const boundedText = (key, maximum) => {
    if (typeof value[key] !== 'string' || /[\0-\x1f\x7f]/.test(value[key]) || value[key].length > maximum) {
      throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID')
    }
    return value[key].replace(/\s+/g, ' ').trim()
  }
  const ytTitle = boundedText('ytTitle', 100)
  const tkTitle = boundedText('tkTitle', 100)
  const description = boundedText('description', 1200)
  const transform = boundedText('transform', 300)
  const tags = (key, maximum, count) => {
    if (!Array.isArray(value[key]) || value[key].length < count || value[key].length > maximum) {
      throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID')
    }
    return value[key].map(item => {
      if (typeof item !== 'string' || /[\0-\x1f\x7f]/.test(item) || item.length > (key === 'tagsYt' ? 30 : 20) || item.includes('#')) {
        throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID')
      }
      return item.trim()
    })
  }
  const tagsYt = tags('tagsYt', 15, 3)
  const tagsTk = tags('tagsTk', 10, 3)
  if (!description || !transform
    || tagsYt.some(item => !item) || tagsTk.some(item => !item)
    || tagsYt.length < 3 || tagsYt.length > 15 || tagsTk.length < 3 || tagsTk.length > 10) {
    throw new WorkbenchError('The model returned an invalid package.', 502, 'PACKAGE_INVALID')
  }
  return { ytTitle, tkTitle, description, tagsYt, tagsTk, transform }
}

async function modelText(ctx, signal, content, system) {
  const llm = ctx.get?.('llm') || ctx.llm
  const defaults = ctx.get?.('agentDefaultModel') || ctx.agentDefaultModel
  let selection = null
  try { selection = defaults?.currentSelection?.() } catch {}
  if (!llm?.prepareCall || !selection?.provider || !selection.model) {
    throw new WorkbenchError('Choose a default model first.', 409, 'MODEL_REQUIRED')
  }
  const call = await llm.prepareCall({ provider: selection.provider, model: selection.model, maxTokens: 4096 }, signal, (controls, model) => ({
    ...controls, maxTokens: Math.min(model?.defaultMaxTokens || 4096, 4096)
  }))
  let deltas = ''
  const blocks = []
  let finish = null
  for await (const chunk of call.stream({
    ...call.config, system, signal, messages: [{ role: 'user', content: [{ type: 'text', text: content }] }]
  })) {
    signal?.throwIfAborted?.()
    if (chunk.type === 'text-delta') deltas += chunk.text || ''
    if (chunk.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') {
      blocks.push([typeof chunk.index === 'number' ? chunk.index : blocks.length, chunk.block.text])
    }
    if (chunk.type === 'finish') finish = chunk.reason
  }
  if (finish?.kind !== 'stop') throw new WorkbenchError('The model did not finish.', 502, 'PACKAGE_INVALID')
  return blocks.length ? blocks.sort((a, b) => a[0] - b[0]).map(item => item[1]).join('') : deltas
}

function stageOf(project, state) {
  if (project.publish?.links?.youtube || project.publish?.links?.tiktok) return 'published'
  if (project.renderIds.some(id => state.renders.some(render => render.id === id && render.status === 'done'))) return 'package'
  if (project.downloadIds.some(id => state.downloads.some(download => download.id === id && download.status === 'done'))) return 'clip'
  if (project.downloadIds.length) return 'reference'
  return 'topic'
}

function viewOf(project, state, mediaPrefix) {
  const downloads = project.downloadIds.map(id => state.downloads.find(item => item.id === id)).filter(Boolean)
  const renders = project.renderIds.map(id => state.renders.find(item => item.id === id)).filter(Boolean)
  return {
    ...project,
    stage: stageOf(project, state),
    counts: {
      downloads: downloads.length,
      downloadsDone: downloads.filter(item => item.status === 'done').length,
      renders: renders.length,
      rendersDone: renders.filter(item => item.status === 'done').length
    },
    coverUrl: project.publish?.coverFile
      ? `${mediaPrefix}?kind=cover&id=${encodeURIComponent(project.id)}&at=${encodeURIComponent(project.publish.coverAt)}`
      : null
  }
}

function checkPackage(project, render, sources) {
  const publish = project.publish
  const youtube = project.targets.includes('youtube')
  const tiktok = project.targets.includes('tiktok')
  const duration = Number(render?.duration)
  return {
    title: Boolean((youtube ? publish.ytTitle : publish.tkTitle) && (!youtube || publish.ytTitle) && (!tiktok || publish.tkTitle)),
    description: publish.description.replace(/\s/g, '').length >= 40,
    tags: (!youtube || publish.tagsYt.length >= 3) && (!tiktok || publish.tagsTk.length >= 3),
    aspect: render?.aspect === '9:16' || render?.aspect === '16:9',
    duration: Number.isFinite(duration) && duration > 0 && duration <= 600 && (!youtube || duration <= 180),
    source: sources.length > 0,
    transform: Boolean(publish.transform),
    cover: publish.coverAt !== null && publish.coverAt !== undefined,
    license: sources.length > 0 && sources.every(item => item.license)
  }
}

export function createProjects({ store, downloads, ctx, clock = Date.now, mediaPrefix = '/api/video-workbench/media', bvids }) {
  async function list(state = null) {
    const current = state || await store.read()
    return { projects: current.projects.map(project => viewOf(project, current, mediaPrefix)), activeProject: current.activeProject }
  }
  async function find(id) {
    const state = await store.read()
    const project = state.projects.find(item => item.id === id)
    if (!project) throw new WorkbenchError('The project no longer exists.', 404, 'PROJECT_NOT_FOUND')
    return { state, project }
  }
  async function create(body) {
    const topic = body?.topic === undefined ? null : body.topic
    const title = body?.title !== undefined
      ? body.title
      : text(topic?.title, 60) || '未命名片子'
    const input = projectInput({ title, topic, targets: body?.targets })
    const now = clock()
    let created
    await store.update(draft => {
      if (draft.projects.length >= LIMITS.projects) throw new WorkbenchError('Too many projects.', 409, 'PROJECT_LIMIT')
      let watchId = null
      if (body?.watch !== false && draft.watches.length < LIMITS.watches) {
        const keyword = input.title.slice(0, 40)
        const watch = { id: randomUUID(), ...watchInput({ name: keyword, keywords: [keyword], days: 7, pages: 2 }), seen: [], createdAt: now }
        draft.watches.push(watch)
        watchId = watch.id
      }
      created = { id: randomUUID(), ...input, watchId, downloadIds: [], renderIds: [], createdAt: now, updatedAt: now }
      draft.projects.push(created)
      draft.activeProject = created.id
    })
    const state = await store.read()
    return { project: viewOf(created, state, mediaPrefix), ...(await list(state)) }
  }
  async function update(body) {
    if (typeof body?.id !== 'string') throw new WorkbenchError('A project id is required.', 400, 'PROJECT_INVALID')
    const patch = projectInput(body, { partial: true })
    let updated
    await store.update(draft => {
      const project = draft.projects.find(item => item.id === body.id)
      if (!project) throw new WorkbenchError('The project no longer exists.', 404, 'PROJECT_NOT_FOUND')
      if (Object.hasOwn(patch, 'title')) {
        if (!patch.title) throw new WorkbenchError('Invalid project title.', 400, 'PROJECT_INVALID')
        project.title = patch.title
      }
      if (Object.hasOwn(patch, 'targets')) project.targets = patch.targets
      if (Object.hasOwn(patch, 'topic')) project.topic = patch.topic
      if (Object.hasOwn(body, 'transform')) {
        if (!project.publish) throw new WorkbenchError('Generate a package first.', 409, 'PROJECT_NEEDS_PACKAGE')
        const transform = text(body.transform, 300)
        project.publish.transform = transform
        project.publish.checks = { ...(project.publish.checks || {}), transform: Boolean(transform) }
      }
      project.updatedAt = clock()
      updated = project
    })
    const state = await store.read()
    return { project: viewOf(updated, state, mediaPrefix) }
  }
  async function attach(body) {
    const ids = bvids(body?.bvids)
    let project
    await find(body?.id)
    await downloads.enqueue(ids)
    await store.update(draft => {
      project = draft.projects.find(item => item.id === body.id)
      const latest = ids.map(bvid => draft.downloads.filter(item => item.bvid === bvid).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0]?.id).filter(Boolean)
      project.downloadIds = [...new Set([...project.downloadIds, ...latest])]
      project.updatedAt = clock()
    })
    const state = await store.read()
    return { project: viewOf(project, state, mediaPrefix), downloads: downloads.list(state) }
  }
  async function packageProject(body, signal) {
    const { state, project } = await find(body?.id)
    const candidates = project.renderIds.map(id => state.renders.find(item => item.id === id)).filter(item => item?.status === 'done')
    const render = body?.renderId ? state.renders.find(item => item.id === body.renderId && project.renderIds.includes(item.id) && item.status === 'done') : candidates.at(-1)
    if (!render) throw new WorkbenchError('Create a finished render first.', 409, 'PROJECT_NEEDS_RENDER')
    const sources = project.downloadIds.map(id => state.downloads.find(item => item.id === id)).filter(item => item && state.videos[item.bvid]).slice(0, 8).map(item => {
      const video = state.videos[item.bvid]
      return { url: `https://www.bilibili.com/video/${item.bvid}`, title: video.title || item.title || item.bvid, author: video.author || '', license: '转载·需授权' }
    })
    const prompt = JSON.stringify({ title: project.title, targets: project.targets, render: { aspect: render.aspect || 'source', duration: render.duration || null }, sources })
    const output = await modelText(ctx, signal, prompt, '只输出 JSON。生成 ytTitle、tkTitle、description、tagsYt、tagsTk、transform。标题和描述符合请求长度，标签不带 #，transform 说明节奏、字幕、画幅、配音或信息补充。')
    const generated = packageInput(parseModelJson(output))
    const previous = project.publish || {}
    const publish = {
      ...generated, sources, coverAt: previous.coverAt ?? null, coverFile: previous.coverFile ?? null,
      links: previous.links || { youtube: null, tiktok: null }, at: clock()
    }
    publish.checks = checkPackage({ ...project, publish }, render, sources)
    await store.update(draft => {
      const target = draft.projects.find(item => item.id === project.id)
      target.publish = publish
      target.updatedAt = clock()
    })
    const latest = await find(project.id)
    return { project: viewOf(latest.project, latest.state, mediaPrefix) }
  }
  async function publish(body) {
    if (!TARGETS.has(body?.platform)) throw new WorkbenchError('Invalid target platform.', 400, 'PROJECT_INVALID')
    const { project } = await find(body?.id)
    if (!project.publish) throw new WorkbenchError('Generate a package first.', 409, 'PROJECT_NEEDS_PACKAGE')
    if (!project.publish.transform) throw new WorkbenchError('Add a transform before publishing.', 409, 'PROJECT_NEEDS_TRANSFORM')
    if (typeof body?.url !== 'string') throw new WorkbenchError('Invalid publishing link.', 400, 'PACKAGE_LINK_INVALID')
    let url
    try { url = new URL(body.url) } catch { throw new WorkbenchError('Invalid publishing link.', 400, 'PACKAGE_LINK_INVALID') }
    if (url.protocol !== 'https:' || !LINK_HOSTS[body.platform].has(url.hostname.toLowerCase())) throw new WorkbenchError('Invalid publishing link.', 400, 'PACKAGE_LINK_INVALID')
    await store.update(draft => {
      const target = draft.projects.find(item => item.id === body.id)
      target.publish.links = { ...(target.publish.links || { youtube: null, tiktok: null }), [body.platform]: body.url }
      target.publish.at = clock()
      target.updatedAt = clock()
    })
    const latest = await find(body.id)
    return { project: viewOf(latest.project, latest.state, mediaPrefix) }
  }
  return { list, create, update, attach, package: packageProject, publish, find, viewOf, stageOf, checkPackage }
}
