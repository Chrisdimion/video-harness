import { randomUUID } from 'node:crypto'
import { WorkbenchError } from './errors.js'
import { LIMITS } from './store.js'
import { normalizeEffects, normalizeTrim } from './renders.js'

const ASPECTS = new Set(['source', '9:16', '16:9'])
const FITS = new Set(['pad', 'crop'])
const NAME_LIMIT = 60

const text = value => typeof value === 'string'
  ? value.replace(/[\0-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LIMIT)
  : ''

function option(value, options, fallback) {
  if (value === undefined || value === null || value === '') return fallback
  if (!options.has(value)) throw new WorkbenchError('Invalid edit plan.', 400, 'PLAN_INVALID')
  return value
}

function effectsOf(value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 4) throw new WorkbenchError('Invalid edit plan effects.', 400, 'PLAN_INVALID')
  return value.length ? normalizeEffects(value) : []
}

export function planInput(value, { partial = false, preserve = false } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WorkbenchError('Invalid edit plan.', 400, 'PLAN_INVALID')
  const result = {}
  if (!partial || Object.hasOwn(value, 'downloadId')) {
    if (typeof value.downloadId !== 'string' || !value.downloadId) throw new WorkbenchError('A download id is required.', 400, 'PLAN_INVALID')
    result.downloadId = value.downloadId
  }
  if (!partial || Object.hasOwn(value, 'name')) {
    const name = text(value.name)
    if (value.name !== undefined && typeof value.name !== 'string') throw new WorkbenchError('Invalid plan name.', 400, 'PLAN_INVALID')
    if (value.name !== undefined && !name) throw new WorkbenchError('A plan name is required.', 400, 'PLAN_INVALID')
    result.name = name
  }
  if (!partial || Object.hasOwn(value, 'effects')) result.effects = effectsOf(value.effects)
  if (!partial || Object.hasOwn(value, 'trim')) {
    if (value.trim === null || value.trim === undefined) result.trim = null
    else result.trim = normalizeTrim(value.trim)
  }
  if (!partial || Object.hasOwn(value, 'aspect')) result.aspect = option(value.aspect, ASPECTS, 'source')
  if (!partial || Object.hasOwn(value, 'fit')) result.fit = option(value.fit, FITS, 'pad')
  if (Object.hasOwn(value, 'projectId')) {
    if (value.projectId !== null && typeof value.projectId !== 'string') throw new WorkbenchError('Invalid plan project.', 400, 'PLAN_INVALID')
    result.projectId = value.projectId || null
  }
  if (preserve) {
    result.id = typeof value.id === 'string' ? value.id : ''
    result.createdAt = Number.isFinite(value.createdAt) ? value.createdAt : 0
    result.updatedAt = Number.isFinite(value.updatedAt) ? value.updatedAt : result.createdAt
    result.lastRenderId = typeof value.lastRenderId === 'string' ? value.lastRenderId : null
    result.projectId = typeof value.projectId === 'string' ? value.projectId : null
    if (!result.id || !result.downloadId || result.name === undefined || !Array.isArray(result.effects)) {
      throw new WorkbenchError('Invalid edit plan.', 400, 'PLAN_INVALID')
    }
    result.name ||= '未命名方案'
    result.trim ??= null
    result.aspect ||= 'source'
    result.fit ||= 'pad'
  }
  return result
}

function pointSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
  const match = String(value || '').trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/)
  if (!match) return null
  const [, hours, minutes, seconds, fraction] = match
  const result = Number(hours || 0) * 3600 + Number(minutes) * 60 + Number(seconds) + (fraction ? Number(`0.${fraction}`) : 0)
  return Number.isFinite(result) ? result : null
}

function breakdownPoints(breakdown) {
  return [
    ...(Array.isArray(breakdown?.timeline) ? breakdown.timeline : []),
    ...(Array.isArray(breakdown?.highlights) ? breakdown.highlights : [])
  ].map(item => pointSeconds(item?.t)).filter(value => value !== null)
}

/**
 * Converts only explicit breakdown timestamps into a plan draft. Effects cannot
 * be inferred safely from prose, so they stay empty until the creator chooses them.
 */
export function presetFromBreakdown(breakdown, { duration = null } = {}) {
  const points = breakdownPoints(breakdown)
    .filter(value => duration === null || value <= duration)
    .sort((left, right) => left - right)
  const trim = points.length >= 2 && points.at(-1) > points[0]
    ? { start: Math.round(points[0] * 1000) / 1000, end: Math.round(points.at(-1) * 1000) / 1000 }
    : null
  return {
    name: text(breakdown?.title || breakdown?.hook) || '拆解方案',
    effects: [],
    trim,
    aspect: 'source',
    fit: 'pad'
  }
}

function view(plan) {
  return { ...plan, effects: plan.effects.map(effect => ({ ...effect })) }
}

export function createPlans({ store, renders, clock = Date.now }) {
  async function list(state = null) {
    const current = state || await store.read()
    return { plans: current.plans.map(view).reverse() }
  }

  async function source(downloadId) {
    const state = await store.read()
    const download = state.downloads.find(item => item.id === downloadId)
    if (!download) throw new WorkbenchError('The download no longer exists.', 404, 'DOWNLOAD_NOT_FOUND')
    if (download.status !== 'done' || !download.file) throw new WorkbenchError('The download is not ready yet.', 409, 'DOWNLOAD_NOT_READY')
    return { state, download }
  }

  async function create(body) {
    const { download } = await source(body?.downloadId)
    const input = planInput(body)
    const now = clock()
    let plan
    await store.update(draft => {
      if (draft.plans.length >= LIMITS.plans) throw new WorkbenchError('Too many edit plans.', 409, 'PLAN_LIMIT')
      plan = {
        id: randomUUID(),
        downloadId: input.downloadId,
        name: input.name || `未命名方案 ${draft.plans.length + 1}`,
        effects: input.effects,
        trim: input.trim,
        aspect: input.aspect,
        fit: input.fit,
        lastRenderId: null,
        ...(Object.hasOwn(input, 'projectId') ? { projectId: input.projectId } : {}),
        createdAt: now,
        updatedAt: now
      }
      draft.plans.push(plan)
    })
    return { plan: view(plan) }
  }

  async function update(body) {
    if (typeof body?.id !== 'string') throw new WorkbenchError('A plan id is required.', 400, 'PLAN_INVALID')
    const patch = planInput(body, { partial: true })
    let updated
    await store.update(draft => {
      const plan = draft.plans.find(item => item.id === body.id)
      if (!plan) throw new WorkbenchError('The edit plan no longer exists.', 404, 'PLAN_NOT_FOUND')
      if (Object.hasOwn(patch, 'downloadId') && patch.downloadId !== plan.downloadId) {
        throw new WorkbenchError('A plan cannot change its source.', 400, 'PLAN_INVALID')
      }
      const changed = ['effects', 'trim', 'aspect', 'fit'].some(key => Object.hasOwn(patch, key) && JSON.stringify(patch[key]) !== JSON.stringify(plan[key]))
      Object.assign(plan, patch, { updatedAt: clock() })
      if (changed) plan.lastRenderId = null
      updated = plan
    })
    return { plan: view(updated) }
  }

  async function remove(body) {
    if (typeof body?.id !== 'string') throw new WorkbenchError('A plan id is required.', 400, 'PLAN_INVALID')
    const state = await store.update(draft => {
      if (!draft.plans.some(item => item.id === body.id)) throw new WorkbenchError('The edit plan no longer exists.', 404, 'PLAN_NOT_FOUND')
      draft.plans = draft.plans.filter(item => item.id !== body.id)
    })
    return list(state)
  }

  async function render(body) {
    if (typeof body?.id !== 'string') throw new WorkbenchError('A plan id is required.', 400, 'PLAN_INVALID')
    const state = await store.read()
    const plan = state.plans.find(item => item.id === body.id)
    if (!plan) throw new WorkbenchError('The edit plan no longer exists.', 404, 'PLAN_NOT_FOUND')
    const item = await renders.enqueue({
      downloadId: plan.downloadId,
      effects: plan.effects,
      trim: plan.trim,
      aspect: plan.aspect,
      fit: plan.fit,
      planId: plan.id,
      projectId: plan.projectId
    })
    await store.update(draft => {
      const target = draft.plans.find(entry => entry.id === plan.id)
      if (target) {
        target.lastRenderId = item.id
        target.updatedAt = clock()
      }
    })
    const latest = await store.read()
    return { renders: await renders.list(latest), plan: view(latest.plans.find(entry => entry.id === plan.id)) }
  }

  async function fromBreakdown(body) {
    if (typeof body?.downloadId !== 'string') throw new WorkbenchError('A download id is required.', 400, 'PLAN_INVALID')
    const { download } = await source(body.downloadId)
    let breakdown = body.breakdown
    if (!breakdown && typeof body.url === 'string') {
      const state = await store.read()
      breakdown = state.topicCenter?.breakdowns?.[body.url]
    }
    if (!breakdown || typeof breakdown !== 'object' || Array.isArray(breakdown)) {
      throw new WorkbenchError('The breakdown no longer exists.', 404, 'BREAKDOWN_NOT_FOUND')
    }
    const current = await store.read()
    const sourceDuration = Number.isFinite(download.duration) ? download.duration : Number.isFinite(current.videos[download.bvid]?.duration)
      ? current.videos[download.bvid].duration
      : null
    const preset = presetFromBreakdown(breakdown, { duration: sourceDuration })
    return create({ ...preset, downloadId: body.downloadId, ...(typeof body.projectId === 'string' ? { projectId: body.projectId } : {}) })
  }

  return { list, create, update, remove, render, fromBreakdown }
}
