import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { EventEmitter } from 'node:events'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPlans, presetFromBreakdown } from '../packages/dsh-video-workbench/lib/plans.js'
import { createRenders, renderCacheKey, renderCacheName } from '../packages/dsh-video-workbench/lib/renders.js'
import { createStore, emptyState, LIMITS } from '../packages/dsh-video-workbench/lib/store.js'

const roots = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

async function directory() {
  const root = await mkdtemp(join(tmpdir(), 'vwb-plans-'))
  roots.push(root)
  return root
}

function memoryStore(initial = {}) {
  const state = { ...emptyState(), ...structuredClone(initial) }
  return {
    state,
    read: async () => state,
    update: async mutator => {
      await mutator(state)
      return state
    }
  }
}

function service(initial = {}) {
  const store = memoryStore({
    downloads: [{ id: 'd1', bvid: 'BV1xx411c7mD', title: '原片', status: 'done', file: '/tmp/source.mp4' }],
    ...initial
  })
  let renderNumber = 0
  const calls = []
  const renders = {
    enqueue: async body => {
      calls.push(body)
      renderNumber += 1
      return { id: `r${renderNumber}`, ...body, status: 'queued' }
    },
    list: async state => state.renders
  }
  return { store, calls, plans: createPlans({ store, renders, clock: () => 100 }), renders }
}

describe('edit plans', () => {
  it('creates, updates, renders, and deletes a plan while preserving render linkage', async () => {
    const { plans, store, calls } = service()
    const created = await plans.create({
      downloadId: 'd1',
      name: '开头钩子',
      effects: [{ type: 'sweep', period: 4 }],
      trim: { start: 2, end: 20 },
      aspect: '9:16',
      fit: 'crop',
      projectId: 'p1'
    })
    expect(created.plan).toMatchObject({
      downloadId: 'd1',
      name: '开头钩子',
      trim: { start: 2, end: 20 },
      aspect: '9:16',
      fit: 'crop',
      lastRenderId: null,
      projectId: 'p1'
    })
    const changed = await plans.update({ id: created.plan.id, name: '结尾钩子', aspect: '16:9' })
    expect(changed.plan).toMatchObject({ name: '结尾钩子', aspect: '16:9', lastRenderId: null })
    const queued = await plans.render({ id: created.plan.id })
    expect(calls[0]).toMatchObject({
      downloadId: 'd1',
      planId: created.plan.id,
      projectId: 'p1',
      effects: [{ type: 'sweep', period: 4, intensity: 0.55, slope: 0.78, warmth: 0.85 }]
    })
    expect(queued.plan.lastRenderId).toBe('r1')
    expect(store.state.plans[0].lastRenderId).toBe('r1')
    const listed = await plans.list()
    expect(listed.plans[0].id).toBe(created.plan.id)
    expect((await plans.remove({ id: created.plan.id })).plans).toEqual([])
  })

  it('keeps a plan with no effects as a valid draft', async () => {
    const { plans } = service()
    const result = await plans.create({ downloadId: 'd1', name: '拆解草稿', effects: [] })
    expect(result.plan.effects).toEqual([])
    expect(result.plan.aspect).toBe('source')
    expect(result.plan.fit).toBe('pad')
  })

  it('maps only explicit breakdown timestamps and leaves effects unselected', () => {
    const result = presetFromBreakdown({
      title: '一条参考片',
      hook: '开头反转',
      timeline: [{ t: '00:03', label: '铺垫' }, { t: '00:19', label: '反转' }],
      highlights: [{ t: '00:08', why: '信息密度高' }]
    }, { duration: 37.22 })
    expect(result).toEqual({
      name: '一条参考片',
      effects: [],
      trim: { start: 3, end: 19 },
      aspect: 'source',
      fit: 'pad'
    })
  })

  it('does not invent a trim window from a single timestamp or out-of-range points', () => {
    expect(presetFromBreakdown({ title: '片子', timeline: [{ t: '00:04' }] }, { duration: 10 }).trim).toBeNull()
    expect(presetFromBreakdown({ title: '片子', timeline: [{ t: '00:04' }, { t: '00:40' }] }, { duration: 10 }).trim).toBeNull()
  })
})

describe('plan persistence and render cache keys', () => {
  it('loads old state without plans and bounds stored plans', async () => {
    const root = await directory()
    await writeFile(join(root, 'state.json'), JSON.stringify({
      version: 1,
      revision: 4,
      downloads: [{ id: 'd1', bvid: 'BV1xx411c7mD' }]
    }))
    const store = createStore(root)
    expect((await store.read()).plans).toEqual([])
    await store.update(state => {
      for (let index = 0; index < LIMITS.plans + 4; index += 1) {
        state.plans.push({
          id: `p${index}`, downloadId: 'd1', name: `方案${index}`, effects: [],
          trim: null, aspect: 'source', fit: 'pad', lastRenderId: null, createdAt: index, updatedAt: index
        })
      }
    })
    expect((await store.read()).plans).toHaveLength(LIMITS.plans)
    expect((await store.read()).plans.at(-1).id).toBe(`p${LIMITS.plans + 3}`)
  })

  it('changes when any full render parameter or silence fingerprint changes', () => {
    const base = {
      downloadId: 'd1',
      source: '/tmp/source.mp4',
      sourceInfo: { size: 10, mtimeMs: 20 },
      effects: [{ type: 'clean', threshold: 35, minSilence: 0.4, padding: 0.12 }],
      trim: { start: 2, end: 20 },
      aspect: '9:16',
      fit: 'pad',
      silences: [[4, 6]]
    }
    const key = renderCacheKey(base)
    expect(key).toMatch(/^[a-f0-9]{64}$/)
    expect(renderCacheName(key)).toBe(`render-${key.slice(0, 48)}.mp4`)
    expect(renderCacheKey({ ...base, fit: 'crop' })).not.toBe(key)
    expect(renderCacheKey({ ...base, silences: [[4, 6.1]] })).not.toBe(key)
    expect(renderCacheKey({ ...base, sourceInfo: { size: 11, mtimeMs: 20 } })).not.toBe(key)
  })

  it('reuses a finished render for the same key and invalidates changed parameters', async () => {
    const root = await directory()
    const source = join(root, 'source.mp4')
    await writeFile(source, 'source')
    const state = {
      ...emptyState(),
      downloads: [{ id: 'd1', bvid: 'BV1xx411c7mD', title: '原片', status: 'done', file: source }]
    }
    const store = {
      read: async () => state,
      update: async mutator => {
        await mutator(state)
        return state
      }
    }
    const renderCalls = []
    const spawnImpl = (command, args) => {
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      setTimeout(() => {
        if (args.includes('-show_format')) {
          child.stdout.emit('data', Buffer.from(JSON.stringify({
            format: { duration: '20' },
            streams: [{ codec_type: 'video', width: 1920, height: 1080 }]
          })))
        } else if (args.includes('-movflags')) {
          renderCalls.push(args)
          writeFileSync(args.at(-1), 'rendered')
        }
        child.emit('close', 0)
      }, 0)
      child.kill = () => child.emit('close', 143)
      return child
    }
    const tools = async () => ({ ffmpeg: '/fake/ffmpeg', ffprobe: '/fake/ffprobe', ffmpegDir: '/fake' })
    const renders = createRenders({
      store,
      downloads: {},
      tools,
      config: { home: root, cacheDir: join(root, 'cache'), spawnImpl }
    })
    const body = { downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] }
    await renders.enqueue(body)
    await vi.waitFor(async () => expect((await renders.list()).at(0)?.status).toBe('done'))
    await renders.enqueue(body)
    await vi.waitFor(async () => expect((await renders.list()).filter(item => item.status === 'done')).toHaveLength(2))
    expect(renderCalls).toHaveLength(1)
    expect((await renders.list()).at(0).message).toBe('cache')

    await renders.enqueue({ ...body, effects: [{ type: 'decimate', fps: 10 }] })
    await vi.waitFor(async () => expect((await renders.list()).filter(item => item.status === 'done')).toHaveLength(3))
    expect(renderCalls).toHaveLength(2)
    expect(await readdir(join(root, 'cache'))).toHaveLength(2)
    renders.dispose()
  })

  it('releases a plan whose render failed, was cancelled, or was cleared', async () => {
    const root = await directory()
    const source = join(root, 'source.mp4')
    await writeFile(source, 'source')
    const state = {
      ...emptyState(),
      downloads: [{ id: 'd1', bvid: 'BV1xx411c7mD', title: '原片', status: 'done', file: source }],
      plans: [{
        id: 'p1', downloadId: 'd1', name: '方案', effects: [], trim: null, aspect: 'source', fit: 'pad',
        lastRenderId: null, createdAt: 1, updatedAt: 1
      }]
    }
    const store = {
      read: async () => state,
      update: async mutator => {
        await mutator(state)
        return state
      }
    }
    let failNext = true
    let hang = false
    const spawnImpl = (command, args) => {
      const child = new EventEmitter()
      child.stdout = new EventEmitter()
      child.stderr = new EventEmitter()
      setTimeout(() => {
        if (hang && args.includes('-movflags')) return
        if (args.includes('-show_format')) {
          child.stdout.emit('data', Buffer.from(JSON.stringify({
            format: { duration: '20' },
            streams: [{ codec_type: 'video', width: 1920, height: 1080 }]
          })))
        } else if (args.includes('-movflags')) {
          if (failNext) { child.stderr.emit('data', Buffer.from('boom')); child.emit('close', 1); return }
          writeFileSync(args.at(-1), 'rendered')
        }
        child.emit('close', 0)
      }, 0)
      child.kill = () => child.emit('close', 143)
      return child
    }
    const tools = async () => ({ ffmpeg: '/fake/ffmpeg', ffprobe: '/fake/ffprobe', ffmpegDir: '/fake' })
    const renders = createRenders({
      store,
      downloads: {},
      tools,
      config: { home: root, cacheDir: join(root, 'cache'), spawnImpl }
    })

    /** `plans.render` claims the plan as soon as it enqueues; mirror that here. */
    const enqueue = async body => {
      const item = await renders.enqueue({ ...body, planId: 'p1' })
      state.plans[0].lastRenderId = item.id
      return item
    }

    const failed = await enqueue({ downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] })
    await vi.waitFor(async () => expect((await renders.list()).at(0)?.status).toBe('failed'))
    expect(state.plans[0].lastRenderId).toBeNull()

    failNext = false
    const done = await enqueue({ downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] })
    await vi.waitFor(async () => expect((await renders.list()).at(0)?.status).toBe('done'))
    expect(state.plans[0].lastRenderId).toBe(done.id)

    hang = true
    const running = await enqueue({ downloadId: 'd1', effects: [{ type: 'decimate', fps: 9 }] })
    await vi.waitFor(async () => expect((await renders.list()).at(0)?.status).toBe('running'))
    await renders.action({ id: running.id, action: 'cancel' })
    expect(state.plans[0].lastRenderId).toBeNull()
    hang = false

    const finished = await enqueue({ downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }] })
    await vi.waitFor(async () => expect((await renders.list()).at(0)?.status).toBe('done'))
    expect(state.plans[0].lastRenderId).toBe(finished.id)

    await renders.action({ id: finished.id, action: 'clear' })
    expect(state.plans[0].lastRenderId).toBeNull()
    expect(failed.id).not.toBe(done.id)
    renders.dispose()
  })
})
