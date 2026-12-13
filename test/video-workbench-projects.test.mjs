import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { apply, Config } from '../packages/dsh-video-workbench/index.js'
import { coverArgs, coverFile } from '../packages/dsh-video-workbench/lib/covers.js'
import { canvasSize, outputName, renderFilters } from '../packages/dsh-video-workbench/lib/renders.js'
import { buildMaitianProject, maitianJson, maitianMarkdown } from '../packages/dsh-video-workbench/lib/maitian.js'

const roots = []
const NOW = Date.UTC(2026, 11, 13)

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

async function server({ llm = null, tools = async () => ({ ffmpeg: null, ffprobe: null }) } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'vwb-projects-'))
  roots.push(root)
  const routes = new Map()
  const context = {
    connection: { fetch: { register: route => routes.set(route.path, route) } },
    logger: { warn() {} },
    credentials: {
      readRecord: async () => null,
      modifyRecord: async () => {},
      deleteRecord: async () => {},
      describeRecord: async () => ({ configured: false, writable: true })
    },
    ...(llm ? { llm, agentDefaultModel: { currentSelection: () => ({ provider: 'test', model: 'test' }) } } : {})
  }
  const instance = apply(context, Config({ root }), {
    clock: () => NOW,
    home: root,
    tools,
    platform: 'darwin',
    whisper: async () => ({ cli: null, model: null })
  })
  const call = async (path, { method = 'GET', body } = {}) => {
    const [pathname, query] = path.split('?')
    const route = routes.get(`/api/video-workbench${pathname}`)
    const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, {
      method,
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    }))
    return { status: response.status, body: await response.json() }
  }
  return { root, instance, call }
}

describe('video workbench projects', () => {
  it('creates a project and a keyword watch, then derives topic stage', async () => {
    const { call } = await server()
    const result = await call('/projects', { method: 'POST', body: { title: '农村赶集', targets: ['tiktok'] } })
    expect(result.status).toBe(200)
    expect(result.body.project).toMatchObject({ title: '农村赶集', targets: ['tiktok'], stage: 'topic' })
    expect(result.body.project.watchId).toBeTypeOf('string')
    expect(result.body.activeProject).toBe(result.body.project.id)
  })

  it('skips automatic watches when the watch limit is full', async () => {
    const { call, instance } = await server()
    await instance.store.update(state => {
      state.watches = Array.from({ length: 30 }, (_, index) => ({
        id: `w-${index}`, name: `w-${index}`, kind: 'keyword', keywords: ['x'], days: 7, pages: 2,
        tags: [], exclude: [], seen: []
      }))
    })
    const result = await call('/projects', { method: 'POST', body: { title: '手动片子', targets: ['youtube'] } })
    expect(result.status).toBe(200)
    expect(result.body.project.watchId).toBeNull()
  })

  it('attaches reference clips, detaches one, and moves the project to clip stage', async () => {
    const { call, instance } = await server()
    const created = await call('/projects', { method: 'POST', body: { title: '附片', targets: ['tiktok'] } })
    const id = created.body.project.id
    const attached = await call('/projects/attach', { method: 'POST', body: { id, bvids: ['BV1xx411c7mD', 'BV1yy411c7mE'] } })
    expect(attached.status).toBe(200)
    expect(attached.body.project.stage).toBe('reference')
    expect(attached.body.project.downloadIds).toHaveLength(2)
    expect(attached.body.project.counts).toMatchObject({ downloads: 2, downloadsDone: 0 })

    const downloads = attached.body.project.downloadIds
    const detached = await call('/projects/detach', { method: 'POST', body: { id, downloadId: downloads[0] } })
    expect(detached.status).toBe(200)
    expect(detached.body.project.downloadIds).toEqual([downloads[1]])
    const missing = await call('/projects/detach', { method: 'POST', body: { id: 'nope', downloadId: downloads[1] } })
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('PROJECT_NOT_FOUND')
    expect((await instance.store.read()).projects[0].downloadIds).toEqual([downloads[1]])
  })

  it('keeps the active project consistent when switching, deleting and reloading state', async () => {
    const { call, instance } = await server()
    const first = await call('/projects', { method: 'POST', body: { title: '第一条', targets: ['tiktok'] } })
    const second = await call('/projects', { method: 'POST', body: { title: '第二条', targets: ['youtube'] } })
    expect((await call('/projects/active', { method: 'POST', body: { id: first.body.project.id } })).body.activeProject).toBe(first.body.project.id)
    const cleared = await call('/projects/active', { method: 'POST', body: { id: null } })
    expect(cleared.body.activeProject).toBeNull()
    expect((await call('/projects/active', { method: 'POST', body: { id: 'gone' } })).body.error.code).toBe('PROJECT_NOT_FOUND')

    await call('/projects/active', { method: 'POST', body: { id: second.body.project.id } })
    const removed = await call('/projects/delete', { method: 'POST', body: { id: second.body.project.id } })
    expect(removed.body.projects.map(item => item.id)).toEqual([first.body.project.id])
    expect(removed.body.activeProject).toBeNull()
    expect((await call('/projects/delete', { method: 'POST', body: { id: 'gone' } })).status).toBe(404)

    const state = await instance.store.read()
    expect(state.projects).toHaveLength(1)
    expect(state.activeProject).toBeNull()
  })

  it('generates a package, computes checks, and rejects invalid publish links', async () => {
    const llm = {
      prepareCall: async () => ({
        config: { provider: 'test', model: 'test' },
        stream: async function* () {
          yield { type: 'text-delta', text: JSON.stringify({
            ytTitle: 'A hook', tkTitle: '口语标题', description: '这是一个足够长的简介，包含章节、看点和素材来源署名信息，并且补充了改造后的内容说明。',
            tagsYt: ['one', 'two', 'three'], tagsTk: ['一', '二', '三'], transform: '重剪节奏并添加字幕'
          }) }
          yield { type: 'finish', reason: { kind: 'stop' } }
        }
      })
    }
    const { call, instance } = await server({ llm })
    const created = await call('/projects', { method: 'POST', body: { title: '发布片', targets: ['tiktok'] } })
    const id = created.body.project.id
    await instance.store.update(state => {
      state.videos.BV1xx411c7mD = { bvid: 'BV1xx411c7mD', title: '原片', author: '作者' }
      state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', status: 'done', file: '/tmp/source.mp4' })
      state.renders.push({ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', duration: 60, effects: [] })
      state.projects[0].downloadIds = ['d1']
      state.projects[0].renderIds = ['r1']
    })
    const packaged = await call('/projects/package', { method: 'POST', body: { id } })
    expect(packaged.status).toBe(200)
    expect(packaged.body.project.publish.checks).toMatchObject({
      title: true, description: true, tags: true, aspect: true, duration: true, source: true, transform: true, cover: false, license: true
    })
    const invalid = await call('/projects/publish', { method: 'POST', body: { id, platform: 'tiktok', url: 'https://evil.example/video/1' } })
    expect(invalid.status).toBe(400)
    expect(invalid.body.error.code).toBe('PACKAGE_LINK_INVALID')
  })

  it('supports deterministic canvas filters and cover paths', () => {
    expect(canvasSize('9:16')).toEqual({ width: 1080, height: 1920 })
    expect(renderFilters({ effects: [], duration: 10, aspect: '9:16', fit: 'crop' }).video).toContain('crop=1080:1920')
    expect(outputName({ file: '/tmp/a.mp4', effects: [], id: '01234567-89ab', aspect: '16:9' })).toContain('-16x9-')
    expect(coverFile('/tmp/downloads', 'p1', 12.34)).toBe('/tmp/downloads/封面/p1-1234.jpg')
    const args = coverArgs({ file: '/tmp/a.mp4', at: 12.34, output: '/tmp/out.jpg' })
    expect(args).toContain('-q:v')
    expect(args[args.indexOf('-vf') + 1]).toBe('scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720')
  })

  it('writes Maitian markdown and JSON with matching YouTube fields', async () => {
    const root = await mkdtemp(join(tmpdir(), 'vwb-maitian-'))
    roots.push(root)
    const project = {
      id: '12345678-abcd',
      title: '标题/含:非法*字符?',
      targets: ['tiktok'],
      publish: {
        tkTitle: 'TikTok 标题',
        description: '这是发布正文。',
        tagsTk: ['one', '#two'],
        tagsYt: ['fallback'],
        sources: [{ title: '原片', author: '作者', url: 'https://example.test/source' }]
      }
    }
    const md = maitianMarkdown({ project, videoPath: '/tmp/发布/成片.mp4' })
    expect(md).toContain('## 三、YouTube')
    expect(md).toContain('## TikTok（手工发布）')
    expect(md).toContain('**标题：**\nTikTok 标题')
    expect(md).toContain('**标签：**\n#one #two')
    const json = maitianJson({ project, durationSec: 12.5, hasCover: false, dir: join(root, '标题_-12345678') })
    expect(json).toMatchObject({
      version: 1,
      id: '标题_-12345678',
      durationSec: 12.5,
      video: '成片.mp4',
      platforms: { youtube: { title: 'TikTok 标题', desc: expect.stringContaining('素材来源') } }
    })
    expect(json.covers).toBeUndefined()
    expect(json.platforms.youtube.desc).toBe(md.split('**简介：**\n')[1].split('**标签：**')[0].trim())
  })

  it('warns in Chinese when the cover is missing and the cut is too long for Shorts', async () => {
    const root = await mkdtemp(join(tmpdir(), 'vwb-maitian-warn-'))
    roots.push(root)
    const source = join(root, 'render.mp4')
    await writeFile(source, 'video')
    const project = {
      id: 'abcdef12-3456',
      title: '没有封面',
      targets: ['youtube', 'tiktok'],
      publish: { ytTitle: 'YouTube 标题', tkTitle: 'TikTok 标题', description: '正文', tagsYt: ['a'], tagsTk: ['b'], sources: [] }
    }
    const result = await buildMaitianProject({
      project, render: { file: source, duration: 300 }, state: { settings: { downloadDir: root } }
    })
    expect(result.files).not.toContain('封面/cover-16x9.jpg')
    expect(result.warnings.join(' ')).toContain('还没有选封面')
    expect(result.warnings.join(' ')).toContain('180s')
  })

  it('exports a finished render to a safe Maitian directory', async () => {
    const { call, instance, root } = await server()
    const source = join(root, 'render.mp4')
    const cover = join(root, 'cover.jpg')
    await writeFile(source, 'video')
    await writeFile(cover, 'cover')
    const created = await call('/projects', { method: 'POST', body: { title: 'a/b:c*d?e"f<g>h|', targets: ['tiktok'] } })
    const id = created.body.project.id
    await instance.store.update(state => {
      state.projects[0].publish = {
        tkTitle: '手工标题', description: '这是一个发布简介。',
        tagsYt: ['a'], tagsTk: ['a', 'b'], sources: [], coverFile: cover
      }
      state.downloads.push({ id: 'd1', bvid: 'BV1xx411c7mD', status: 'done' })
      state.renders.push({ id: 'r1', downloadId: 'd1', status: 'done', output: source, duration: 9 })
      state.projects[0].renderIds = ['r1']
    })
    const result = await call('/projects/export', { method: 'POST', body: { id } })
    expect(result.status).toBe(200)
    expect(result.body.files).toEqual(expect.arrayContaining(['成片.mp4', '发布素材.md', 'publish.json', '封面/cover-16x9.jpg']))
    expect(result.body.dir).toContain('发布/')
    expect(basename(result.body.dir)).not.toMatch(/[\\/:*?"<>|]/)
    const json = JSON.parse(await readFile(join(result.body.dir, 'publish.json'), 'utf8'))
    expect(json.platforms.youtube.title).toBe('手工标题')
    expect(json.manualTiktok.title).toBe('手工标题')
  })
})
