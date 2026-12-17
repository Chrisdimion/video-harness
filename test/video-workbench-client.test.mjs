// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

async function loadClient() {
  const source = await readFile(resolve('packages/dsh-video-workbench/client.js'), 'utf8')
  let plugin
  window.__ModuleLoader__ = {
    load({ id, factory }) {
      expect(id).toBe('dsh-video-workbench')
      plugin = factory(name => {
        if (name === 'react') return React
        throw new Error(`Unexpected module ${name}`)
      })
    }
  }
  try { new Function('window', source)(window) } finally { delete window.__ModuleLoader__ }
  return plugin
}

function hostContext(language = 'zh') {
  const dictionaries = new Map()
  const registrations = []
  const panels = []
  const disposers = []
  const opened = []
  let snapshot = { ready: true, marketOpen: false, error: null, state: { active: null, added: ['local:dsh-video-workbench'] }, catalog: [{ id: 'local:dsh-video-workbench', sourcePackage: 'dsh-video-workbench' }] }
  const ctx = {
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose) },
    locale: {
      register(ns, copy) { dictionaries.set(ns, copy); return () => dictionaries.delete(ns) },
      bind: ns => (key, params) => {
        const template = dictionaries.get(ns)?.[language]?.[key] ?? key
        return params ? template.replace(/\{(\w+)\}/g, (match, name) => name in params ? String(params[name]) : match) : template
      },
      getSnapshot: () => ({ active: language }),
      subscribe: () => () => {}
    },
    slots: {
      inject(_name, fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose) },
      register(options, Component) { const entry = { options, Component }; registrations.push(entry); return () => {} }
    },
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }), subscribe: () => () => {} } },
    uiWorkspace: { pickDirectory: async () => '/tmp/videos' },
    desktopWorkbenches: {
      register(options, Component) { const entry = { options, Component }; panels.push(entry); return () => {} },
      subscribe: () => () => {},
      getSnapshot: () => snapshot,
      open: async id => { opened.push(id) }
    }
  }
  return { ctx, dictionaries, registrations, panels, disposers, opened }
}

const watched = {
  id: 'w1', name: 'AI 视频', keywords: ['AI 视频'], minPlay: 10000, maxFans: 50000, days: 7, tags: [], exclude: [], pages: 2,
  createdAt: 1, lastRun: { at: 1765000000000, matched: ['BV1xx411c7mD', 'BV1yy411c7mE'], fresh: ['BV1xx411c7mD'], stats: { searched: 12, candidates: 2, matched: 2, fresh: 1 }, warnings: [] }
}
const statePayload = {
  state: {
    revision: 3, settings: { downloadDir: '/Users/me/Downloads/视频工作台', schedule: { enabled: false, time: '09:00' }, browserCookies: 'none' },
    watches: [watched], runs: [], lastScheduledDate: null
  },
  board: [
    { bvid: 'BV1xx411c7mD', title: '低粉爆款', author: '小UP', mid: 22, pic: '', tags: ['AI', '短片'], duration: 95, pubdate: 1765000000000, play: 900000, like: 9000, favorite: 3000, comment: 500, danmaku: 0, fans: 10000, playFanRatio: 90, engagement: 0.0138, fresh: true, summary: { summary: '讲 AI 短片', angle: '节奏快', points: [], generatedAt: 1765000000000 } },
    { bvid: 'BV1yy411c7mE', title: '普通视频', author: '大UP', mid: 33, pic: '', tags: ['生活'], duration: 240, pubdate: 1764000000000, play: 5000, like: 100, favorite: 20, comment: 5, danmaku: 0, fans: 400000, playFanRatio: 0.0125, engagement: 0.025, fresh: false, summary: null }
  ],
  runner: { active: null, queued: [] },
  downloads: [],
  tools: { ytDlp: '/opt/homebrew/bin/yt-dlp', ffmpeg: '/opt/homebrew/bin/ffmpeg' }
}

function installFetch(handler) {
  const calls = []
  globalThis.fetch = async (url, init = {}) => {
    const entry = { url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : undefined }
    calls.push(entry)
    const reply = await handler(entry)
    return Response.json(reply.body ?? {}, { status: reply.status ?? 200 })
  }
  return calls
}

/** React tracks input values; set through the prototype setter so onChange sees a real change. */
function setValue(element, value) {
  const prototype = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value)
  element.dispatchEvent(new window.Event('input', { bubbles: true }))
}

let roots = []
const frame = async () => { await act(async () => { await new Promise(resolve => window.requestAnimationFrame(() => resolve())) }) }
async function mount(context, props = {}) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  roots.push({ root, container })
  const Component = context.panels[0].Component
  await act(async () => { root.render(React.createElement(Component, props)) })
  return container
}

const defaultWidth = window.innerWidth
function setViewport(width) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width })
  window.dispatchEvent(new window.Event('resize'))
}

afterEach(async () => {
  for (const { root, container } of roots.splice(0)) { await act(async () => root.unmount()); container.remove() }
  document.getElementById('dsh-video-workbench-style')?.remove()
  document.body.innerHTML = ''
  document.body.className = ''
  window.localStorage.clear()
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: defaultWidth })
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const doneDownload = { id: 'd1', bvid: 'BV1xx411c7mD', title: '低粉爆款', status: 'done', progress: 100, file: '/Users/me/Downloads/视频工作台/低粉爆款.mp4' }
const sourceMedia = '/api/video-workbench/media?kind=source&id=d1'
const sourcePreview = '/api/video-workbench/media?kind=proxy&id=d1'
const renderMedia = '/api/video-workbench/media?kind=render&id=r1'
const libraryItem = (overrides) => ({
  kind: 'source', bvid: null, title: null, author: null, mid: null, fans: null, pic: null, typename: null, status: 'done', progress: 100,
  error: null, message: null, effects: null, file: null, exists: false, size: null, duration: null, width: null, height: null, codec: null, fps: null,
  createdAt: 1, finishedAt: null, mediaUrl: null, ...overrides, downloadId: overrides.downloadId ?? overrides.id
})
const doneSource = libraryItem({
  id: 'd1', bvid: 'BV1xx411c7mD', title: '低粉爆款', author: '小UP', fans: 10000, file: doneDownload.file, exists: true,
  size: 5400000, duration: 95, width: 1920, height: 1080, codec: 'av1', fps: 30, finishedAt: 1765000000000, mediaUrl: sourceMedia
})
const doneRender = libraryItem({
  id: 'r1', kind: 'render', downloadId: 'd1', bvid: 'BV1xx411c7mD', title: '低粉爆款', effects: [{ type: 'sweep' }], exists: true,
  file: '/Users/me/Downloads/视频工作台/剪辑/低粉爆款-sweep.mp4', size: 20000000, duration: 95, finishedAt: 1765000100000, mediaUrl: renderMedia
})
const libraryPayload = (items = [doneRender, doneSource]) => ({
  items,
  stats: {
    sources: items.filter(item => item.kind === 'source' && item.status === 'done').length,
    renders: items.filter(item => item.kind === 'render' && item.status === 'done').length,
    active: items.filter(item => item.status === 'queued' || item.status === 'running').length,
    failed: items.filter(item => item.status === 'failed').length,
    bytes: items.reduce((sum, item) => sum + (item.size || 0), 0)
  },
  dir: '/Users/me/Downloads/视频工作台',
  tools: { ytDlp: true, ffmpeg: true, ffprobe: true }
})

/** Routes by endpoint; `/library` and `/analyze` answer like the 0.4.0 service unless overridden. */
function route({ state = statePayload, library = libraryPayload(), analyze = { duration: 95, silences: [{ start: 3, end: 4 }, { start: 20, end: 22 }] }, ...handlers } = {}) {
  return entry => {
    const path = new URL(entry.url, 'http://local').pathname.replace('/api/video-workbench', '')
    if (handlers[path]) return handlers[path](entry)
    if (path === '/library') return typeof library === 'function' ? library(entry) : { body: library }
    if (path === '/analyze') return typeof analyze === 'function' ? analyze(entry) : { body: analyze }
    return { body: typeof state === 'function' ? state(entry) : state }
  }
}

const press = (init, target = window) => act(async () => { target.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })) })
const navTab = (container, id) => container.querySelector(`.vw-nav [data-tab="${id}"]`)
/** The studio swaps the custom-protocol URL for a blob once the bytes arrive. */
async function waitPreview(container) {
  for (let index = 0; index < 40; index += 1) {
    const preview = container.querySelector('.vw-preview')
    if (!preview) return null
    const video = preview.querySelector('video')
    if (video?.getAttribute('src')) return video
    await act(async () => { await Promise.resolve() })
  }
  return container.querySelector('.vw-preview video')
}
async function openTab(container, id) {
  await act(async () => { navTab(container, id).click() })
  await act(async () => {})
  if (id === 'studio') {
    const video = await waitPreview(container)
    if (video) await act(async () => { video.dispatchEvent(new window.Event('loadedmetadata')) })
  }
}
async function openSheet(container, bvid) {
  const cover = container.querySelector(`.vw-card[data-bvid="${bvid}"] .vw-cover`)
  cover.focus()
  await act(async () => { cover.click() })
  return container.querySelector('.vw-sheet')
}
async function openLegacy(container) {
  const head = container.querySelector('.vw-tc-legacy-head')
  if (head && head.getAttribute('aria-expanded') !== 'true') await act(async () => { head.click() })
}
const wait = ms => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)) })

async function setup(handler) {
  const calls = installFetch(handler || route())
  const plugin = await loadClient()
  const host = hostContext()
  await act(async () => { plugin.apply(host.ctx) })
  const container = await mount(host)
  await act(async () => {})
  return { calls, container, host }
}

let blobSeq = 0
beforeEach(() => {
  blobSeq = 0
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: vi.fn(() => `blob:video-workbench/${++blobSeq}`) })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: vi.fn() })
  installFetch(() => ({ body: statePayload }))
})

describe('video workbench client', () => {
  it('registers a full-page workbench with a compact toolbar', async () => {
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    expect(host.panels).toHaveLength(1)
    expect(host.panels[0].options).toMatchObject({ title: '视频工作台', titleEn: 'Video Workbench', customFrame: true, headerLayout: 'compact' })
    const sidebar = host.registrations.find(entry => entry.options.name === 'sidebar.panellist')
    expect(sidebar.options.id).toBe('dsh-video-workbench')
    expect(document.getElementById('dsh-video-workbench-style')).not.toBeNull()
  })

  it('keeps zh and en copy in step', async () => {
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    const copy = host.dictionaries.get('video-workbench')
    expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy.zh).sort())
  })

  it('renders the board ranked by growth with the watch rules and the scan funnel', async () => {
    const { container } = await setup()
    const cards = [...container.querySelectorAll('.vw-card')]
    expect(cards).toHaveLength(2)
    expect(cards[0].getAttribute('data-bvid')).toBe('BV1xx411c7mD')
    expect(cards[0].textContent).toContain('低粉爆款')
    expect(cards[0].textContent).toContain('90×')
    expect(cards[0].textContent).not.toContain('讲 AI 短片')
    expect(container.querySelector('[data-dsh-workbench-toolbar]')).not.toBeNull()
    const watch = container.querySelector('.vw-watch-card[data-watch="w1"]')
    expect(watch.textContent).toContain('播放 ≥ 1.0万')
    expect(watch.textContent).toContain('粉丝 ≤ 5.0万')
    expect(watch.textContent).toContain('新增 1')
    await act(async () => { watch.querySelector('.vw-watch-main').click() })
    expect(container.querySelector('.vw-head h1').textContent).toBe('AI 视频')
    expect(container.querySelector('.vw-head .vw-sub').textContent).toContain('搜索 12 → 候选 2 → 命中 2')
    expect(container.querySelector('.vw-toolbar .vw-primary').textContent).toContain('扫描 · AI 视频')
  })

  it('filters by text and by fresh results', async () => {
    const { container } = await setup()
    const search = container.querySelector('.vw-search')
    await act(async () => { setValue(search, '生活') })
    expect([...container.querySelectorAll('.vw-card')].map(card => card.getAttribute('data-bvid'))).toEqual(['BV1yy411c7mE'])
    await act(async () => { setValue(search, '') })
    const fresh = container.querySelector('.vw-filters .vw-toggle input')
    await act(async () => { fresh.click() })
    expect([...container.querySelectorAll('.vw-card')].map(card => card.getAttribute('data-bvid'))).toEqual(['BV1xx411c7mD'])
  })

  it('switches tabs with the pill navigation and marks the current page', async () => {
    const { container } = await setup()
    expect(container.querySelector('.vw-nav').getAttribute('aria-label')).toBe('工作台导航')
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
    expect(navTab(container, 'board').textContent).toBe('找原片2')
    expect(navTab(container, 'library').textContent).toBe('素材2')
    await openTab(container, 'library')
    expect(navTab(container, 'board').getAttribute('aria-current')).toBeNull()
    expect(navTab(container, 'library').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-library')).not.toBeNull()
    expect(container.querySelector('.vw-board')).toBeNull()
    expect(container.querySelector('.vw-toolbar .vw-primary')).toBeNull()
    await openTab(container, 'studio')
    expect(container.querySelector('.vw-studio')).not.toBeNull()
  })

  it('switches tabs with ⌘ or Ctrl + 1–4, but not while typing or with the sheet open', async () => {
    const { container } = await setup()
    await press({ key: '3', metaKey: true })
    expect(navTab(container, 'library').getAttribute('aria-current')).toBe('page')
    await press({ key: '4', ctrlKey: true })
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
    await press({ key: '2', metaKey: true })
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
    const search = container.querySelector('.vw-search')
    search.focus()
    await press({ key: '3', metaKey: true }, search)
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
    search.blur()
    await openSheet(container, 'BV1xx411c7mD')
    await press({ key: '4', metaKey: true })
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
  })

  it('lights a dot on the tab whose work is running', async () => {
    const state = {
      ...statePayload, runner: { active: { watchId: 'w1', progress: { phase: 'fans', done: 1, total: 4 } }, queued: [] },
      downloads: [{ id: 'd9', bvid: 'BV1yy411c7mE', title: '普通视频', status: 'running', progress: 30 }],
      renders: [{ id: 'r9', downloadId: 'd1', status: 'queued', progress: 0, effects: [] }]
    }
    const { container } = await setup(route({ state, library: { error: { code: 'NOT_FOUND' } } }))
    for (const id of ['board', 'library', 'studio']) expect(navTab(container, id).querySelector('.vw-pulse')?.getAttribute('aria-label')).toBe('进行中')
    expect(container.querySelector('.vw-runner').textContent).toContain('正在扫描「AI 视频」· 1/4')
    expect(container.querySelector('.vw-progress-strip').getAttribute('aria-valuenow')).toBe('25')
    expect(container.querySelector('.vw-toolbar .vw-primary').textContent).toContain('停止')
  })

  it('downloads the selected videos and shows them waiting in the library', async () => {
    let queued = []
    const { calls, container } = await setup(route({
      library: { error: { code: 'NOT_FOUND' } },
      state: () => ({ ...statePayload, downloads: queued }),
      '/downloads': () => {
        queued = [{ id: 'd1', bvid: 'BV1xx411c7mD', title: '低粉爆款', status: 'queued', progress: 0 }]
        return { body: { downloads: queued } }
      }
    }))
    const check = container.querySelector('.vw-card .vw-check input')
    await act(async () => { check.click() })
    expect(container.querySelector('.vw-selbar')?.textContent).toContain('已选 1 个')
    const button = [...container.querySelectorAll('.vw-selbar button')].find(node => node.textContent.includes('下载'))
    await act(async () => { button.click() })
    expect(calls.find(entry => entry.url.endsWith('/downloads') && entry.method === 'POST').body).toEqual({ bvids: ['BV1xx411c7mD'] })
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入下载 1 个')
    expect(container.querySelector('.vw-selbar')).toBeNull()
    expect(container.querySelector('[data-bvid="BV1xx411c7mD"] [data-action="download"]').disabled).toBe(true)
    await openTab(container, 'library')
    const card = container.querySelector('[data-group="active"] .vw-asset[data-asset="d1"]')
    expect(card.textContent).toContain('等待')
    expect(card.querySelector('.vw-asset-prog [role="progressbar"]')).not.toBeNull()
  })

  it('requests a summary for an unsummarized video and opens the sheet for a summarized one', async () => {
    const { calls, container } = await setup(route({ '/summaries': () => ({ body: { jobs: { BV1yy411c7mE: { status: 'queued' } } } }) }))
    const summarize = container.querySelector('[data-bvid="BV1yy411c7mE"] [data-action="summary"]')
    expect(summarize.textContent).toBe('总结内容')
    await act(async () => { summarize.click() })
    expect(calls.find(entry => entry.url.endsWith('/summaries')).body).toEqual({ bvids: ['BV1yy411c7mE'] })
    const view = container.querySelector('[data-bvid="BV1xx411c7mD"] [data-action="summary"]')
    expect(view.textContent).toBe('看总结')
    await act(async () => { view.click() })
    expect(container.querySelector('.vw-sheet').getAttribute('data-bvid')).toBe('BV1xx411c7mD')
  })

  it('creates a watch from the empty state', async () => {
    const empty = { ...statePayload, state: { ...statePayload.state, watches: [] }, board: [] }
    const calls = installFetch(entry => entry.url.endsWith('/watches') && entry.method === 'POST'
      ? { body: { watch: watched } }
      : { body: entry.url.endsWith('/state') ? empty : statePayload })
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    expect(container.textContent).toContain('还没有监控')
    const open = [...container.querySelectorAll('.vw-empty button')].find(node => node.textContent.includes('新建监控'))
    await act(async () => { open.click() })
    const textarea = container.querySelector('.vw-dialog textarea')
    await act(async () => { setValue(textarea, 'AI 视频, AI 短片') })
    const form = container.querySelector('.vw-form')
    await act(async () => { form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    const posted = calls.find(entry => entry.url.endsWith('/watches') && entry.method === 'POST')
    expect(posted.body).toMatchObject({ keywords: ['AI 视频', 'AI 短片'], minPlay: 10000, maxFans: 50000, days: 7, pages: 2, tagMode: 'any' })
  })

  it('edits a watch from its card', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.getAttribute('aria-label')).toBe('编辑监控')
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({ id: 'w1', keywords: ['AI 视频'] })
  })

  it('shows a friendly message when the service is unreachable', async () => {
    globalThis.fetch = async () => { throw new TypeError('offline') }
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    expect(container.querySelector('.vw-error')?.textContent).toContain('连不上工作台服务')
  })

  it('labels play/follower, measured growth and lifetime averages, and ranks by growth', async () => {
    const board = [
      { ...statePayload.board[0], velocity: { perHour: 200, basis: 'observed', hours: 3 }, growth: { plays: 30000, hours: 24 } },
      { ...statePayload.board[1], velocity: { perHour: 900, basis: 'average', hours: 10 }, growth: null }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    const order = () => [...container.querySelectorAll('.vw-card')].map(card => card.getAttribute('data-bvid'))
    const select = container.querySelector('.vw-filters select')
    const choose = async value => act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set.call(select, value)
      select.dispatchEvent(new window.Event('change', { bubbles: true }))
    })
    await choose('velocity')
    expect(order()).toEqual(['BV1yy411c7mE', 'BV1xx411c7mD'])
    const low = container.querySelector('[data-bvid="BV1xx411c7mD"]').textContent
    expect(low).toContain('播放/粉丝 90×')
    expect(low).toContain('200/时')
    expect(low).toContain('3 小时')
    expect(low).toContain('24h +3.0万')
    expect(container.querySelector('[data-bvid="BV1yy411c7mE"]').textContent).toContain('均 900/时')
    expect(container.querySelector('[data-bvid="BV1yy411c7mE"]').textContent).toContain('发布以来')
    await choose('ratio')
    expect(order()).toEqual(['BV1xx411c7mD', 'BV1yy411c7mE'])
  })

  it('shows the summary, its basis, highlights and angle in the detail sheet', async () => {
    const board = [
      { ...statePayload.board[0], typename: '动画', summary: { ...statePayload.board[0].summary, points: ['开头反转', '结尾留钩子'], basis: 'subtitle+comments' } },
      { ...statePayload.board[1], summary: { summary: '只看了标题', points: [], angle: '', basis: 'metadata', missing: 'LOGIN_REQUIRED', generatedAt: 1 } }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    let sheet = await openSheet(container, 'BV1xx411c7mD')
    expect(sheet.getAttribute('role')).toBe('dialog')
    expect(sheet.getAttribute('aria-modal')).toBe('false')
    expect(sheet.querySelector('.vw-basis').textContent).toBe('依据 · 字幕')
    expect(sheet.querySelector('.vw-sheet-summary').textContent).toBe('讲 AI 短片')
    expect([...sheet.querySelectorAll('.vw-points li')].map(node => node.textContent)).toEqual(['1开头反转', '2结尾留钩子'])
    expect(sheet.querySelector('.vw-angle').textContent).toBe('节奏快')
    expect(sheet.querySelector('.vw-metrics').textContent).toContain('90×')
    expect(sheet.querySelector('.vw-metrics-note').textContent).toContain('点赞 9,000')
    expect(sheet.querySelector('.vw-sheet-by').textContent).toContain('动画')
    expect(sheet.querySelector('.vw-sheet-body').classList.contains('vw-split')).toBe(true)
    await act(async () => { sheet.querySelector('.vw-sheet-close').click() })
    sheet = await openSheet(container, 'BV1yy411c7mE')
    const metadata = sheet.querySelector('.vw-basis')
    expect(metadata.textContent).toBe('依据 · 元数据')
    expect(metadata.getAttribute('title')).toBe('登录后可读字幕')
  })

  it('shows transcript-based summaries with timestamps, visuals and the official outline', async () => {
    const board = [
      { ...statePayload.board[0], summary: {
        summary: '成绩反差短片', points: ['00:16 政治选择错 10 道', '观众吐槽重点班'], angle: '共鸣', visual: '大字报分数叠加教室',
        basis: 'asr+official+frames+comments', missing: 'LOGIN_REQUIRED', asr: { status: 'done', model: 'm.bin' },
        official: { summary: '官方摘要', outline: [{ title: '开场', t: 65, parts: [] }] }, generatedAt: 1
      } },
      { ...statePayload.board[1], summary: { summary: '只看了标题', points: [], angle: '', basis: 'metadata+comments', missing: 'LOGIN_REQUIRED', asr: { status: 'skipped', reason: 'NO_LOCAL_FILE' }, generatedAt: 1 } }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board, tools: { ...statePayload.tools, asr: false } } }))
    expect(container.querySelector('.vw-asr-line').textContent).toBe('语音转写未就绪')
    let sheet = await openSheet(container, 'BV1xx411c7mD')
    const basis = sheet.querySelector('.vw-basis')
    expect(basis.textContent).toBe('依据 · 语音转写 + 画面')
    expect(basis.classList.contains('vw-basis-sub')).toBe(true)
    expect(basis.getAttribute('title')).toBe('登录后可读字幕 · 已用本地语音转写')
    const points = [...sheet.querySelectorAll('.vw-points li')]
    expect(points[0].querySelector('.vw-pt-time').textContent).toBe('00:16')
    expect(points[0].textContent).toBe('100:16政治选择错 10 道')
    expect(points[1].querySelector('.vw-pt-time')).toBeNull()
    expect(sheet.querySelector('.vw-visual').textContent).toBe('大字报分数叠加教室')
    const official = sheet.querySelector('details.vw-official')
    expect(official.open).toBe(false)
    expect(official.querySelector('summary').textContent).toBe('B 站 AI 总结')
    expect(official.textContent).toContain('官方摘要')
    expect(official.querySelector('li').textContent).toBe('1:05开场')
    await act(async () => { sheet.querySelector('.vw-sheet-close').click() })
    sheet = await openSheet(container, 'BV1yy411c7mE')
    expect(sheet.querySelector('.vw-basis').textContent).toBe('依据 · 标题 + 热评')
    expect(sheet.querySelector('.vw-basis').getAttribute('title')).toBe('登录后可读字幕 · 下载后可转写台词')
    expect(sheet.querySelector('.vw-official')).toBeNull()
  })

  it('labels the transcription stage while a summary is running', async () => {
    const board = [{ ...statePayload.board[1], summary: null, summaryJob: { status: 'running', stage: 'asr' } }, statePayload.board[0]]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    const card = container.querySelector('[data-bvid="BV1yy411c7mE"]')
    expect(card.querySelector('[data-action="summary"]').textContent).toBe('正在转写…')
    expect(container.querySelector('.vw-asr-line')).toBeNull()
  })

  it('offers a summary from an unsummarized sheet and downloads to the library', async () => {
    const { calls, container } = await setup(route({ '/summaries': () => ({ body: {} }), '/downloads': () => ({ body: { downloads: [] } }) }))
    const sheet = await openSheet(container, 'BV1yy411c7mE')
    expect(sheet.querySelector('.vw-sheet-empty').textContent).toContain('还没有总结')
    await act(async () => { sheet.querySelector('.vw-sheet-empty button').click() })
    expect(calls.find(entry => entry.url.endsWith('/summaries')).body).toEqual({ bvids: ['BV1yy411c7mE'] })
    const primary = container.querySelector('.vw-sheet-actions [data-action="download"]')
    expect(primary.textContent).toBe('下载到素材')
    await act(async () => { primary.click() })
    expect(calls.find(entry => entry.url.endsWith('/downloads') && entry.method === 'POST').body).toEqual({ bvids: ['BV1yy411c7mE'] })
  })

  it('closes overlays with Escape in order: inline playback, sheet, then selection', async () => {
    const { container } = await setup()
    await act(async () => { container.querySelector('[data-bvid="BV1yy411c7mE"] .vw-check input').click() })
    const sheet = await openSheet(container, 'BV1xx411c7mD')
    const cover = container.querySelector('[data-bvid="BV1xx411c7mD"] .vw-cover')
    expect(sheet.contains(document.activeElement)).toBe(true)
    await act(async () => { sheet.querySelector('.vw-sheet-play').click() })
    expect(sheet.querySelector('.vw-sheet-frame')).not.toBeNull()
    expect(sheet.querySelector('.vw-sheet-close').getAttribute('aria-label')).toBe('退出播放')
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-sheet-frame')).toBeNull()
    expect(container.querySelector('.vw-sheet')).not.toBeNull()
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-sheet')).toBeNull()
    expect(document.activeElement).toBe(cover)
    expect(container.querySelector('.vw-selbar')).not.toBeNull()
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-selbar')).toBeNull()
  })

  it('lets an open dialog take Escape before the sheet', async () => {
    const { container } = await setup()
    await openSheet(container, 'BV1xx411c7mD')
    await act(async () => { container.querySelector('.vw-toolbar button[aria-label="设置"]').click() })
    expect(container.querySelector('.vw-dialog')).not.toBeNull()
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-dialog')).toBeNull()
    expect(container.querySelector('.vw-sheet')).not.toBeNull()
  })

  it('plays inline with the Bilibili embed unless a finished local file exists', async () => {
    const { container } = await setup(route({ state: { ...statePayload, downloads: [doneDownload] } }))
    let sheet = await openSheet(container, 'BV1yy411c7mE')
    expect(sheet.querySelector('.vw-pl-tip').textContent).toBe('内嵌播放')
    await act(async () => { sheet.querySelector('.vw-sheet-play').click() })
    const frame = sheet.querySelector('.vw-sheet-frame iframe')
    expect(frame.getAttribute('src')).toBe('https://player.bilibili.com/player.html?bvid=BV1yy411c7mE&autoplay=1&high_quality=1&danmaku=0')
    expect(sheet.querySelector('.vw-sheet-frame video')).toBeNull()
    await press({ key: 'Escape' })
    await press({ key: 'Escape' })
    sheet = await openSheet(container, 'BV1xx411c7mD')
    expect(sheet.querySelector('.vw-pl-tip').textContent).toBe('本地原片')
    await act(async () => { sheet.querySelector('.vw-sheet-play').click() })
    const video = sheet.querySelector('.vw-sheet-frame video')
    expect(video.getAttribute('src')).toBe(sourceMedia)
    expect(video.hasAttribute('controls')).toBe(true)
    expect(sheet.querySelector('.vw-sheet-frame iframe')).toBeNull()
    expect([...sheet.querySelectorAll('.vw-sheet-actions button')].map(node => node.textContent)).toEqual(['去剪辑', '素材', ''])
    await act(async () => { sheet.querySelector('.vw-sheet-actions [data-action="studio"]').click() })
    expect(container.querySelector('.vw-sheet')).toBeNull()
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-src[aria-pressed="true"]').getAttribute('data-source')).toBe('d1')
  })

  it('resizes the sheet from the keyboard within its limits and remembers the width', async () => {
    const { container } = await setup()
    await openSheet(container, 'BV1xx411c7mD')
    const handle = () => container.querySelector('.vw-sheet-resizer')
    const width = () => Number(handle().getAttribute('aria-valuenow'))
    expect(handle().getAttribute('role')).toBe('separator')
    expect(handle().getAttribute('aria-orientation')).toBe('vertical')
    expect(handle().getAttribute('aria-valuemin')).toBe('360')
    expect(handle().getAttribute('aria-valuemax')).toBe('664')
    expect(width()).toBe(432)
    expect(container.querySelector('.vw-sheet').style.getPropertyValue('--vw-sheet-w')).toBe('432px')
    await press({ key: 'ArrowLeft' }, handle())
    expect(width()).toBe(456)
    await press({ key: 'ArrowLeft', shiftKey: true }, handle())
    expect(width()).toBe(552)
    await press({ key: 'ArrowRight' }, handle())
    expect(width()).toBe(528)
    expect(window.localStorage.getItem('dsh-video-workbench.sheetW')).toBe('528')
    for (let index = 0; index < 6; index++) await press({ key: 'ArrowLeft', shiftKey: true }, handle())
    expect(width()).toBe(664)
    for (let index = 0; index < 6; index++) await press({ key: 'ArrowRight', shiftKey: true }, handle())
    expect(width()).toBe(360)
    await press({ key: 'Home' }, handle())
    expect(width()).toBe(432)
    await press({ key: 'ArrowLeft', shiftKey: true }, handle())
    await act(async () => { handle().dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true })) })
    expect(width()).toBe(432)
    expect(window.localStorage.getItem('dsh-video-workbench.sheetW')).toBe('432')
  })

  it('drags the sheet edge, then restores the remembered width on the next mount', async () => {
    const first = await setup()
    await openSheet(first.container, 'BV1xx411c7mD')
    const handle = first.container.querySelector('.vw-sheet-resizer')
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, clientX: 600, button: 0 })) })
    expect(document.body.classList.contains('vw-resizing')).toBe(true)
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointermove', { bubbles: true, clientX: 500 })) })
    expect(handle.getAttribute('aria-valuenow')).toBe('532')
    expect(window.localStorage.getItem('dsh-video-workbench.sheetW')).toBeNull()
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, clientX: 500 })) })
    expect(document.body.classList.contains('vw-resizing')).toBe(false)
    expect(window.localStorage.getItem('dsh-video-workbench.sheetW')).toBe('532')
    const second = await setup()
    const sheet = await openSheet(second.container, 'BV1xx411c7mD')
    expect(sheet.querySelector('.vw-sheet-resizer').getAttribute('aria-valuenow')).toBe('532')
  })

  it('shrinks the sheet with the root without changing the preference, and goes full width when narrow', async () => {
    window.localStorage.setItem('dsh-video-workbench.sheetW', '640')
    const { container } = await setup()
    await openSheet(container, 'BV1xx411c7mD')
    const handle = () => container.querySelector('.vw-sheet-resizer')
    expect(handle().getAttribute('aria-valuenow')).toBe('640')
    await act(async () => { setViewport(960) })
    expect(handle().getAttribute('aria-valuenow')).toBe('600')
    expect(handle().getAttribute('aria-valuemax')).toBe('600')
    expect(window.localStorage.getItem('dsh-video-workbench.sheetW')).toBe('640')
    await act(async () => { setViewport(700) })
    expect(handle()).toBeNull()
    expect(container.querySelector('.vw-root').getAttribute('data-narrow')).toBe('true')
    await act(async () => { setViewport(1024) })
    expect(handle().getAttribute('aria-valuenow')).toBe('640')
  })

  it('pushes the board aside on wide roots and swaps details in place, falling back to a modal overlay when narrow', async () => {
    const { container } = await setup()
    const root = () => container.querySelector('.vw-root')
    const card = bvid => container.querySelector(`.vw-card[data-bvid="${bvid}"]`)
    expect(root().hasAttribute('data-push')).toBe(false)
    let sheet = await openSheet(container, 'BV1xx411c7mD')
    expect(root().getAttribute('data-push')).toBe('true')
    expect(root().style.getPropertyValue('--vw-push')).toBe('432px')
    expect(container.querySelector('.vw-sheet-scrim')).toBeNull()
    expect(sheet.getAttribute('aria-modal')).toBe('false')
    expect(sheet.classList.contains('vw-swap')).toBe(false)
    expect(card('BV1xx411c7mD').classList.contains('vw-open')).toBe(true)
    await press({ key: 'ArrowLeft' }, container.querySelector('.vw-sheet-resizer'))
    expect(root().style.getPropertyValue('--vw-push')).toBe('456px')
    await act(async () => { card('BV1yy411c7mE').querySelector('.vw-cover').click() })
    sheet = container.querySelector('.vw-sheet')
    expect(sheet.getAttribute('data-bvid')).toBe('BV1yy411c7mE')
    expect(sheet.classList.contains('vw-swap')).toBe(true)
    expect(card('BV1xx411c7mD').classList.contains('vw-open')).toBe(false)
    expect(card('BV1yy411c7mE').classList.contains('vw-open')).toBe(true)
    await act(async () => { setViewport(700) })
    expect(root().hasAttribute('data-push')).toBe(false)
    expect(container.querySelector('.vw-sheet-scrim')).not.toBeNull()
    expect(container.querySelector('.vw-sheet').getAttribute('aria-modal')).toBe('true')
    expect(card('BV1yy411c7mE').classList.contains('vw-open')).toBe(false)
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-sheet')).toBeNull()
    expect(root().hasAttribute('data-push')).toBe(false)
    await act(async () => { setViewport(1024) })
    sheet = await openSheet(container, 'BV1xx411c7mD')
    expect(sheet.classList.contains('vw-swap')).toBe(false)
  })

  it('groups library assets into in-progress and finished, with progress and retry on the cards', async () => {
    const items = [
      libraryItem({ id: 'd2', title: '下载中的视频', status: 'running', progress: 42, createdAt: 5 }),
      libraryItem({ id: 'd3', title: '排队的视频', status: 'queued', progress: 0, createdAt: 4 }),
      libraryItem({ id: 'd4', title: '失败的视频', status: 'failed', progress: 10, error: 'DOWNLOAD_FAILED', createdAt: 3 }),
      doneRender, doneSource
    ]
    const { calls, container } = await setup(route({ library: libraryPayload(items), '/downloads/action': () => ({ body: {} }) }))
    await openTab(container, 'library')
    const group = name => container.querySelector(`[data-group="${name}"]`)
    expect([...group('active').querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))).toEqual(['d2', 'd3', 'd4'])
    expect([...group('done').querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))).toEqual(['r1', 'd1'])
    const card = id => container.querySelector(`.vw-asset[data-asset="${id}"]`)
    expect(card('d2').querySelector('.vw-feed').textContent).toBe('42%')
    expect(card('d2').querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('42')
    expect(card('d3').querySelector('.vw-feed').textContent).toBe('等待')
    expect(card('d4').querySelector('.vw-feed').textContent).toBe('需重试')
    expect(card('d4').textContent).toContain('下载失败，可以重试。')
    expect(card('d1').textContent).toContain('1080p · AV1 · 5.1 MB')
    expect(card('r1').textContent).toContain('扫光')
    expect(container.querySelector('.vw-lib-head').textContent).toContain('1 个原片 · 1 个成片')
    expect(container.querySelector('.vw-lib-rail').textContent).toContain('24.2 MB')
    expect(container.querySelector('.vw-lib-rail').textContent).toContain('/Users/me/Downloads/视频工作台')
    await act(async () => { card('d4').querySelector('.vw-asset-retry').click() })
    expect(calls.find(entry => entry.url.endsWith('/downloads/action')).body).toEqual({ id: 'd4', action: 'retry' })
    await act(async () => { card('d2').querySelector('.vw-asset-act').click() })
    expect(calls.filter(entry => entry.url.endsWith('/downloads/action')).at(-1).body).toEqual({ id: 'd2', action: 'cancel' })
    const kinds = [...container.querySelectorAll('.vw-lib-tools .vw-seg button')]
    await act(async () => { kinds[2].click() })
    expect([...container.querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))).toEqual(['r1'])
  })

  it('clears download records after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { calls, container } = await setup(route({ '/downloads': entry => ({ body: entry.method === 'DELETE' ? { downloads: [] } : statePayload }) }))
    await openTab(container, 'library')
    const clear = [...container.querySelectorAll('.vw-lib-tools button')].find(node => node.textContent === '清除记录')
    await act(async () => { clear.click() })
    expect(window.confirm).toHaveBeenCalledWith('清除下载记录？本地文件不会删除，已完成的原片会从素材里移除。')
    expect(calls.some(entry => entry.url.endsWith('/downloads') && entry.method === 'DELETE')).toBe(true)
  })

  it('enters library multi-select with checkboxes and a live count', async () => {
    const { container } = await setup()
    await openTab(container, 'library')
    const tools = () => container.querySelector('.vw-lib-tools')
    expect(tools().querySelector('[data-action="select"]').textContent).toBe('选择')
    await act(async () => { tools().querySelector('[data-action="select"]').click() })
    expect(tools().querySelector('[data-action="select"]').textContent).toBe('取消')
    expect(container.querySelectorAll('.vw-asset .vw-pick')).toHaveLength(2)
    expect(container.querySelector('.vw-lib-bulk [aria-live="polite"]').textContent).toBe('已选 0')
    expect(container.querySelector('.vw-lib-bulk [data-action="delete"]').disabled).toBe(true)
    const card = container.querySelector('.vw-asset[data-asset="d1"]')
    await act(async () => { card.click() })
    expect(card.getAttribute('data-picked')).toBe('true')
    expect(container.querySelector('.vw-lib-bulk [aria-live="polite"]').textContent).toBe('已选 1')
    expect(container.querySelector('.vw-lib-bulk [data-action="delete"]').disabled).toBe(false)
    card.focus()
    await press({ key: 'Enter' }, card)
    expect(card.getAttribute('data-picked')).toBe('false')
  })

  it('deletes two picked assets with files off and cascades originals', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { calls, container } = await setup(route({
      '/library/delete': () => ({
        body: { removed: 2, cascade: 1, removedFiles: 0, keptFiles: 2, skipped: [], library: libraryPayload([doneRender]) }
      })
    }))
    await openTab(container, 'library')
    await act(async () => { container.querySelector('[data-action="select"]').click() })
    await act(async () => { container.querySelector('.vw-asset[data-asset="d1"]').click() })
    await act(async () => { container.querySelector('.vw-asset[data-asset="r1"]').click() })
    expect(container.querySelector('.vw-bulk-count').textContent).toBe('已选 2')
    await act(async () => { container.querySelector('[data-action="delete"]').click() })
    const call = calls.find(entry => entry.url.endsWith('/library/delete'))
    expect(call.method).toBe('POST')
    expect(call.body).toEqual({ items: [{ kind: 'render', id: 'r1' }, { kind: 'source', id: 'd1' }], files: false })
    expect(window.confirm).toHaveBeenCalledWith('删除 2 个素材记录？本地文件会保留。\n原片被删会连带移除它剪出的成片。')
    expect(container.querySelector('.vw-lib-bulk')).toBeNull()
    expect(container.querySelector('.vw-lib-tools [data-action="select"]').textContent).toBe('选择')
    expect([...container.querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))).toEqual(['r1'])
  })

  it('deletes local files when the checkbox is on and asks before doing it', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { calls, container } = await setup(route({
      '/library/delete': () => ({
        body: { removed: 1, cascade: 0, removedFiles: 1, keptFiles: 0, skipped: [], library: libraryPayload([doneSource]) }
      })
    }))
    await openTab(container, 'library')
    await act(async () => { container.querySelector('[data-action="select"]').click() })
    await act(async () => { container.querySelector('.vw-asset[data-asset="r1"]').click() })
    await act(async () => { container.querySelector('.vw-bulk-files input').click() })
    await act(async () => { container.querySelector('[data-action="delete"]').click() })
    expect(window.confirm).toHaveBeenCalledWith('删除 1 个素材并删除本地文件？此操作不可撤销。')
    expect(calls.find(entry => entry.url.endsWith('/library/delete')).body).toEqual({ items: [{ kind: 'render', id: 'r1' }], files: true })
  })

  it('selects only the assets left by the current filter', async () => {
    const { container } = await setup()
    await openTab(container, 'library')
    await act(async () => { container.querySelector('[data-action="select"]').click() })
    const kinds = [...container.querySelectorAll('.vw-lib-tools .vw-seg button')]
    await act(async () => { kinds[2].click() })
    const selectAll = () => [...container.querySelectorAll('.vw-lib-bulk button')].find(node => ['全选', '全不选'].includes(node.textContent))
    expect(selectAll().textContent).toBe('全选')
    await act(async () => { selectAll().click() })
    expect(container.querySelector('.vw-bulk-count').textContent).toBe('已选 1')
    expect(container.querySelector('.vw-asset[data-asset="r1"]').getAttribute('data-picked')).toBe('true')
    expect(selectAll().textContent).toBe('全不选')
    await act(async () => { kinds[0].click() })
    expect(container.querySelector('.vw-asset[data-asset="d1"]').getAttribute('data-picked')).toBe('false')
    expect(container.querySelector('.vw-asset[data-asset="r1"]').getAttribute('data-picked')).toBe('true')
    await act(async () => { selectAll().click() })
    expect(container.querySelector('.vw-bulk-count').textContent).toBe('已选 2')
  })

  it('refreshes the list from the delete response without another /library request', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { calls, container } = await setup(route({
      '/library/delete': () => ({
        body: { removed: 1, cascade: 0, removedFiles: 0, keptFiles: 1, skipped: [{ kind: 'source', id: 'd2', reason: 'ACTIVE' }], library: libraryPayload([doneRender]) }
      })
    }))
    await openTab(container, 'library')
    await act(async () => { container.querySelector('[data-action="select"]').click() })
    await act(async () => { container.querySelector('.vw-asset[data-asset="d1"]').click() })
    const before = calls.filter(entry => entry.url.endsWith('/library')).length
    await act(async () => { container.querySelector('[data-action="delete"]').click() })
    expect(calls.filter(entry => entry.url.endsWith('/library')).length).toBe(before)
    expect([...container.querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))).toEqual(['r1'])
    expect(container.querySelector('.vw-toast').textContent).toBe('已删除 1 个素材，跳过 1 项（进行中的任务不能删）')
  })

  it('exits library multi-select with Escape', async () => {
    const { container } = await setup()
    await openTab(container, 'library')
    await act(async () => { container.querySelector('[data-action="select"]').click() })
    await act(async () => { container.querySelector('.vw-asset[data-asset="d1"]').click() })
    expect(container.querySelector('.vw-bulk-count').textContent).toBe('已选 1')
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-lib-bulk')).toBeNull()
    expect(container.querySelector('.vw-pick')).toBeNull()
    expect(container.querySelector('.vw-lib-tools [data-action="select"]').textContent).toBe('选择')
  })

  it('opens a finished asset in a player dialog with a real video and its actions', async () => {
    const { calls, container } = await setup(route({ '/downloads/action': () => ({ body: {} }) }))
    await openTab(container, 'library')
    expect(container.querySelector('.vw-player')).toBeNull()
    await act(async () => { container.querySelector('.vw-asset[data-asset="d1"] .vw-asset-main').click() })
    const player = container.querySelector('.vw-player')
    expect(player.getAttribute('role')).toBe('dialog')
    expect(player.getAttribute('aria-modal')).toBe('true')
    expect(player.contains(document.activeElement)).toBe(true)
    const video = player.querySelector('video')
    expect(video.getAttribute('src')).toBe(sourceMedia)
    expect(video.hasAttribute('controls')).toBe(true)
    expect(player.querySelector('.vw-what h3').textContent).toBe('低粉爆款.mp4')
    expect([...player.querySelectorAll('.vw-row-actions button')].map(node => node.textContent)).toEqual(['去剪辑', '在文件夹中显示', '看总结'])
    await act(async () => { player.querySelectorAll('.vw-row-actions button')[1].click() })
    expect(calls.find(entry => entry.url.endsWith('/downloads/action')).body).toEqual({ id: 'd1', action: 'reveal' })
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-player')).toBeNull()
    await act(async () => { container.querySelector('.vw-asset[data-asset="r1"] .vw-asset-main').click() })
    expect(container.querySelector('.vw-player video').getAttribute('src')).toBe(renderMedia)
    expect([...container.querySelectorAll('.vw-player .vw-row-actions button')].map(node => node.textContent)).not.toContain('去剪辑')
    await act(async () => { [...container.querySelectorAll('.vw-player .vw-row-actions button')].find(node => node.textContent === '看总结').click() })
    expect(container.querySelector('.vw-player')).toBeNull()
    expect(container.querySelector('.vw-sheet').getAttribute('data-bvid')).toBe('BV1xx411c7mD')
  })

  it('jumps from the player to the studio with that original selected', async () => {
    const second = libraryItem({ ...doneSource, id: 'd5', title: '另一个原片', finishedAt: 1765000200000, mediaUrl: '/api/video-workbench/media?kind=source&id=d5' })
    const { calls, container } = await setup(route({ library: libraryPayload([second, doneRender, doneSource]) }))
    await openTab(container, 'library')
    await act(async () => { container.querySelector('.vw-asset[data-asset="d1"] .vw-asset-main').click() })
    await act(async () => { container.querySelector('.vw-player .vw-primary').click() })
    expect(container.querySelector('.vw-player')).toBeNull()
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-src[aria-pressed="true"]').getAttribute('data-source')).toBe('d1')
    expect(container.querySelector('.vw-preview video').getAttribute('src')).toMatch(/^blob:video-workbench\//)
    expect(calls.some(entry => entry.url === sourcePreview)).toBe(true)
  })

  it('lists originals in the studio and greys out unfinished ones', async () => {
    const items = [libraryItem({ id: 'd2', title: '下载中的视频', status: 'running', progress: 42 }), doneRender, doneSource]
    const { container } = await setup(route({ library: libraryPayload(items) }))
    await openTab(container, 'studio')
    const sources = [...container.querySelectorAll('.vw-src')]
    expect(sources.map(node => node.getAttribute('data-source'))).toEqual(['d2', 'd1'])
    expect(sources[0].disabled).toBe(true)
    expect(sources[0].textContent).toContain('下载中 42%')
    expect(sources[1].getAttribute('aria-pressed')).toBe('true')
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('1:35 → 1:35')
  })

  it('shows the empty studio when nothing is downloaded', async () => {
    const { container } = await setup(route({ library: libraryPayload([]) }))
    await openTab(container, 'studio')
    expect(container.querySelector('.vw-studio .vw-empty').textContent).toContain('先下载一条原片')
    await act(async () => { container.querySelector('.vw-studio .vw-empty button').click() })
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
  })

  it('uses switches for effects and greys out silence removal and jump cuts against each other', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const fx = type => container.querySelector(`.vw-fx[data-effect="${type}"]`)
    const toggle = type => fx(type).querySelector('[role="switch"]')
    expect([...container.querySelectorAll('.vw-fx')].map(node => node.getAttribute('data-effect'))).toEqual(['clean', 'jump', 'decimate', 'sweep'])
    expect(container.querySelector('.vw-fx-summary').textContent).toBe('未选效果')
    expect(container.querySelector('.vw-start').disabled).toBe(true)
    await act(async () => { toggle('clean').click() })
    expect(toggle('clean').getAttribute('aria-checked')).toBe('true')
    expect(toggle('jump').getAttribute('aria-disabled')).toBe('true')
    expect(fx('jump').textContent).toContain('与去静音互斥')
    await act(async () => { toggle('jump').click() })
    expect(toggle('jump').getAttribute('aria-checked')).toBe('false')
    await act(async () => { toggle('clean').click() })
    expect(toggle('jump').getAttribute('aria-disabled')).toBeNull()
    await act(async () => { toggle('jump').click() })
    expect(toggle('jump').getAttribute('aria-checked')).toBe('true')
    expect(toggle('clean').getAttribute('aria-disabled')).toBe('true')
    expect(fx('clean').textContent).toContain('与跳切互斥')
    expect(fx('jump').textContent).toContain('每 3s 删 0.6s')
    expect(container.querySelector('.vw-tl-legend').textContent).toContain('跳切删除 31 段')
    expect(container.querySelectorAll('.vw-tl-remove')).toHaveLength(31)
  })

  it('disables start while a parameter is out of range and clamps it on blur', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    await act(async () => { container.querySelector('.vw-fx[data-effect="clean"] [role="switch"]').click() })
    const input = container.querySelector('.vw-fx[data-effect="clean"] .vw-param[data-param="threshold"] input[type="number"]')
    await act(async () => { setValue(input, '90') })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(container.querySelector('.vw-fx-error').textContent).toContain('20–60')
    expect(container.querySelector('.vw-start').disabled).toBe(true)
    expect(container.querySelector('.vw-start-note').textContent).toContain('阈值')
    input.focus()
    await act(async () => { input.blur() })
    expect(input.value).toBe('60')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(container.querySelector('.vw-start').disabled).toBe(false)
    await act(async () => { container.querySelector('.vw-fx[data-effect="clean"] [role="switch"]').click() })
    await act(async () => { container.querySelector('.vw-fx[data-effect="jump"] [role="switch"]').click() })
    const drop = container.querySelector('.vw-param[data-param="drop"] input[type="number"]')
    await act(async () => { setValue(drop, '1.2') })
    const every = container.querySelector('.vw-param[data-param="every"] input[type="number"]')
    await act(async () => { setValue(every, '1') })
    expect(container.querySelector('.vw-param[data-param="drop"] .vw-fx-error').textContent).toBe('需小于间隔')
    expect(container.querySelector('.vw-start').disabled).toBe(true)
  })

  it('submits the selected effects in contract order', async () => {
    const { calls, container } = await setup(route({ '/renders': () => ({ body: { renders: [] } }) }))
    await openTab(container, 'studio')
    await act(async () => { container.querySelector('.vw-fx[data-effect="sweep"] [role="switch"]').click() })
    await act(async () => { container.querySelector('.vw-fx[data-effect="clean"] [role="switch"]').click() })
    expect(container.querySelector('.vw-fx-summary').textContent).toBe('输出：去静音 · 扫光')
    await act(async () => { container.querySelector('.vw-start').click() })
    const posted = calls.find(entry => entry.url.endsWith('/renders') && entry.method === 'POST')
    expect(posted.body).toEqual({
      downloadId: 'd1',
      effects: [
        { type: 'clean', threshold: 35, minSilence: 0.4, padding: 0.12 },
        { type: 'sweep', period: 4, intensity: 0.55, slope: 0.78, warmth: 0.85 }
      ]
    })
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入剪辑队列')
  })

  it('shows a render failure next to the start button', async () => {
    const { container } = await setup(route({ '/renders': () => ({ status: 409, body: { error: { code: 'FFMPEG_MISSING' } } }) }))
    await openTab(container, 'studio')
    await act(async () => { container.querySelector('.vw-fx[data-effect="decimate"] [role="switch"]').click() })
    await act(async () => { container.querySelector('.vw-start').click() })
    expect(container.querySelector('.vw-studio-fx .vw-error').textContent).toBe('没找到 ffmpeg，请先安装。')
  })

  it('asks /analyze for silences once the parameters settle and draws them on the timeline', async () => {
    const { calls, container } = await setup()
    await openTab(container, 'studio')
    const analyses = () => calls.filter(entry => entry.url.includes('/analyze'))
    await act(async () => { container.querySelector('.vw-fx[data-effect="clean"] [role="switch"]').click() })
    expect(container.querySelector('.vw-tl-legend').textContent).toContain('正在检测静音…')
    expect(analyses()).toHaveLength(0)
    await wait(520)
    expect(analyses()).toHaveLength(1)
    expect(analyses()[0].url).toBe('/api/video-workbench/analyze?downloadId=d1&threshold=35&minSilence=0.4')
    expect(container.querySelector('.vw-tl-legend').textContent).toContain('静音 2 段')
    expect(container.querySelectorAll('.vw-tl-silence')).toHaveLength(2)
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('1:35 → 1:32')
    const threshold = container.querySelector('.vw-param[data-param="threshold"] input[type="number"]')
    await act(async () => { setValue(threshold, '40') })
    await act(async () => { setValue(threshold, '42') })
    await wait(520)
    expect(analyses()).toHaveLength(2)
    expect(analyses()[1].url).toContain('threshold=42')
  })

  it('scrubs the timeline with the pointer and plays from the drop point after release', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    expect(timeline.getAttribute('role')).toBe('slider')
    expect(timeline.getAttribute('aria-valuemin')).toBe('0')
    expect(timeline.getAttribute('aria-valuemax')).toBe('95')
    expect(timeline.getAttribute('aria-valuenow')).toBe('0')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    // jsdom has no pointer capture; emulate it so the drag keeps its target.
    timeline.setPointerCapture = () => {}
    const pointer = (type, x, target = timeline) => act(async () => {
      target.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
    })
    const video = container.querySelector('.vw-preview video')
    let paused = true
    const pause = vi.fn(() => { paused = true })
    let resumed = 0
    let current = 0
    const writes = []
    Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = () => { resumed += 1; paused = false; return Promise.resolve() }
    video.pause = pause
    await pointer('pointerdown', 20)
    expect(container.querySelector('.vw-timeline').getAttribute('data-drag')).toBe('play')
    expect(pause).not.toHaveBeenCalled()
    await pointer('pointermove', 100)
    await frame()
    expect(timeline.getAttribute('aria-valuenow')).toBe('47.5')
    expect(container.querySelector('.vw-tl-head').style.left).toBe('50%')
    await pointer('pointerup', 100)
    expect(container.querySelector('.vw-timeline').hasAttribute('data-drag')).toBe(false)
    expect(resumed).toBe(0)
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(writes).toEqual([9.5, 47.5])
    expect(resumed).toBe(0)
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(resumed).toBe(1)
    expect(paused).toBe(false)
    await pointer('pointerdown', 100)
    expect(pause).toHaveBeenCalledTimes(1)
    await pointer('pointerup', 100)
    expect(resumed).toBe(2)
    expect(timeline.getAttribute('aria-valuetext')).toBe('0:48')
  })

  it('previews from the in point after dragging a trim handle', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let paused = true
    let current = 0
    const writes = []
    const play = vi.fn(() => { paused = false; return Promise.resolve() })
    Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = play
    const handle = container.querySelector('.vw-tl-handle[data-handle="in"]')
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    await act(async () => { timeline.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    expect(play).not.toHaveBeenCalled()
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(writes).toEqual([19])
    expect(play).toHaveBeenCalledTimes(1)
    expect(paused).toBe(false)
    expect(container.querySelector('.vw-tl-in').getAttribute('aria-valuenow')).toBe('19')
  })

  it('loops a trimmed preview back to the in point when playback ends', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let paused = true
    let current = 0
    const writes = []
    const play = vi.fn(() => { paused = false; return Promise.resolve() })
    Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = play
    const handle = container.querySelector('.vw-tl-handle[data-handle="in"]')
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    await act(async () => { timeline.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    play.mockClear()
    current = 95
    paused = true
    await act(async () => { video.dispatchEvent(new window.Event('ended')) })
    expect(writes).toEqual([19, 19])
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('stops at the end when the whole film is kept', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const video = container.querySelector('.vw-preview video')
    let current = 95
    const writes = []
    const play = vi.fn(() => Promise.resolve())
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = play
    await act(async () => { video.dispatchEvent(new window.Event('ended')) })
    expect(writes).toEqual([])
    expect(play).not.toHaveBeenCalled()
  })

  it('draws the filmstrip behind the timeline once the image preloads', async () => {
    const probes = []
    class PreloadingImage {
      constructor() { probes.push(this) }
      set src(value) { this.currentSrc = value; this.onload?.() }
      get src() { return this.currentSrc }
    }
    vi.stubGlobal('Image', PreloadingImage)
    const { container } = await setup()
    await openTab(container, 'studio')
    const film = container.querySelector('.vw-tl-film')
    expect(film).not.toBeNull()
    expect(film.style.backgroundImage).toContain('kind=filmstrip')
    expect(film.style.backgroundImage).toContain('id=d1')
    expect(container.querySelector('.vw-timeline').getAttribute('data-film')).toBe('true')
    expect(probes).toHaveLength(1)
    expect(probes[0].currentSrc).toContain('kind=filmstrip')
  })

  it('steps the playhead with the arrow keys, five seconds at a time with Shift', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    await press({ key: 'ArrowRight' }, timeline)
    expect(timeline.getAttribute('aria-valuenow')).toBe('1')
    await press({ key: 'ArrowRight', shiftKey: true }, timeline)
    expect(timeline.getAttribute('aria-valuenow')).toBe('6')
    await press({ key: 'ArrowLeft', shiftKey: true }, timeline)
    await press({ key: 'ArrowLeft' }, timeline)
    expect(timeline.getAttribute('aria-valuenow')).toBe('0')
    await press({ key: 'ArrowLeft' }, timeline)
    expect(timeline.getAttribute('aria-valuenow')).toBe('0')
    await press({ key: 'End' }, timeline)
    expect(timeline.getAttribute('aria-valuenow')).toBe('95')
  })

  it('coalesces scrub seeks: one write in flight, the newest target after seeked', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let current = 0
    const writes = []
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    const pointer = (type, x) => act(async () => {
      timeline.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
    })
    await pointer('pointerdown', 20)
    expect(writes).toEqual([9.5])
    for (const x of [40, 60, 80, 100]) await pointer('pointermove', x)
    await frame()
    expect(writes).toHaveLength(1)
    await pointer('pointerup', 100)
    expect(writes).toHaveLength(1)
    expect(timeline.getAttribute('aria-valuenow')).toBe('47.5')
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(writes).toEqual([9.5, 47.5])
  })

  it('holds scrub writes to one per 100ms while the decoder is idle', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let current = 0
    const writes = []
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    const pointer = (type, x) => act(async () => {
      timeline.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
    })
    await pointer('pointerdown', 20)
    expect(writes).toEqual([9.5])
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    await pointer('pointermove', 40)
    await frame()
    expect(writes).toHaveLength(1)
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 120)) })
    expect(writes).toEqual([9.5, 19])
    await pointer('pointerup', 40)
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(writes).toEqual([9.5, 19])
  })

  it('does not start playback until a seek really lands on the target', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let paused = true
    let current = 0
    const writes = []
    const play = vi.fn(() => { paused = false; return Promise.resolve() })
    Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = play
    const pointer = (type, x) => act(async () => {
      timeline.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
    })
    await pointer('pointerdown', 100)
    await pointer('pointerup', 100)
    expect(writes).toEqual([47.5])
    // A seeked event that reports a different position must not be treated as done.
    current = 0
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(play).not.toHaveBeenCalled()
    expect(writes).toEqual([47.5, 47.5])
    current = 47.5
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(play).toHaveBeenCalledTimes(1)
    expect(paused).toBe(false)
    // A duplicate seeked must not start playback a second time.
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('retries a stuck seek once, then reloads the media and plays after recovery', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { container } = await setup()
      await openTab(container, 'studio')
      const timeline = container.querySelector('.vw-timeline')
      const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
      timeline.getBoundingClientRect = () => box
      timeline.setPointerCapture = () => {}
      const video = container.querySelector('.vw-preview video')
      let paused = true
      let current = 0
      const writes = []
      const play = vi.fn(() => { paused = false; return Promise.resolve() })
      const load = vi.fn()
      Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
      Object.defineProperty(video, 'currentTime', {
        configurable: true,
        get: () => current,
        // A stuck decoder keeps reporting its old position; writes must not
        // update the mock by themselves.
        set: value => { writes.push(value) }
      })
      video.play = play
      video.load = load
      const pointer = (type, x) => act(async () => {
        timeline.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
      })
      await pointer('pointerdown', 100)
      await pointer('pointerup', 100)
      expect(writes).toEqual([47.5])
      await act(async () => { await vi.advanceTimersByTimeAsync(3100) })
      expect(load).not.toHaveBeenCalled()
      expect(writes).toEqual([47.5, 47.5])
      await act(async () => { await vi.advanceTimersByTimeAsync(3100) })
      expect(load).toHaveBeenCalledTimes(1)
      expect(play).not.toHaveBeenCalled()
      await act(async () => { video.dispatchEvent(new window.Event('loadedmetadata')) })
      expect(writes).toEqual([47.5, 47.5, 47.5])
      current = 47.5
      await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
      expect(play).toHaveBeenCalledTimes(1)
      expect(paused).toBe(false)
    } finally { vi.useRealTimers() }
  })

  it('ignores timeupdate while a seek is pending so the playhead does not fight the drop target', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let paused = true
    let current = 0
    const writes = []
    const play = vi.fn(() => { paused = false; return Promise.resolve() })
    Object.defineProperty(video, 'paused', { configurable: true, get: () => paused, set: value => { paused = value } })
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    video.play = play
    const handle = container.querySelector('.vw-tl-handle[data-handle="in"]')
    await act(async () => { handle.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    await act(async () => { timeline.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: 40, button: 0 })) })
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(paused).toBe(false)
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 120)) })
    writes.length = 0
    await press({ key: 'ArrowRight' }, timeline)
    expect(writes).toEqual([20])
    current = 0
    await act(async () => { video.dispatchEvent(new window.Event('timeupdate')) })
    expect(writes).toEqual([20])
    expect(timeline.getAttribute('aria-valuenow')).toBe('20')
    current = 20
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
  })

  it('keeps a paused playhead outside the trim window instead of snapping it back', async () => {
    const { container } = await setup()
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const video = container.querySelector('.vw-preview video')
    let current = 0
    const writes = []
    Object.defineProperty(video, 'currentTime', {
      configurable: true,
      get: () => current,
      set: value => { current = value; writes.push(value) }
    })
    const pointer = (type, x, target = timeline) => act(async () => {
      target.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0 }))
    })
    const handle = container.querySelector('.vw-tl-handle[data-handle="in"]')
    await pointer('pointerdown', 40, handle)
    await pointer('pointerup', 40)
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    expect(container.querySelector('.vw-tl-in').getAttribute('aria-valuenow')).toBe('19')
    await pointer('pointerdown', 40, handle)
    await pointer('pointerup', 40)
    await act(async () => { video.dispatchEvent(new window.Event('seeked')) })
    current = 0
    writes.length = 0
    await act(async () => { video.dispatchEvent(new window.Event('timeupdate')) })
    expect(writes).toEqual([])
    expect(timeline.getAttribute('aria-valuenow')).toBe('0')
  })

  it('sets in and out points, loops the preview and sends the window with the render', async () => {
    const { calls, container } = await setup(route({ '/renders': () => ({ body: { renders: [] } }) }))
    await openTab(container, 'studio')
    const timeline = container.querySelector('.vw-timeline')
    const box = { left: 0, width: 200, top: 0, bottom: 44, right: 200, height: 44, x: 0, y: 0, toJSON() {} }
    timeline.getBoundingClientRect = () => box
    timeline.setPointerCapture = () => {}
    const drag = async (handle, x) => {
      const target = container.querySelector(`.vw-tl-handle[data-handle="${handle}"]`)
      await act(async () => { target.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, button: 0 })) })
      await act(async () => { timeline.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: x, button: 0 })) })
    }
    expect(container.querySelectorAll('.vw-tl-dim')).toHaveLength(0)
    await drag('in', 40)
    expect(timeline.getAttribute('aria-valuemax')).toBe('95')
    expect(container.querySelector('.vw-tl-in').getAttribute('aria-valuenow')).toBe('19')
    expect(container.querySelector('.vw-tl-in').getAttribute('aria-valuetext')).toBe('0:19')
    expect(container.querySelectorAll('.vw-tl-dim')).toHaveLength(1)
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('1:16 → 1:16')
    await drag('out', 120)
    expect(container.querySelector('.vw-tl-out').getAttribute('aria-valuenow')).toBe('57')
    expect(container.querySelector('.vw-tl-out').style.left).toBe('60%')
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('0:38 → 0:38')
    await press({ key: 'ArrowRight' }, container.querySelector('.vw-tl-in'))
    expect(container.querySelector('.vw-tl-in').getAttribute('aria-valuenow')).toBe('20')
    await press({ key: 'ArrowLeft' }, container.querySelector('.vw-tl-out'))
    expect(container.querySelector('.vw-tl-out').getAttribute('aria-valuenow')).toBe('56')
    expect(timeline.getAttribute('aria-valuenow')).toBe('56')
    await act(async () => { container.querySelector('.vw-fx[data-effect="sweep"] [role="switch"]').click() })
    await act(async () => { container.querySelector('.vw-start').click() })
    const posted = calls.find(entry => entry.url.endsWith('/renders') && entry.method === 'POST')
    expect(posted.body.trim).toEqual({ start: 20, end: 56 })
  })

  it('reports a failed silence analysis without blocking the render', async () => {
    const { container } = await setup(route({ analyze: () => ({ status: 504, body: { error: { code: 'ANALYZE_TIMEOUT' } } }) }))
    await openTab(container, 'studio')
    await act(async () => { container.querySelector('.vw-fx[data-effect="clean"] [role="switch"]').click() })
    await wait(520)
    expect(container.querySelector('[data-analysis="error"]').textContent).toContain('静音检测超时')
    expect(container.querySelector('.vw-start').disabled).toBe(false)
  })

  it('compares the original with the finished output, or previews the sweep on the original', async () => {
    const { calls, container } = await setup()
    await openTab(container, 'studio')
    const compare = id => [...container.querySelectorAll('.vw-compare button')].find(node => node.textContent === id)
    expect(container.querySelector('.vw-preview video').getAttribute('src')).toMatch(/^blob:/)
    await act(async () => { compare('剪辑后').click() })
    await waitPreview(container)
    expect(container.querySelector('.vw-preview video').getAttribute('src')).toMatch(/^blob:/)
    expect(calls.some(entry => entry.url === renderMedia)).toBe(true)
    expect(container.querySelector('.vw-preview .vw-stamp').textContent).toBe('成片')
    const withoutOutput = await setup(route({ library: libraryPayload([doneSource]) }))
    await openTab(withoutOutput.container, 'studio')
    const view = withoutOutput.container
    await act(async () => { view.querySelector('.vw-fx[data-effect="sweep"] [role="switch"]').click() })
    await act(async () => { [...view.querySelectorAll('.vw-compare button')].find(node => node.textContent === '剪辑后').click() })
    expect(view.querySelector('.vw-preview video').getAttribute('src')).toMatch(/^blob:/)
    const sweep = view.querySelector('.vw-preview .vw-sweep')
    expect(sweep.style.animationDuration).toBe('4s')
    expect(sweep.style.opacity).toBe('0.55')
    expect(view.querySelector('.vw-preview .vw-stamp').textContent).toBe('预览')
  })

  it('serves the studio preview from a blob so a custom-protocol media can seek', async () => {
    const { calls, container } = await setup()
    await openTab(container, 'studio')
    const video = container.querySelector('.vw-preview video')
    expect(video.getAttribute('src')).toMatch(/^blob:video-workbench\/\d+$/)
    expect(calls.filter(entry => entry.url === sourcePreview)).toHaveLength(1)
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('falls back to the direct media URL when the blob bridge fails', async () => {
    const { container } = await setup(route({ '/media': () => ({ status: 503, body: { error: { code: 'UNAVAILABLE' } } }) }))
    await openTab(container, 'studio')
    expect(container.querySelector('.vw-preview video').getAttribute('src')).toBe(sourcePreview)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('shows running, done and failed re-cuts in the queue with their actions', async () => {
    const items = [
      libraryItem({ id: 'r2', kind: 'render', downloadId: 'd1', title: '进行中的剪辑', effects: [{ type: 'clean' }], status: 'running', progress: 42 }),
      libraryItem({ id: 'r3', kind: 'render', downloadId: 'd1', title: '失败的剪辑', effects: [{ type: 'jump' }], status: 'failed', error: 'FFMPEG_MISSING', finishedAt: 1765000000000 }),
      { ...doneRender, effects: [{ type: 'decimate' }, { type: 'sweep' }] }, doneSource
    ]
    const { calls, container } = await setup(route({ library: libraryPayload(items), '/renders/action': () => ({ body: {} }) }))
    await openTab(container, 'studio')
    const queue = container.querySelector('.vw-queue')
    expect(queue.querySelector('.vw-queue-head').textContent).toContain('1 进行中 · 1 完成')
    const row = id => queue.querySelector(`[data-render="${id}"]`)
    expect(row('r2').querySelector('.vw-q-status').textContent).toBe('42%')
    expect(row('r1').querySelector('.vw-q-status').textContent).toBe('完成')
    expect(row('r1').textContent).toContain('抽帧 + 扫光')
    expect(row('r3').querySelector('.vw-q-status').textContent).toBe('失败')
    expect(row('r3').textContent).toContain('没找到 ffmpeg')
    expect(row('r2').querySelector('.vw-q-act').getAttribute('aria-label')).toBe('取消')
    expect(row('r1').querySelector('.vw-q-act').getAttribute('aria-label')).toBe('在文件夹中显示')
    expect(row('r3').querySelector('.vw-q-act').getAttribute('aria-label')).toBe('重试')
    await act(async () => { row('r1').querySelector('.vw-q-act').click() })
    expect(calls.find(entry => entry.url.endsWith('/renders/action')).body).toEqual({ id: 'r1', action: 'reveal' })
    await act(async () => { row('r3').querySelector('.vw-q-act').click() })
    expect(calls.filter(entry => entry.url.endsWith('/renders/action')).at(-1).body).toEqual({ id: 'r3', action: 'retry' })
    await act(async () => { row('r2').querySelector('.vw-q-act').click() })
    expect(calls.filter(entry => entry.url.endsWith('/renders/action')).at(-1).body).toEqual({ id: 'r2', action: 'cancel' })
    await act(async () => { queue.querySelector('.vw-queue-clear').click() })
    expect(calls.filter(entry => entry.url.endsWith('/renders/action')).at(-1).body).toEqual({ action: 'clear' })
  })

  it('falls back to local records when /library is unavailable', async () => {
    const { container } = await setup(route({ state: { ...statePayload, downloads: [doneDownload] }, library: () => ({ status: 404, body: { error: { code: 'NOT_FOUND' } } }) }))
    await openTab(container, 'library')
    expect(container.querySelector('.vw-warn-line').textContent).toBe('读取素材失败，先显示本机记录。')
    expect(container.querySelector('.vw-asset[data-asset="d1"]').textContent).toContain('低粉爆款')
  })

  it('signs in with a QR code and shows the active account in the toolbar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const platforms = [{ id: 'bilibili', supported: true }, { id: 'douyin', supported: false }, { id: 'xiaohongshu', supported: false }]
      let accounts = []
      const calls = installFetch(entry => {
        if (entry.url.endsWith('/accounts/login/start')) return { body: { login: { id: 'l1', platform: 'bilibili', status: 'waiting', expiresAt: 0, qr: 'data:image/gif;base64,R0lGODdh' } } }
        if (entry.url.endsWith('/accounts/login/poll')) {
          accounts = [{ id: 'bilibili-77', platform: 'bilibili', mid: 77, name: '测试号', face: '', level: 5, vip: false, active: true, status: 'ok' }]
          return { body: { status: 'done', account: accounts[0], accounts: { platforms, accounts } } }
        }
        return { body: { ...statePayload, accounts: { platforms, accounts, error: null } } }
      })
      const plugin = await loadClient()
      const host = hostContext()
      await act(async () => { plugin.apply(host.ctx) })
      const container = await mount(host)
      const toolbarAccount = container.querySelector('.vw-account')
      expect(toolbarAccount.textContent).toContain('登录')
      await act(async () => { toolbarAccount.click() })
      const dialog = container.querySelector('.vw-dialog')
      expect([...dialog.querySelectorAll('.vw-platform h3')].map(node => node.textContent)).toEqual(['B 站', '抖音', '小红书'])
      expect(dialog.querySelector('[data-platform="douyin"]').textContent).toContain('暂未支持')
      const add = [...dialog.querySelectorAll('button')].find(node => node.textContent.includes('扫码添加'))
      await act(async () => { add.click() })
      expect(calls.find(entry => entry.url.endsWith('/accounts/login/start')).body).toEqual({ platform: 'bilibili' })
      expect(dialog.querySelector('.vw-qr img').getAttribute('src')).toBe('data:image/gif;base64,R0lGODdh')
      expect(dialog.querySelector('.vw-qr [role="status"]').textContent).toBe('用 B 站 App 扫码')
      await act(async () => { await vi.advanceTimersByTimeAsync(2100) })
      expect(calls.find(entry => entry.url.endsWith('/accounts/login/poll')).body).toEqual({ id: 'l1' })
      expect(container.querySelector('.vw-toast')?.textContent).toBe('已登录 测试号')
      expect(container.querySelector('.vw-account').textContent).toContain('测试号')
      expect(container.querySelector('[data-account="bilibili-77"]').textContent).toContain('当前')
      expect(container.querySelector('.vw-platform-row[data-platform="bilibili"]').textContent).toContain('1 账号')
    } finally { vi.useRealTimers() }
  })

  it('asks for sign-in when Bilibili requires verification', async () => {
    const blocked = { ...watched, lastRun: null, lastAttempt: { at: 1, status: 'failed', error: 'BILIBILI_VERIFY' } }
    const { container } = await setup(route({ state: { ...statePayload, state: { ...statePayload.state, watches: [blocked] }, accounts: { platforms: [{ id: 'bilibili', supported: true }], accounts: [] } } }))
    expect(container.querySelector('.vw-watch-card').textContent).toContain('需要登录或验证')
    const banner = container.querySelector('.vw-banner')
    expect(banner.textContent).toContain('B 站要求验证')
    await act(async () => { banner.querySelector('button').click() })
    expect(container.querySelector('.vw-dialog .vw-platform')).not.toBeNull()
  })

  it('cycles frequent tags between only and exclude, and groups uploaders', async () => {
    const board = [
      { ...statePayload.board[0], bvid: 'BV1aa411c7mA', title: 'A', mid: 22, author: '小UP', tags: ['AI', '短片'], playFanRatio: 90 },
      { ...statePayload.board[1], bvid: 'BV1bb411c7mB', title: 'B', mid: 33, author: '大UP', tags: ['AI', '生活'], playFanRatio: 2 },
      { ...statePayload.board[0], bvid: 'BV1cc411c7mC', title: 'C', mid: 22, author: '小UP', tags: ['ai', '短片'], playFanRatio: 40, play: 400000 }
    ]
    installFetch(() => ({ body: { ...statePayload, board, state: { ...statePayload.state, watches: [] } } }))
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    expect(container.textContent).toContain('还没有监控')
    installFetch(() => ({ body: { ...statePayload, board, state: { ...statePayload.state, watches: [{ ...watched, lastRun: { ...watched.lastRun, matched: board.map(video => video.bvid), fresh: [] } }] } } }))
    await act(async () => { container.querySelector('.vw-filters button[aria-label="刷新"]').click() })
    const order = () => [...container.querySelectorAll('.vw-card')].map(card => card.getAttribute('data-bvid')).sort()
    const chips = () => [...container.querySelectorAll('.vw-chips .vw-chip')]
    expect(chips().map(chip => chip.textContent)).toEqual(['AI3', '短片2'])
    await act(async () => { chips()[1].click() })
    expect(order()).toEqual(['BV1aa411c7mA', 'BV1cc411c7mC'])
    await act(async () => { chips()[1].click() })
    expect(chips()[1].getAttribute('data-state')).toBe('exclude')
    expect(order()).toEqual(['BV1bb411c7mB'])
    await act(async () => { chips()[1].click() })
    const creatorsTab = [...container.querySelectorAll('.vw-filters .vw-seg button')].find(node => node.textContent === 'UP 主')
    await act(async () => { creatorsTab.click() })
    const rows = [...container.querySelectorAll('.vw-creator')]
    expect(rows.map(row => row.getAttribute('data-mid'))).toEqual(['22', '33'])
    expect(rows[0].textContent).toContain('2 条')
    expect(rows[0].textContent).toContain('最高 90×')
    await act(async () => { rows[0].querySelector('button').click() })
    expect(order()).toEqual(['BV1aa411c7mA', 'BV1cc411c7mC'])
    expect(container.querySelector('.vw-chips').textContent).toContain('UP：小UP')
  })

  it('saves settings, including the opt-in guest search-page reading', async () => {
    const { calls, container } = await setup(route({ '/settings': () => ({ body: { settings: statePayload.state.settings } }) }))
    await act(async () => { container.querySelector('.vw-toolbar button[aria-label="设置"]').click() })
    const dialog = container.querySelector('.vw-dialog')
    const fallback = [...dialog.querySelectorAll('.vw-switch-row')].find(node => node.textContent.includes('改读搜索页')).querySelector('input')
    expect(fallback.checked).toBe(false)
    await act(async () => { fallback.click() })
    await act(async () => { [...dialog.querySelectorAll('button')].find(node => node.textContent === '保存').click() })
    expect(calls.find(entry => entry.url.endsWith('/settings')).body).toEqual({
      downloadDir: '/Users/me/Downloads/视频工作台', browserCookies: 'none', pageFallback: true
    })
    expect(container.querySelector('.vw-dialog')).toBeNull()
  })

  it('leaves scan timing to each watch instead of the settings dialog', async () => {
    const { container } = await setup(route({ '/settings': () => ({ body: { settings: statePayload.state.settings } }) }))
    await act(async () => { container.querySelector('.vw-toolbar button[aria-label="设置"]').click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.textContent).not.toContain('默认自动扫描')
    expect(dialog.querySelector('input[type="time"]')).toBeNull()
    expect([...dialog.querySelectorAll('.vw-switch-row')].map(node => node.textContent)).toEqual(['未登录时，接口要求验证就改读搜索页'])
    expect(container.querySelector('.vw-rail-foot').textContent).toContain('扫描时间在监控里设')
  })

  it('saves and clears the Monid key from settings', async () => {
    let stored = false
    const { calls, container } = await setup(route({
      '/cross/status': () => ({ body: { monid: stored, ytdlp: true, quota: { hour: 50, day: 200 } } }),
      '/cross/key': entry => {
        if (entry.method === 'DELETE') stored = false
        else { expect(entry.body).toEqual({ key: 'monid_live_abc12345' }); stored = true }
        return { body: { monid: stored, ytdlp: true, quota: { hour: 50, day: 200 } } }
      }
    }))
    await act(async () => { container.querySelector('.vw-toolbar button[aria-label="设置"]').click() })
    let dialog = container.querySelector('.vw-dialog')
    const monid = dialog.querySelector('.vw-monid')
    expect(monid.querySelector('.vw-tag').textContent).toBe('未配置')
    expect(monid.querySelector('a[href="https://app.monid.ai/access/api-keys"]')).not.toBeNull()
    const input = monid.querySelector('input[type=password]')
    expect(input.getAttribute('autocomplete')).toBe('off')
    const saveButton = () => [...dialog.querySelectorAll('button')].find(node => node.textContent === '保存 Key')
    expect(saveButton().disabled).toBe(true)
    await act(async () => { setValue(input, ' monid_live_abc12345 ') })
    await act(async () => { saveButton().click() })
    expect(calls.some(entry => entry.url.endsWith('/cross/key') && entry.method === 'POST')).toBe(true)
    dialog = container.querySelector('.vw-dialog')
    expect(dialog.querySelector('.vw-monid .vw-tag').textContent).toBe('已保存')
    expect(dialog.querySelector('.vw-monid input[type=password]').value).toBe('')
    await act(async () => { [...dialog.querySelectorAll('button')].find(node => node.textContent === '清除').click() })
    expect(calls.some(entry => entry.url.endsWith('/cross/key') && entry.method === 'DELETE')).toBe(true)
    expect(container.querySelector('.vw-dialog .vw-monid .vw-tag').textContent).toBe('未配置')
  })

  it('benchmarks X, YouTube, TikTok and Reddit from the topics tab', async () => {
    const { calls, container } = await setup(route({
      '/demand': () => ({ body: { groups: [], sample: { videos: 2, comments: 0 }, warnings: [] } }),
      '/cross/status': () => ({ body: { monid: true, ytdlp: true, quota: { hour: 50, day: 200 } } }),
      '/cross': () => ({ body: {
        at: 1, query: '赶集', monid: true,
        groups: [
          { platform: 'x', items: [{ platform: 'x', id: 'x1', title: 'market day thread', author: '@farmer', play: 3200, likes: 90, url: 'https://x.com/farmer/status/1' }] },
          { platform: 'youtube', items: [{ platform: 'youtube', id: 'a', title: 'small town market day', author: 'KC', play: 12800, duration: 301, thumbnail: 'https://i.ytimg.com/vi/abc12345678/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=abc12345678' }] },
          { platform: 'tiktok', items: [{ platform: 'tiktok', id: 'b', title: 'market haul', author: '@mkt', play: 425897, comments: 150, thumbnail: 'https://p16-sign-va.tiktokcdn.com/obj/thumb.jpeg', url: 'https://www.tiktok.com/@mkt/video/1' }] },
          { platform: 'reddit', items: [{ platform: 'reddit', id: 'c', title: 'Small books', author: 'r/Homesteading', play: 157, comments: 17, url: 'https://www.reddit.com/r/Homesteading/comments/1x/' }] }
        ]
      } })
    }))
    await act(async () => { navTab(container, 'topics').click() })
    await openLegacy(container)
    const panel = container.querySelector('.vw-cross')
    expect(panel).not.toBeNull()
    expect([...panel.querySelectorAll('.vw-cross-col b')].map(node => node.textContent)).toEqual(['X', 'YouTube', 'TikTok', 'Reddit'])
    expect(panel.querySelector('.vw-cross-lock')).toBeNull()
    const input = panel.querySelector('input[type=search]')
    await act(async () => { setValue(input, '赶集') })
    const searchButton = [...panel.querySelectorAll('button')].find(node => node.textContent.includes('刷新对标'))
    await act(async () => { searchButton.click() })
    expect(calls.find(entry => entry.url.includes('/cross?q=')).url).toContain(`q=${encodeURIComponent('赶集')}`)
    const [xCol, ...cols] = [...container.querySelectorAll('.vw-cross-col')]
    expect(xCol.querySelector('.vw-cross-item-title').textContent).toBe('market day thread')
    expect(xCol.querySelector('.vw-cross-meta').textContent).toContain('3200 播放')
    expect(cols[0].querySelector('.vw-cross-item-title').textContent).toBe('small town market day')
    expect(cols[0].querySelector('.vw-cross-meta').textContent).toContain('1.3 万')
    expect(cols[0].querySelector('a').getAttribute('target')).toBe('_blank')
    const cover = cols[0].querySelector('.vw-cross-thumb img')
    expect(cover.getAttribute('src')).toBe('https://i.ytimg.com/vi/abc12345678/hqdefault.jpg')
    expect(cover.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(cols[1].querySelector('.vw-cross-thumb img')).not.toBeNull()
    const placeholder = cols[2].querySelector('.vw-cross-thumb')
    expect(placeholder.getAttribute('data-thumb')).toBe('empty')
    expect(placeholder.querySelector('img')).toBeNull()
    expect(cols[1].textContent).toContain('42.6 万')
    expect(cols[2].textContent).toContain('157 赞')
    expect(cols[2].textContent).toContain('来自 r/Homesteading')
    await act(async () => { panel.querySelector('button[aria-label="Monid 对标"]').click() })
    expect(container.querySelector('.vw-dialog .vw-monid')).not.toBeNull()
  })

  it('falls back to the placeholder when a benchmark thumbnail will not load', async () => {
    const { container } = await setup(route({
      '/demand': () => ({ body: { groups: [], sample: { videos: 1, comments: 0 }, warnings: [] } }),
      '/cross/status': () => ({ body: { monid: true, ytdlp: true, quota: { hour: 50, day: 200 } } }),
      '/cross': () => ({ body: {
        at: 1, query: '赶集', monid: true,
        groups: [{ platform: 'youtube', items: [{ platform: 'youtube', id: 'a', title: 'market day', author: 'KC', play: 900, thumbnail: 'https://i.ytimg.com/vi/gone/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=abc12345678' }] }]
      } })
    }))
    await act(async () => { navTab(container, 'topics').click() })
    await openLegacy(container)
    const panel = container.querySelector('.vw-cross')
    await act(async () => { setValue(panel.querySelector('input[type=search]'), '赶集') })
    await act(async () => { [...panel.querySelectorAll('button')].find(node => node.textContent.includes('刷新对标')).click() })
    const thumb = () => container.querySelector('.vw-cross-thumb')
    expect(thumb().getAttribute('data-thumb')).toBe('image')
    await act(async () => { thumb().querySelector('img').dispatchEvent(new window.Event('error', { bubbles: false })) })
    expect(thumb().getAttribute('data-thumb')).toBe('empty')
    expect(thumb().querySelector('img')).toBeNull()
  })

  it('offers a key shortcut when TikTok and Reddit are locked', async () => {
    const { container } = await setup(route({
      '/demand': () => ({ body: { groups: [], sample: { videos: 1, comments: 0 }, warnings: [] } }),
      '/cross/status': () => ({ body: { monid: false, ytdlp: true } }),
      '/cross': () => ({ body: { at: 1, query: '赶集', monid: false, groups: [
        { platform: 'x', items: [], error: 'CROSS_KEY_REQUIRED' },
        { platform: 'youtube', items: [{ platform: 'youtube', id: 'a', title: 'local hit', author: 'ch', play: 900, url: 'https://www.youtube.com/watch?v=abc12345678' }] },
        { platform: 'tiktok', items: [], error: 'CROSS_KEY_REQUIRED' },
        { platform: 'reddit', items: [], error: 'CROSS_KEY_REQUIRED' }
      ] } })
    }))
    await act(async () => { navTab(container, 'topics').click() })
    await openLegacy(container)
    const panel = container.querySelector('.vw-cross')
    await act(async () => { setValue(panel.querySelector('input[type=search]'), '赶集') })
    await act(async () => { [...panel.querySelectorAll('button')].find(node => node.textContent.includes('刷新对标')).click() })
    const lock = container.querySelector('.vw-cross-lock')
    expect(lock.textContent).toContain('解锁 X、TikTok 和 Reddit')
    expect(container.querySelector('.vw-cross-col[data-platform=youtube]').textContent).toContain('local hit')
    await act(async () => { [...lock.querySelectorAll('button')].find(node => node.textContent === '去配置').click() })
    expect(container.querySelector('.vw-dialog .vw-monid')).not.toBeNull()
  })

  it('keeps keyboard focus inside a dialog and returns it on close', async () => {
    const { container } = await setup()
    const gear = container.querySelector('.vw-toolbar button[aria-label="设置"]')
    gear.focus()
    await act(async () => { gear.click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.contains(document.activeElement)).toBe(true)
    const focusable = [...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled])')]
    focusable.at(-1).focus()
    await press({ key: 'Tab' })
    expect(document.activeElement).toBe(focusable[0])
    await press({ key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(focusable.at(-1))
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-dialog')).toBeNull()
    expect(document.activeElement).toBe(gear)
  })

  it('keeps keyboard focus inside the narrow overlay sheet but not the pushed one', async () => {
    const { container } = await setup()
    let sheet = await openSheet(container, 'BV1xx411c7mD')
    let focusable = [...sheet.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')]
    focusable.at(-1).focus()
    const tab = new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    await act(async () => { window.dispatchEvent(tab) })
    expect(tab.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(focusable.at(-1))
    await act(async () => { setViewport(700) })
    sheet = container.querySelector('.vw-sheet')
    focusable = [...sheet.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')]
    focusable.at(-1).focus()
    await press({ key: 'Tab' })
    expect(document.activeElement).toBe(focusable[0])
    await press({ key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(focusable.at(-1))
  })

  it('opens the workbench from the sidebar launcher', async () => {
    const plugin = await loadClient()
    const host = hostContext()
    await act(async () => { plugin.apply(host.ctx) })
    const launcher = host.registrations.find(entry => entry.options.name === 'main').Component
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    roots.push({ root, container })
    await act(async () => { root.render(React.createElement(launcher, { ctx: host.ctx, service: host.ctx.desktopWorkbenches, t: host.ctx.locale.bind('video-workbench') })) })
    expect(host.opened).toEqual(['local:dsh-video-workbench'])
  })

  it('keeps polling /state while a re-cut is running', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const calls = installFetch(route({ state: { ...statePayload, renders: [{ id: 'r1', title: '剪辑', effects: [], status: 'running', progress: 10 }] } }))
      const plugin = await loadClient()
      const host = hostContext()
      await act(async () => { plugin.apply(host.ctx) })
      await mount(host)
      const count = () => calls.filter(entry => entry.url.endsWith('/state')).length
      const before = count()
      await act(async () => { await vi.advanceTimersByTimeAsync(2600) })
      expect(count()).toBeGreaterThan(before)
    } finally { vi.useRealTimers() }
  })

  it('polls /library only while the library or studio tab is visible', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const calls = installFetch(route())
      const plugin = await loadClient()
      const host = hostContext()
      await act(async () => { plugin.apply(host.ctx) })
      const container = await mount(host)
      const count = () => calls.filter(entry => entry.url.endsWith('/library')).length
      await act(async () => { await vi.advanceTimersByTimeAsync(100) })
      const idle = count()
      await act(async () => { await vi.advanceTimersByTimeAsync(13000) })
      expect(count()).toBe(idle)
      await act(async () => { navTab(container, 'library').click() })
      const visible = count()
      await act(async () => { await vi.advanceTimersByTimeAsync(6100) })
      expect(count()).toBeGreaterThan(visible)
      await act(async () => { navTab(container, 'board').click() })
      const hidden = count()
      await act(async () => { await vi.advanceTimersByTimeAsync(13000) })
      expect(count()).toBe(hidden)
    } finally { vi.useRealTimers() }
  })

  it('folds the watch form into basics, performance and audience, closed by default', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const folds = [...dialog.querySelectorAll('.vw-fold')]
    expect(folds).toHaveLength(3)
    expect(folds.map(fold => fold.querySelector('.vw-fold-head b').textContent)).toEqual(['基础', '内容表现', '受众与时效'])
    expect(folds.map(fold => fold.querySelector('.vw-fold-head').getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false'])
    expect(dialog.querySelectorAll('.vw-fold-body')).toHaveLength(1)
    expect(folds[0].querySelector('.vw-fold-count').textContent).toBe('2')
    expect(folds[1].querySelector('.vw-fold-count')).toBeNull()

    const head = folds[1].querySelector('.vw-fold-head')
    await act(async () => { head.click() })
    expect(head.getAttribute('aria-expanded')).toBe('true')
    expect(dialog.querySelectorAll('.vw-fold-body')).toHaveLength(2)
    const field = label => [...dialog.querySelectorAll('.vw-field')].find(node => node.textContent.includes(label))
    await act(async () => { setValue(field('最低互动率').querySelector('input'), '5') })
    await act(async () => { setValue(field('最低收藏率').querySelector('input'), '1.5') })
    await act(async () => { setValue(field('最短时长').querySelector('input'), '60') })
    await act(async () => { setValue(field('最长时长').querySelector('input'), '600') })
    const shape = [...field('视频形态').querySelectorAll('button')].find(node => node.textContent === '原创')
    await act(async () => { shape.click() })
    expect(shape.getAttribute('aria-pressed')).toBe('true')
    expect(folds[1].querySelector('.vw-fold-count').textContent).toBe('5')
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({
      minEngagement: 0.05, minFavoriteRate: 0.015, minDuration: 60, maxDuration: 600, copyright: 'original', seenMode: 'show', excludeOrg: false
    })
  })

  it('picks enums from segments and shows the switch state in words', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const field = label => [...dialog.querySelectorAll('.vw-field')].find(node => node.textContent.includes(label))
    const segment = (label, text) => [...field(label).querySelectorAll('button')].find(node => node.textContent === text)
    await act(async () => { segment('时间范围', '14 天').click() })
    await act(async () => { segment('搜索页数', '3').click() })
    expect(segment('时间范围', '14 天').getAttribute('aria-pressed')).toBe('true')
    expect(segment('搜索页数', '3').getAttribute('aria-pressed')).toBe('true')

    await act(async () => { dialog.querySelectorAll('.vw-fold-head')[2].click() })
    const audience = [...dialog.querySelectorAll('.vw-fold')].find(node => node.textContent.includes('受众与时效'))
    const row = audience.querySelector('.vw-switch-row')
    const input = row.querySelector('input')
    expect(input.getAttribute('role')).toBe('switch')
    expect(getComputedStyle(input).width).toBe('38px')
    expect(getComputedStyle(input).height).toBe('22px')
    const state = () => row.querySelector('.vw-switch-state').textContent
    expect(state()).toBe('关闭')
    await act(async () => { input.click() })
    expect(state()).toBe('开启')

    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({ days: 14, pages: 3, excludeOrg: true })
  })

  it('saves a per-watch daily scan plan', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const plan = dialog.querySelector('.vw-schedule-field')
    const input = plan.querySelector('input[role="switch"]')
    expect(input.checked).toBe(false)
    await act(async () => { input.click() })
    await act(async () => { setValue(plan.querySelector('input[type="time"]'), '18:30') })
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({
      schedule: { enabled: true, time: '18:30' }
    })
  })

  it('saves an interval scan plan', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const plan = dialog.querySelector('.vw-schedule-field')
    await act(async () => { plan.querySelector('input[role="switch"]').click() })
    const button = text => [...plan.querySelectorAll('button')].find(node => node.textContent === text)
    await act(async () => { button('按间隔').click() })
    const grid = plan.querySelector('.vw-seg-grid')
    expect(grid).not.toBeNull()
    expect(grid.querySelectorAll('button')).toHaveLength(7)
    await act(async () => { button('每 2 小时').click() })
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({
      schedule: { enabled: true, mode: 'interval', intervalMinutes: 120 }
    })
  })

  it('turns the scan plan on when its time or interval is touched', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const plan = () => dialog.querySelector('.vw-schedule-field')
    const switchInput = () => plan().querySelector('input[role="switch"]')
    const timeInput = plan().querySelector('input[type="time"]')
    expect(switchInput().checked).toBe(false)
    expect(timeInput.disabled).toBe(false)
    await act(async () => { timeInput.focus() })
    expect(switchInput().checked).toBe(true)
    await act(async () => { switchInput().click() })
    expect(switchInput().checked).toBe(false)
    await act(async () => { setValue(plan().querySelector('input[type="time"]'), '20:15') })
    expect(switchInput().checked).toBe(true)
    await act(async () => { switchInput().click() })
    await act(async () => { [...plan().querySelectorAll('button')].find(node => node.textContent === '按间隔').click() })
    expect(switchInput().checked).toBe(true)
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.find(entry => entry.url.endsWith('/watches/update')).body).toMatchObject({
      schedule: { enabled: true, mode: 'interval' }
    })
  })

  it('keeps the save bar out of the scroll area and blocks an inverted range', async () => {
    const { calls, container } = await setup(route({ '/watches/update': () => ({ body: { watch: watched } }) }))
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.querySelector('.vw-form-scroll footer')).toBeNull()
    expect(dialog.querySelector('form > footer')).not.toBeNull()
    expect(dialog.classList.contains('vw-tall')).toBe(true)
    await act(async () => { dialog.querySelectorAll('.vw-fold-head')[1].click() })
    const field = label => [...dialog.querySelectorAll('.vw-field')].find(node => node.textContent.includes(label))
    await act(async () => { setValue(field('最短时长').querySelector('input'), '600') })
    await act(async () => { setValue(field('最长时长').querySelector('input'), '120') })
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    expect(calls.some(entry => entry.url.endsWith('/watches/update'))).toBe(false)
    expect(dialog.querySelector('.vw-error').textContent).toBe('检查一下数字和名称。')
  })

  it('shows the heat score, the measured window and the rank movement on cards, sorted by heat by default', async () => {
    const board = [
      { ...statePayload.board[0], velocity: { perHour: 1200, basis: 'observed', hours: 0.67 }, heat: { score: 92.3, parts: { ratio: 0.3, velocity: 0.3, engagement: 0.2, favorite: 0.1 } }, rank: { now: 12, his: 3, delta: 8 } },
      { ...statePayload.board[1], velocity: { perHour: 90, basis: 'average', hours: 40 }, heat: { score: 41, parts: { ratio: 0, velocity: 0, engagement: 0.1, favorite: 0.02 } }, rank: null }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    expect(container.querySelector('.vw-filters select').value).toBe('heat')
    const order = [...container.querySelectorAll('.vw-card')].map(card => card.getAttribute('data-bvid'))
    expect(order).toEqual(['BV1xx411c7mD', 'BV1yy411c7mE'])
    const first = container.querySelector('[data-bvid="BV1xx411c7mD"]')
    expect(first.querySelector('.vw-heat').textContent).toBe('热度92')
    expect(first.textContent).toContain('40 分钟')
    expect(first.querySelector('.vw-rank').textContent).toContain('排名 12')
    expect(first.querySelector('.vw-rank small').textContent).toBe('+8')
    expect(first.querySelector('.vw-rank small').className).toBe('vw-rise')
    expect(container.querySelector('[data-bvid="BV1yy411c7mE"] .vw-rank')).toBeNull()
  })

  it('breaks the heat score down in the sheet and adds coins, shares and rank to the counters', async () => {
    const board = [{
      ...statePayload.board[0], coin: 20, share: 56, rank: { now: 12, his: 3, delta: -2 },
      heat: { score: 87.4, parts: { ratio: 0.28, velocity: 0.3, engagement: 0.21, favorite: 0.08 } }
    }]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    const sheet = await openSheet(container, 'BV1xx411c7mD')
    expect(sheet.querySelector('.vw-heat-total').textContent).toBe('87')
    const rows = [...sheet.querySelectorAll('.vw-heat-row')].map(row => row.textContent)
    expect(rows).toHaveLength(4)
    expect(rows[0]).toContain('倍数')
    expect(rows[0]).toContain('0.28')
    expect(rows[1]).toContain('增速')
    const note = sheet.querySelector('.vw-metrics-note').textContent
    expect(note).toContain('投币')
    expect(note).toContain('分享 56')
    expect(note).toContain('排名 12')
    expect(sheet.querySelector('.vw-metrics-note .vw-fall').textContent).toBe('-2')
  })

  it('marks a video as new or returning with a single badge', async () => {
    const board = [
      { ...statePayload.board[0], firstSeenAt: 1765000000000, lastSeenAt: 1765000000000 },
      { ...statePayload.board[1], fans: 50000, playFanRatio: 90, fresh: false, firstSeenAt: 1764000000000, lastSeenAt: 1765000000000 }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board } }))
    const badgeText = bvid => [...container.querySelectorAll(`[data-bvid="${bvid}"] .vw-badges span`)].map(node => node.textContent)
    expect(badgeText('BV1xx411c7mD')).toEqual(['新增', '低粉爆款'])
    expect(badgeText('BV1yy411c7mE')).toEqual(['重复出现', '低粉爆款'])
  })

  it('compares the header stats with the selected watch previous run', async () => {
    const board = [
      { ...statePayload.board[0], velocity: { perHour: 1200, basis: 'observed', hours: 0.67 } },
      { ...statePayload.board[1], velocity: { perHour: 90, basis: 'average', hours: 40 } }
    ]
    const runs = [
      { watchId: 'w1', status: 'done', stats: { matched: 2, fresh: 3, engagement: 0.01, velocity: 800 } },
      { watchId: 'w1', status: 'done', stats: { matched: 3, fresh: 2, engagement: 0.03, velocity: 2000 } }
    ]
    const { container } = await setup(route({ state: { ...statePayload, board, state: { ...statePayload.state, runs } } }))
    await act(async () => { container.querySelector('[data-watch="w1"] .vw-watch-main').click() })
    const stat = label => [...container.querySelectorAll('.vw-stats div')].find(node => node.querySelector('dt').textContent === label)
    const fresh = stat('新增').querySelector('dd small')
    expect(fresh.textContent).toBe('−1')
    expect(fresh.className).toBe('vw-delta vw-fall')
    expect(stat('平均互动').querySelector('dd .vw-delta').textContent).toBe('−1.1')
    expect(stat('最高增速').querySelector('dd .vw-delta').textContent).toBe('−800')
  })

  const topicSet = (overrides = {}) => ({
    id: 't1', at: 1765000000000, watchId: null, notes: '',
    digest: { videos: 12, used: ['BV1xx411c7mD'], demand: true },
    items: [
      {
        title: 'AI 短片为什么在 24 小时里跑出来', why: '两条低粉视频都在首日冲到 90 倍播放/粉丝。', format: '短视频',
        evidence: [
          { bvid: 'BV1xx411c7mD', metric: 'ratio', value: '90×', label: '播放/粉丝' },
          { bvid: 'BV9zz411c7mZ', metric: 'play', value: '12万', label: '播放' }
        ]
      },
      {
        title: '一条视频讲清 AI 剪辑的取舍', why: '评论里反复问工具链和耗时。', format: '图文',
        evidence: [{ bvid: 'BV1yy411c7mE', metric: 'comment', value: '500', label: '评论' }]
      }
    ],
    ...overrides
  })
  const demandPayload = {
    groups: [
      { tag: 'question', label: '提问', count: 7, quotes: [{ text: '这个模型要多少钱？', like: 32, bvid: 'BV1xx411c7mD', title: '低粉爆款' }] },
      { tag: 'request', label: '请求', count: 3, quotes: [{ text: '能不能出一期完整版', like: 8, bvid: 'BV1yy411c7mE', title: '普通视频' }] },
      { tag: 'more', label: '求更多', count: 0, quotes: [] }
    ],
    sample: { videos: 12, comments: 64 }
  }
  const topicRoutes = (extra = {}) => route({
    '/topics': entry => entry.method === 'POST' ? { body: { set: topicSet() } } : { body: { topics: [] } },
    '/demand': () => ({ body: demandPayload }),
    '/budget': () => ({ body: { requests: 4, subtitles: 3, comments: 60, minutes: 2 } }),
    '/channel': () => ({ body: { mid: 42, name: '测试UP', face: '', fans: 12345 } }),
    '/watches/update': () => ({ body: { watch: watched } }),
    ...extra
  })

  it('adds a fourth topics tab and opens it from the nav', async () => {
    const { container } = await setup(topicRoutes())
    const tabs = [...container.querySelectorAll('.vw-nav [data-tab]')]
    expect(tabs.map(node => node.getAttribute('data-tab'))).toEqual(['topics', 'board', 'library', 'studio', 'publish', 'inspirations'])
    expect(navTab(container, 'publish').textContent).toBe('发布')
    expect(navTab(container, 'topics').textContent).toBe('选题')
    expect(navTab(container, 'topics').getAttribute('title')).toMatch(/⌘|Ctrl\+/)
    await openTab(container, 'topics')
    await openLegacy(container)
    expect(navTab(container, 'topics').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-topics')).not.toBeNull()
    expect(container.querySelector('.vw-topics .vw-empty')).not.toBeNull()
  })

  it('shows the empty topics state when the service has no sets yet', async () => {
    const { container } = await setup(topicRoutes())
    await openTab(container, 'topics')
    await openLegacy(container)
    expect(container.querySelector('.vw-topics .vw-empty h2').textContent).toBe('还没有选题')
    expect(container.querySelector('.vw-topics .vw-empty p').textContent).toContain('我想做')
    expect(container.querySelector('.vw-topics .vw-empty p').textContent).toContain('YouTube')
    expect(navTab(container, 'topics').querySelector('.vw-n')).toBeNull()
  })

  it('summarizes the four lanes in one line instead of four status cards', async () => {
    const centerPayload = {
      snapshot: {
        at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true,
        topics: [], platforms: ['youtube', 'tiktok', 'reddit', 'x'], sources: ['x', 'youtube', 'tiktok', 'reddit'],
        platformStats: [
          { platform: 'x', status: 'ok', count: 3, plays: 1200, topTitle: 'X 同题' },
          { platform: 'youtube', status: 'ok', count: 4, plays: 9000, topTitle: 'YouTube 同题' },
          { platform: 'tiktok', status: 'ok', count: 2, plays: 4000 },
          { platform: 'reddit', status: 'ok', count: 1, likes: 55 }
        ]
      }
    }
    const { container } = await setup(topicRoutes({ '/topic-center': () => ({ body: centerPayload }) }))
    await openTab(container, 'topics')
    await openLegacy(container)
    const lanes = [...container.querySelectorAll('.vw-tc-lane')]
    expect(lanes.map(lane => lane.getAttribute('data-platform'))).toEqual(['x', 'youtube', 'tiktok', 'reddit'])
    expect(lanes.map(lane => lane.querySelector('b').textContent)).toEqual(['X', 'YouTube', 'TikTok', 'Reddit'])
    expect(lanes.map(lane => lane.getAttribute('data-state'))).toEqual(['ok', 'ok', 'ok', 'ok'])
    expect(lanes.map(lane => lane.querySelector('span').textContent)).toEqual(['3 条', '4 条', '2 条', '1 条'])
    // The lane line is the board's provenance, so the old card copy is gone for good.
    const laneText = container.querySelector('.vw-tc-lanes').textContent
    expect(laneText).not.toContain('来源状态')
    expect(laneText).not.toContain('已接')
    expect(laneText).not.toContain('免费')
    expect(container.textContent).not.toContain('小红书')
    expect(container.textContent).not.toContain('待接')
  })

  it('walks a first-time user through direction, board and take', async () => {
    const centerPayload = {
      snapshot: {
        at: 1765000000000, source: { query: '农村赶集' }, scanning: false, intervalMinutes: 120, enabled: true,
        platforms: ['youtube'], sources: ['youtube'], platformStats: [],
        topics: [{ id: 't1', title: '山东大集羊汤', heat: 900, why: '海外对集市好奇', tags: [], representative: [] }]
      }
    }
    const { container } = await setup(topicRoutes({ '/topic-center': () => ({ body: centerPayload }) }))
    await openTab(container, 'topics')
    await openLegacy(container)

    // Three numbered steps, in reading order, without duplicate hero copy.
    const steps = [...container.querySelectorAll('.vw-tc-step')].map(node => node.textContent)
    expect(steps).toEqual(['1定方向', '2看榜'])
    expect(container.querySelector('.vw-tc-ask-label').textContent).toBe('我想做')
    expect(container.querySelector('.vw-tc-ask input').value).toBe('农村赶集')

    // The lane line sits under the filter row and the source settings stay folded.
    expect(container.querySelector('.vw-tc-board-hint')).toBeNull()
    expect(container.querySelector('.vw-tc-lanes .vw-tc-lanes-label').textContent).toBe('来源')
    expect(container.querySelectorAll('.vw-tc-lane')).toHaveLength(4)
    // A lane that is on but has no row yet says so; it is not a blank chip.
    expect(container.querySelector('.vw-tc-lane[data-platform=youtube]').textContent).toBe('YouTube未扫描')
    expect(container.querySelector('.vw-tc-lane[data-platform=x]').textContent).toBe('X已关闭')
    expect(container.querySelector('.vw-tc-lane-panel')).toBeNull()
    const laneToggle = container.querySelector('.vw-tc-lane-toggle')
    expect(laneToggle.getAttribute('aria-expanded')).toBe('false')
    await act(async () => { laneToggle.click() })
    expect(container.querySelector('.vw-tc-lane-toggle').getAttribute('aria-expanded')).toBe('true')
    expect(container.querySelectorAll('.vw-tc-lane-panel input[type=checkbox]')).toHaveLength(4)

    // Benchmarks stay folded so a newcomer sees one field, not two.
    expect(container.querySelector('.vw-tc-brief')).toBeNull()
    const more = container.querySelector('.vw-tc-more')
    expect(more.getAttribute('aria-expanded')).toBe('false')
    await act(async () => { more.click() })
    const brief = container.querySelector('.vw-tc-brief')
    expect(brief.querySelector('input').getAttribute('aria-label')).toBe('对标账号')
    expect(container.querySelector('.vw-tc-more').getAttribute('aria-expanded')).toBe('true')

    // Every row carries its own primary action, and the detail repeats it once.
    expect(container.querySelectorAll('.vw-tc-list-head span').length).toBe(3)
    expect(container.querySelector('.vw-tc-item .vw-tc-make').textContent).toBe('开做')
    expect(container.querySelectorAll('.vw-tc-detail [data-action="make"]')).toHaveLength(1)
    expect(container.querySelector('.vw-tc-take small').textContent).toBe('点一条看理由，或直接开做')
  })

  it('keeps the last source locked and says why in the settings panel', async () => {
    const centerPayload = {
      snapshot: {
        at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true,
        topics: [], platforms: ['youtube'], sources: ['youtube'],
        platformStats: [{ platform: 'youtube', status: 'ok', count: 4, plays: 9000, topTitle: 'YouTube 同题' }]
      }
    }
    const { container } = await setup(topicRoutes({ '/topic-center': () => ({ body: centerPayload }) }))
    await openTab(container, 'topics')
    await openLegacy(container)

    const lanes = [...container.querySelectorAll('.vw-tc-lane')]
    expect(lanes.map(lane => lane.getAttribute('data-state'))).toEqual(['off', 'ok', 'off', 'off'])
    expect(lanes[0].textContent).toBe('X已关闭')

    await act(async () => { container.querySelector('.vw-tc-lane-toggle').click() })
    const options = [...container.querySelectorAll('.vw-tc-lane-opt')]
    expect(options.map(option => option.querySelector('input').checked)).toEqual([false, true, false, false])
    expect(options[1].querySelector('input').disabled).toBe(true)
    expect(container.querySelector('.vw-tc-lane-panel-foot').textContent).toBe('至少保留一个来源')
  })

  it('rolls the source tick back when saving the setting fails', async () => {
    const centerPayload = {
      snapshot: {
        at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true,
        topics: [], platforms: ['x', 'youtube'], sources: ['x', 'youtube'],
        platformStats: [
          { platform: 'x', status: 'ok', count: 3 },
          { platform: 'youtube', status: 'ok', count: 4 }
        ]
      }
    }
    const { container, calls } = await setup(topicRoutes({
      '/topic-center': () => ({ body: centerPayload }),
      '/topic-center/settings': () => ({ status: 503, body: { error: { code: 'UNAVAILABLE' } } })
    }))
    await openTab(container, 'topics')
    await openLegacy(container)
    await act(async () => { container.querySelector('.vw-tc-lane-toggle').click() })

    const option = () => [...container.querySelectorAll('.vw-tc-lane-opt')][0]
    await act(async () => { option().querySelector('input').click() })
    await act(async () => {})

    const posted = calls.filter(entry => entry.url.endsWith('/topic-center/settings')).pop()
    expect(posted.body).toEqual({ sources: ['youtube'] })
    expect(option().querySelector('input').checked).toBe(true)
    expect(container.querySelector('.vw-tc-lane[data-platform=x]').getAttribute('data-state')).toBe('ok')
  })

  it('labels representative plays and shows the cover like rate as a percentage', async () => {
    const post = { platform: 'tiktok', title: '赶集碰拳', author: 'farm', url: 'https://www.tiktok.com/@farm/video/1', thumbnail: '', play: 2401000, likes: 49000, comments: 570 }
    const centerPayload = {
      snapshot: {
        at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true,
        platforms: ['youtube', 'tiktok', 'reddit', 'x'], sources: ['x', 'youtube', 'tiktok', 'reddit'], platformStats: [],
        topics: [{
          id: 't1', title: '赶集碰拳', heat: 900, why: '有量', tags: [], representative: [post],
          related: [{ ...post, ratio: 49000 / 2401000 }, { ...post, url: 'https://www.tiktok.com/@farm/video/2', ratio: 0.0004 }]
        }]
      }
    }
    const { container } = await setup(topicRoutes({ '/topic-center': () => ({ body: centerPayload }) }))
    await openTab(container, 'topics')
    await openLegacy(container)
    const meta = [...container.querySelectorAll('.vw-tc-rep-meta i')].map(node => node.textContent)
    expect(meta[0]).toBe('播放 240.1万')
    expect(container.textContent).not.toContain('tcPlays')
    const covers = [...container.querySelectorAll('.vw-tc-cover-meta')]
    expect(covers[0].querySelector('i').textContent).toBe('赞率 2.0%')
    expect(covers[1].querySelector('i')).toBeNull()
    expect(container.textContent).not.toContain('0.0×')
  })

  const repPost = {
    platform: 'youtube', title: 'Historic Market in Yunnan', author: 'farm',
    url: 'https://www.youtube.com/watch?v=mEzL4oiPSiw', thumbnail: '', play: 2400000, likes: 51000, comments: 890
  }
  const repPayload = (representative = [repPost]) => ({
    snapshot: {
      at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true,
      platforms: ['x', 'youtube', 'tiktok', 'reddit'], sources: ['x', 'youtube', 'tiktok', 'reddit'], platformStats: [],
      topics: [{ id: 't1', title: '云南古集', heat: 900, why: '有量', tags: [], representative, related: [] }]
    }
  })

  it('breaks a representative video down in place, with the button outside the link', async () => {
    const breakdown = {
      status: 'done',
      result: {
        url: repPost.url, platform: 'youtube', title: repPost.title, hook: '镜头直接怼进人堆',
        timeline: [{ t: '00:24', label: '赶集开场', note: '俯拍人流再落下' }],
        highlights: [{ t: '00:30', why: '摊主砍价最常被回看' }],
        visual: '手持跟拍', why: '集市声音密度高', shoot: ['先去早市收声', '前 3 秒给最挤的摊位'],
        basis: ['public', 'meta', 'subs'], model: 'test-model', generatedAt: 1
      }
    }
    const { calls, container } = await setup(topicRoutes({
      '/topic-center': () => ({ body: repPayload() }),
      '/topic-center/breakdown': () => ({ body: { breakdown } })
    }))
    await openTab(container, 'topics')
    await openLegacy(container)
    const box = container.querySelector('.vw-tc-rep-box')
    expect(box.querySelector('a.vw-tc-rep')).not.toBeNull()
    const trigger = box.querySelector('.vw-tc-break-btn')
    expect(trigger.closest('a')).toBeNull()
    expect(trigger.textContent).toBe('拆解')
    expect(container.querySelector('.vw-tc-break')).toBeNull()
    await act(async () => { trigger.click() })
    await act(async () => {})
    const posted = calls.filter(entry => entry.url.endsWith('/topic-center/breakdown') && entry.method === 'POST').pop()
    expect(posted.body.url).toBe(repPost.url)
    expect(posted.body.item.play).toBe(2400000)
    const panel = container.querySelector('.vw-tc-break')
    expect(panel.getAttribute('data-state')).toBe('done')
    expect(panel.querySelector('.vw-tc-break-hook').textContent).toContain('镜头直接怼进人堆')
    expect(panel.querySelector('.vw-tc-break-steps time').textContent).toBe('00:24')
    expect(panel.querySelectorAll('.vw-tc-break-shoot li')).toHaveLength(2)
    expect(panel.textContent).not.toContain('只拿到公开数据')
    expect(trigger.textContent).toBe('收起')
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    await act(async () => { trigger.click() })
    expect(container.querySelector('.vw-tc-break')).toBeNull()
    expect(trigger.textContent).toBe('拆解')
  })

  it('marks a public-data-only breakdown and retries a failed one', async () => {
    const publicOnly = {
      status: 'done',
      result: {
        url: repPost.url, platform: 'youtube', title: repPost.title, hook: '', timeline: [], highlights: [],
        visual: '', why: '播放撑起来的热', shoot: [], basis: ['public'], note: 'BREAKDOWN_BLOCKED', generatedAt: 1
      }
    }
    let reply = { status: 'failed', error: 'SOMETHING_NEW' }
    const { calls, container } = await setup(topicRoutes({
      '/topic-center': () => ({ body: repPayload() }),
      '/topic-center/breakdown': entry => {
        if (entry.method === 'POST') return { body: { breakdown: reply } }
        return { body: { breakdown: publicOnly } }
      }
    }))
    await openTab(container, 'topics')
    await openLegacy(container)
    await act(async () => { container.querySelector('.vw-tc-break-btn').click() })
    await act(async () => {})
    let panel = container.querySelector('.vw-tc-break')
    expect(panel.getAttribute('data-state')).toBe('failed')
    expect(panel.textContent).toContain('这条没拆成')
    const retry = panel.querySelector('.vw-tc-break-act')
    expect(retry.textContent).toBe('重试')
    reply = publicOnly
    await act(async () => { retry.click() })
    await act(async () => {})
    panel = container.querySelector('.vw-tc-break')
    expect(panel.getAttribute('data-state')).toBe('done')
    expect(panel.querySelector('.vw-tc-break-note').textContent).toContain('只拿到公开数据')
    expect(panel.textContent).toContain('播放撑起来的热')
    expect(panel.querySelector('.vw-tc-break-steps')).toBeNull()
    expect(calls.filter(entry => entry.url.endsWith('/topic-center/breakdown') && entry.method === 'POST')).toHaveLength(2)
  })

  it('drafts two topics, with format and evidence chips, and wires known evidence to the sheet', async () => {
    const { calls, container } = await setup(topicRoutes())
    await openTab(container, 'topics')
    await openLegacy(container)
    await act(async () => { setValue(container.querySelector('.vw-topic-focus input'), 'AI 短片') })
    const draft = [...container.querySelectorAll('.vw-topics-tools button')].find(node => node.textContent.includes('生成选题'))
    await act(async () => { draft.click(); await Promise.resolve() })
    const posted = calls.find(entry => entry.url.endsWith('/topics') && entry.method === 'POST')
    expect(posted.body).toEqual({ watchId: null, focus: 'AI 短片' })
    const cards = [...container.querySelectorAll('.vw-topic')]
    expect(cards).toHaveLength(2)
    expect(cards[0].querySelector('h3').textContent).toBe('AI 短片为什么在 24 小时里跑出来')
    expect(cards[0].querySelector('.vw-topic-format').textContent).toBe('短视频')
    expect(cards[1].querySelector('.vw-topic-format').textContent).toBe('图文')
    const chips = [...cards[0].querySelectorAll('.vw-topic-ev')]
    expect(chips.map(chip => chip.textContent)).toEqual(['播放/粉丝 90×', '播放 12万'])
    expect(chips[0].getAttribute('title')).toBe('BV1xx411c7mD')
    expect(chips[0].tagName).toBe('BUTTON')
    expect(chips[1].tagName).toBe('SPAN')
    expect(navTab(container, 'topics').querySelector('.vw-n').textContent).toBe('2')
    await act(async () => { chips[0].click() })
    expect(container.querySelector('.vw-sheet')?.getAttribute('data-bvid')).toBe('BV1xx411c7mD')
  })

  it('maps MODEL_REQUIRED to the model hint and other failures to the retry text', async () => {
    let status = 409
    const { container } = await setup(topicRoutes({ '/topics': entry => entry.method === 'POST' ? { status, body: { error: { code: status === 409 ? 'MODEL_REQUIRED' : 'TOPICS_FAILED' } } } : { body: { topics: [] } } }))
    await openTab(container, 'topics')
    await openLegacy(container)
    const draft = [...container.querySelectorAll('.vw-topics-tools button')].find(node => node.textContent.includes('生成选题'))
    await act(async () => { draft.click(); await Promise.resolve() })
    expect(container.querySelector('.vw-topics .vw-error').textContent).toBe('先在 DSH 里设置默认模型，再生成选题。')
    status = 502
    await act(async () => { draft.click(); await Promise.resolve() })
    expect(container.querySelector('.vw-topics .vw-error').textContent).toBe('这次没有生成出来，可以再试一次。')
  })

  it('lists only demand groups with comments, with their counts and quotes', async () => {
    const { container } = await setup(topicRoutes())
    await openTab(container, 'topics')
    await openLegacy(container)
    const demand = container.querySelector('.vw-demand')
    expect(demand.querySelector('.vw-demand-head').textContent).toBe('观众需求')
    expect(demand.querySelector('.vw-demand-sub').textContent).toBe('12 条视频 · 64 条评论')
    const groups = [...demand.querySelectorAll('.vw-demand-group')]
    expect(groups.map(group => group.getAttribute('data-tag'))).toEqual(['question', 'request'])
    expect(groups.map(group => group.querySelector('.vw-demand-count').textContent)).toEqual(['7', '3'])
    expect(groups[0].querySelector('.vw-demand-text').textContent).toBe('这个模型要多少钱？')
    expect(groups[0].querySelector('small').textContent).toContain('♥ 32')
    expect(demand.textContent).not.toContain('求更多')
  })

  it('switches a watch to a channel, finds the uploader and saves it by mid', async () => {
    const { calls, container } = await setup(topicRoutes())
    await act(async () => { container.querySelector('.vw-watch-gear').click() })
    const dialog = container.querySelector('.vw-dialog')
    const field = label => [...dialog.querySelectorAll('.vw-field')].find(node => node.firstElementChild?.textContent === label)
    const kind = [...field('监控类型').querySelectorAll('button')].find(node => node.textContent === 'UP 主')
    await act(async () => { kind.click() })
    expect(kind.getAttribute('aria-pressed')).toBe('true')
    expect(field('关键词')).toBeUndefined()
    expect(field('必须包含标签')).toBeUndefined()
    expect(field('排除词')).toBeUndefined()
    expect(field('投稿页数')).not.toBeUndefined()
    const query = dialog.querySelector('.vw-channel-field input')
    expect(query.getAttribute('placeholder')).toBe('输入 UP 主名字')
    await act(async () => { setValue(query, '测试UP') })
    const find = [...dialog.querySelectorAll('.vw-channel-field button')].find(node => node.textContent === '查找')
    await act(async () => { find.click(); await Promise.resolve() })
    expect(calls.find(entry => entry.url.includes('/channel?name='))?.url).toContain(encodeURIComponent('测试UP'))
    expect(dialog.querySelector('.vw-channel-picked b').textContent).toBe('@测试UP · 12,345 粉丝')
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    const posted = calls.find(entry => entry.url.endsWith('/watches/update'))
    expect(posted.body).toMatchObject({ id: 'w1', kind: 'channel', channel: { mid: 42, name: '测试UP' } })
    expect(posted.body.channel).toMatchObject({ mid: 42, fans: 12345 })
  })

  it('shows the scan budget under the filters, and stays quiet when it fails', async () => {
    const { container } = await setup(topicRoutes())
    await act(async () => { container.querySelector('.vw-watch-card[data-watch="w1"] .vw-watch-main').click() })
    expect(container.querySelector('.vw-main .vw-budget').textContent).toBe('本次预计 4 次请求 · 约 2 分钟')
    const failed = await setup(topicRoutes({ '/budget': () => ({ status: 500, body: { error: { code: 'UNAVAILABLE' } } }) }))
    await act(async () => { failed.container.querySelector('.vw-watch-card[data-watch="w1"] .vw-watch-main').click() })
    expect(failed.container.querySelector('.vw-budget')).toBeNull()
    expect(failed.container.querySelector('.vw-main .vw-error')).toBeNull()
  })

  it('builds a standalone, escaped topics export', async () => {
    const plugin = await loadClient()
    const set = topicSet({
      notes: '<b>x</b>',
      items: [{
        title: '<script>alert(1)</script>', why: 'a & b "quoted"', format: '串帖',
        evidence: [{ bvid: 'BV1xx411c7mD', metric: 'play', value: "1'000", label: '播放' }]
      }]
    })
    const html = plugin.buildTopicsHtml({ set, demand: demandPayload, watchName: '<i>AI</i>', now: 1765000000000 })
    expect(html.startsWith('<!doctype html><html lang="zh">')).toBe(true)
    expect(html).toContain('<style>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).toContain('a &amp; b &quot;quoted&quot;')
    expect(html).toContain('1&#39;000')
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('undefined')
    expect(html).toContain('观众需求')
    expect(html).toContain('这个模型要多少钱？')
  })

  it('renders English copy', async () => {
    installFetch(route())
    const plugin = await loadClient()
    const host = hostContext('en')
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    await act(async () => {})
    expect([...container.querySelectorAll('.vw-nav button')].map(node => node.firstChild.textContent)).toEqual(['Topics', 'Clips', 'Library', 'Cut', 'Publish', 'Inspiration'])
    await openTab(container, 'studio')
    expect(container.querySelector('.vw-start').textContent).toBe('Start re-cut')
  })

  const projectBase = {
    id: 'p1', title: '农村赶集', targets: ['tiktok'], topic: null, watchId: 'w1',
    downloadIds: ['d1'], renderIds: [], publish: null, stage: 'clip',
    counts: { downloads: 1, downloadsDone: 1, renders: 0, rendersDone: 0 }, coverUrl: null, createdAt: 1, updatedAt: 1
  }
  const projectState = (project = projectBase, extra = {}) => ({ ...statePayload, projects: [project], activeProject: project?.id ?? null, ...extra })
  const packed = {
    ...projectBase, stage: 'package', renderIds: ['r1'],
    publish: {
      ytTitle: 'Country market day', tkTitle: '赶集啦', description: '一场农村大集，从清早摆摊到午后收摊。素材来源：小UP。',
      tagsYt: ['market', 'rural', 'china'], tagsTk: ['赶集', '#农村', 'vlog'], transform: '',
      sources: [{ url: 'https://www.bilibili.com/video/BV1xx411c7mD', title: '低粉爆款', author: '小UP', license: '转载·需授权' }],
      coverAt: null, coverFile: null,
      checks: { title: true, description: true, tags: true, aspect: true, duration: true, source: true, transform: false, cover: false, license: true },
      links: { youtube: null, tiktok: null }, at: 1
    }
  }
  const bodyOf = (calls, path) => calls.filter(entry => new URL(entry.url, 'http://local').pathname.endsWith(path)).at(-1)?.body

  it('keeps the project bar hidden until a project exists', async () => {
    const { container } = await setup()
    expect(container.querySelector('.vw-projbar')).toBeNull()
    expect(container.querySelector('.vw-projline')).toBeNull()
  })

  it('shows the active project bar with the steps up to the current stage', async () => {
    let active = 'p1'
    const { calls, container } = await setup(route({
      state: () => projectState(projectBase, { activeProject: active }),
      '/projects/active': entry => { active = entry.body.id; return { body: { activeProject: active } } }
    }))
    const bar = container.querySelector('.vw-projbar')
    expect(bar.getAttribute('data-stage')).toBe('clip')
    expect(bar.querySelector('.vw-projbar-title').textContent).toBe('农村赶集')
    expect([...bar.querySelectorAll('.vw-target')].map(node => node.textContent)).toEqual(['TikTok'])
    expect([...bar.querySelectorAll('.vw-steps li')].map(node => [node.getAttribute('data-stage'), node.getAttribute('data-state'), node.querySelector('.vw-step-mark').textContent]))
      .toEqual([['topic', 'done', '✓'], ['reference', 'done', '✓'], ['clip', 'now', '●'], ['package', 'todo', '○'], ['published', 'todo', '○']])
    const next = bar.querySelector('[data-action="next"]')
    expect(next.textContent).toBe('下一步 · 去剪辑')
    await act(async () => { next.click() })
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
    await act(async () => { container.querySelector('.vw-projbar [data-action="more"]').click() })
    await act(async () => { container.querySelector('.vw-projbar [data-action="clear"]').click() })
    expect(bodyOf(calls, '/projects/active')).toEqual({ id: null })
    expect(container.querySelector('.vw-toast').textContent).toBe('已清除当前片子，片子本身还在')
    expect(container.querySelector('.vw-projbar').classList.contains('vw-projbar-idle')).toBe(true)
  })

  it('derives the stage locally when the service sends a bare project', async () => {
    const bare = { ...projectBase, stage: undefined, downloadIds: ['d1'] }
    const { container } = await setup(route({ state: projectState(bare, { downloads: [{ ...doneDownload, status: 'running', progress: 20 }] }) }))
    expect(container.querySelector('.vw-projbar').getAttribute('data-stage')).toBe('reference')
  })

  it('adds the selected videos to the active project and lands on its library', async () => {
    let current = { ...projectBase, downloadIds: [], stage: 'topic' }
    const { calls, container } = await setup(route({
      state: () => projectState(current),
      '/projects/attach': entry => {
        current = { ...current, downloadIds: ['d1'], stage: 'reference' }
        return { body: { project: current, downloads: [] } }
      }
    }))
    expect(container.querySelector('.vw-projline').textContent).toContain('本片已收 0 条')
    expect(container.querySelector('.vw-projline input').checked).toBe(true)
    expect(container.querySelector('.vw-head h1').textContent).toBe('AI 视频')
    await act(async () => { container.querySelector('.vw-card[data-bvid="BV1xx411c7mD"] .vw-check input').click() })
    const attach = container.querySelector('.vw-selbar [data-action="attach"]')
    expect(attach.textContent).toBe('加入片子')
    await act(async () => { attach.click() })
    expect(bodyOf(calls, '/projects/attach')).toEqual({ id: 'p1', bvids: ['BV1xx411c7mD'] })
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入 1 条')
    expect(navTab(container, 'library').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-projbar').getAttribute('data-stage')).toBe('reference')
  })

  it('asks which project to add to when none is active, then attaches to the pick', async () => {
    const { calls, container } = await setup(route({
      state: projectState(projectBase, { activeProject: null }),
      '/projects/active': entry => ({ body: { activeProject: entry.body.id } }),
      '/projects/attach': () => ({ body: { project: projectBase, downloads: [] } })
    }))
    expect(container.querySelector('.vw-projbar-idle')).not.toBeNull()
    await act(async () => { container.querySelector('.vw-card[data-bvid="BV1yy411c7mE"] .vw-check input').click() })
    const attach = container.querySelector('.vw-selbar [data-action="attach"]')
    expect(attach.textContent).toBe('加入片子…')
    await act(async () => { attach.click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.textContent).toContain('把 1 条加入哪个片子？')
    await act(async () => { dialog.querySelector('[data-project="p1"] .vw-proj-pick').click() })
    expect(bodyOf(calls, '/projects/active')).toEqual({ id: 'p1' })
    expect(bodyOf(calls, '/projects/attach')).toEqual({ id: 'p1', bvids: ['BV1yy411c7mE'] })
    expect(container.querySelector('.vw-dialog')).toBeNull()
  })

  it('switches project from the picker and deletes one after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const other = { ...projectBase, id: 'p2', title: '第二部', targets: ['youtube'], watchId: null, downloadIds: [] }
    let active = 'p1'
    let list = [projectBase, other]
    const { calls, container } = await setup(route({
      state: () => projectState(projectBase, { projects: list, activeProject: active }),
      '/projects/active': entry => { active = entry.body.id; return { body: { activeProject: active } } },
      '/projects/delete': entry => {
        list = list.filter(project => project.id !== entry.body.id)
        active = null
        return { body: { projects: list, activeProject: active } }
      }
    }))
    await act(async () => { container.querySelector('.vw-projbar [data-action="switch"]').click() })
    let dialog = container.querySelector('.vw-dialog')
    expect(dialog.querySelectorAll('.vw-proj-pick')).toHaveLength(2)
    expect(dialog.querySelector('.vw-proj-list li[data-project="p1"] .vw-badge').textContent).toBe('当前')
    await act(async () => { dialog.querySelector('.vw-proj-list li[data-project="p2"] .vw-proj-pick').click() })
    expect(bodyOf(calls, '/projects/active')).toEqual({ id: 'p2' })
    expect(container.querySelector('.vw-toast').textContent).toBe('已切到「第二部」')
    expect(container.querySelector('.vw-projbar-title').textContent).toBe('第二部')
    expect(container.querySelector('.vw-dialog')).toBeNull()
    await act(async () => { container.querySelector('.vw-projbar [data-action="switch"]').click() })
    dialog = container.querySelector('.vw-dialog')
    await act(async () => { dialog.querySelector('.vw-proj-list li[data-project="p2"] [data-action="delete"]').click() })
    expect(window.confirm).toHaveBeenCalledWith('删除片子「第二部」？监控、原片和成片都会保留。')
    expect(bodyOf(calls, '/projects/delete')).toEqual({ id: 'p2' })
    expect(dialog.querySelectorAll('.vw-proj-pick')).toHaveLength(1)
    expect(container.querySelector('.vw-projbar').classList.contains('vw-projbar-idle')).toBe(true)
  })

  it('starts a project from a topic and opens the board on its new watch', async () => {
    const topic = {
      id: 'tc-1', title: '农村赶集', heat: 900, why: '海外对乡村集市好奇', tags: [], coverage: { youtube: true, x: false },
      representative: [{ platform: 'tiktok', title: '赶集', url: 'https://www.tiktok.com/@farm/video/1', play: 1000 }]
    }
    const snapshot = { at: 1765000000000, source: {}, scanning: false, intervalMinutes: 120, enabled: true, platforms: [], sources: [], platformStats: [], topics: [topic] }
    const newWatch = { ...watched, id: 'w2', name: '农村赶集', keywords: ['农村赶集'], lastRun: null }
    let state = statePayload
    const { calls, container } = await setup(topicRoutes({
      state: () => state,
      '/topic-center': () => ({ body: { snapshot } }),
      '/projects': entry => {
        const project = { ...projectBase, downloadIds: [], stage: 'topic', watchId: 'w2' }
        state = { ...statePayload, state: { ...statePayload.state, watches: [watched, newWatch] }, projects: [project], activeProject: 'p1' }
        return { body: { project, projects: [project], activeProject: 'p1' } }
      }
    }))
    await openTab(container, 'topics')
    await openLegacy(container)
    const rowMake = container.querySelector('.vw-tc-item[data-topic="tc-1"] .vw-tc-make')
    expect(rowMake.textContent).toBe('开做')
    expect(container.querySelector('.vw-tc-detail [data-action="make"]').textContent).toBe('开做这条')
    await act(async () => { rowMake.click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.querySelector('input[name="title"]').value).toBe('农村赶集')
    expect(dialog.querySelector('input[name="target-tiktok"]').checked).toBe(true)
    expect(dialog.querySelector('input[name="target-youtube"]').checked).toBe(false)
    await act(async () => { dialog.querySelector('input[name="target-tiktok"]').click() })
    expect(dialog.querySelector('button[type="submit"]').disabled).toBe(true)
    expect(dialog.textContent).toContain('至少选一个平台')
    await act(async () => { dialog.querySelector('input[name="target-youtube"]').click() })
    await act(async () => { dialog.querySelector('button[type="submit"]').click() })
    expect(bodyOf(calls, '/projects')).toEqual({
      title: '农村赶集', targets: ['youtube'], watch: true,
      topic: { id: 'tc-1', title: '农村赶集', why: '海外对乡村集市好奇', platforms: ['youtube', 'tiktok'], url: 'https://www.tiktok.com/@farm/video/1' }
    })
    expect(container.querySelector('.vw-dialog')).toBeNull()
    expect(navTab(container, 'board').getAttribute('aria-current')).toBe('page')
    expect(container.querySelector('.vw-head h1').textContent).toBe('农村赶集')
    expect(container.querySelector('.vw-toast').textContent).toBe('已新建片子「农村赶集」')
    expect(container.querySelector('.vw-projbar').getAttribute('data-stage')).toBe('topic')
  })

  it('keeps the create dialog open and explains a failed create', async () => {
    const { container } = await setup(route({ state: projectState(), '/projects': () => ({ status: 409, body: { error: { code: 'PROJECT_LIMIT' } } }) }))
    await act(async () => { container.querySelector('.vw-projbar [data-action="more"]').click() })
    await act(async () => { container.querySelector('.vw-projbar [data-action="new"]').click() })
    const dialog = container.querySelector('.vw-dialog')
    expect(dialog.querySelector('button[type="submit"]').disabled).toBe(true)
    expect(dialog.textContent).toContain('先写个标题')
    await act(async () => { setValue(dialog.querySelector('input[name="title"]'), '第二部') })
    await act(async () => { dialog.querySelector('button[type="submit"]').click() })
    expect(container.querySelector('.vw-dialog .vw-error').textContent).toBe('片子已满 50 个，先删掉不用的。')
    expect(container.querySelector('.vw-toast').textContent).toBe('片子已满 50 个，先删掉不用的。')
  })

  it('filters the library to the project and offers re-cut and package actions', async () => {
    const other = libraryItem({ id: 'd2', bvid: 'BV1yy411c7mE', title: '普通视频', exists: true, file: '/tmp/b.mp4', mediaUrl: '/api/video-workbench/media?kind=source&id=d2', finishedAt: 1 })
    const { container } = await setup(route({
      state: projectState({ ...projectBase, renderIds: ['r1'], stage: 'package' }, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      library: libraryPayload([doneRender, doneSource, other])
    }))
    await openTab(container, 'library')
    const ids = () => [...container.querySelectorAll('.vw-asset')].map(node => node.getAttribute('data-asset'))
    expect(container.querySelector('.vw-lib-scope [data-scope="project"]').getAttribute('aria-pressed')).toBe('true')
    expect(ids()).toEqual(['r1', 'd1'])
    expect(container.querySelector('.vw-asset[data-asset="r1"] .vw-aspect').textContent).toBe('9:16')
    await act(async () => { container.querySelector('.vw-lib-scope [data-scope="all"]').click() })
    expect(ids()).toEqual(['r1', 'd1', 'd2'])
    expect(container.querySelector('.vw-asset[data-asset="d2"] [data-action="package"]')).toBeNull()
    await act(async () => { container.querySelector('.vw-asset[data-asset="r1"] [data-action="package"]').click() })
    expect(container.querySelector('.vw-pack')).not.toBeNull()
    expect(container.querySelector('.vw-pack [data-action="generate"]').textContent).toBe('生成发布包')
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-pack')).toBeNull()
    await act(async () => { container.querySelector('.vw-asset[data-asset="d2"] [data-action="studio"]').click() })
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
  })

  it('writes the chosen frame, fit and project into the re-cut request', async () => {
    const { calls, container } = await setup(route({
      state: projectState(projectBase, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '16:9', effects: [] }] }),
      '/renders': () => ({ body: { renders: [] } })
    }))
    await openTab(container, 'studio')
    const frame = container.querySelector('.vw-frame')
    expect(container.querySelector('.vw-studio-target').textContent).toBe('目标 TikTok · 建议 9:16，≤10 分钟')
    expect(frame.textContent).toContain('成片会归到「农村赶集」')
    const aspectButton = label => [...frame.querySelectorAll('.vw-seg button')].find(node => node.textContent === label)
    await act(async () => { aspectButton('原画').click() })
    expect(frame.querySelector('.vw-frame-fit')).toBeNull()
    await act(async () => { aspectButton('9:16 竖屏').click() })
    expect(aspectButton('9:16 竖屏').getAttribute('aria-pressed')).toBe('true')
    await act(async () => { aspectButton('裁切').click() })
    expect(container.querySelector('.vw-start-hint').textContent).toBe('先打开至少一个效果')
    await act(async () => { container.querySelector('.vw-fx[data-effect="decimate"] [role="switch"]').click() })
    expect(container.querySelector('.vw-start-hint')).toBeNull()
    await act(async () => { container.querySelector('.vw-start').click() })
    expect(bodyOf(calls, '/renders')).toEqual({ downloadId: 'd1', effects: [{ type: 'decimate', fps: 12 }], aspect: '9:16', fit: 'crop', projectId: 'p1' })
    expect(container.querySelector('.vw-q-row[data-render="r1"] .vw-aspect-tag').textContent).toBe('16:9')
  })

  it('warns when the cut runs past the YouTube Shorts limit', async () => {
    const long = { ...doneSource, duration: 400 }
    const { container } = await setup(route({ state: projectState({ ...projectBase, targets: ['youtube', 'tiktok'] }), library: libraryPayload([long]) }))
    await openTab(container, 'studio')
    const notes = container.querySelector('.vw-frame-notes')
    expect([...container.querySelectorAll('.vw-studio-target span')].map(node => node.textContent))
      .toEqual(['目标 YouTube · 建议 9:16 竖版 Shorts，≤3 分钟', '目标 TikTok · 建议 9:16，≤10 分钟'])
    expect(notes.querySelector('[data-warn="length"]').textContent).toContain('超过建议的 3 分钟')
  })

  it('renders the package sheet with nine checks and four cover frames, then saves the transform, cover and link', async () => {
    let current = packed
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const { calls, container } = await setup(route({
      state: () => projectState(current, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/cover': entry => ({ body: { coverUrl: `/api/video-workbench/media?kind=cover&id=p1&at=${new URL(entry.url, 'http://local').searchParams.get('at')}` } }),
      '/projects/update': entry => {
        current = { ...current, publish: { ...current.publish, transform: entry.body.transform, checks: { ...current.publish.checks, transform: true } } }
        return { body: { project: current } }
      },
      '/projects/publish': entry => {
        current = { ...current, stage: 'published', publish: { ...current.publish, links: { ...current.publish.links, [entry.body.platform]: entry.body.url } } }
        return { body: { project: current } }
      }
    }))
    try {
      await openTab(container, 'publish')
      await act(async () => { container.querySelector('.vw-pub-row').click() })
      const sheet = container.querySelector('.vw-pack')
      expect(sheet.getAttribute('aria-label')).toBe('发布包 · 农村赶集')
      const checks = [...sheet.querySelectorAll('.vw-pack-checks li')]
      expect(checks.map(node => node.getAttribute('data-check'))).toEqual(['title', 'description', 'tags', 'aspect', 'duration', 'source', 'transform', 'cover', 'license'])
      expect(checks.filter(node => node.getAttribute('data-ok') === 'false').map(node => node.getAttribute('data-check'))).toEqual(['transform', 'cover'])
      expect(sheet.querySelector('[data-check="cover"]').textContent).toContain('在「封面」里点一帧。')
      expect(sheet.querySelector('.vw-pack-score').textContent).toBe('7/9 通过')
      const covers = [...sheet.querySelectorAll('.vw-pack-cover')]
      expect(covers.map(node => node.getAttribute('data-at'))).toEqual(['14.25', '38', '61.75', '85.5'])
      expect(sheet.querySelector('[data-section="sources"] a').getAttribute('href')).toBe('https://www.bilibili.com/video/BV1xx411c7mD')
      expect(sheet.querySelector('[data-section="tags"] [data-platform="tiktok"]').textContent).toContain('#农村')

      await act(async () => { sheet.querySelector('[data-section="tags"] [data-platform="tiktok"] [data-action="copy"]').click() })
      expect(writeText).toHaveBeenCalledWith('#赶集 #农村 #vlog')
      expect(container.querySelector('.vw-toast').textContent).toBe('已复制')

      await act(async () => { covers[1].click() })
      expect(calls.some(entry => entry.url.endsWith('/projects/cover?id=p1&at=38'))).toBe(true)
      expect(sheet.querySelector('.vw-pack-cover[data-at="38"] img').getAttribute('src')).toBe('/api/video-workbench/media?kind=cover&id=p1&at=38')
      expect(sheet.querySelector('.vw-pack-cover[data-at="38"]').getAttribute('aria-pressed')).toBe('true')

      const linkSave = () => sheet.querySelector('[data-action="link-tiktok"]')
      expect(linkSave().disabled).toBe(true)
      expect(sheet.querySelector('[data-reason="transform"]').textContent).toBe('先保存改造方式，才能回填链接。')
      await act(async () => { sheet.querySelector('[data-action="transform"]').click() })
      expect(sheet.querySelector('[data-section="transform"] .vw-bad').textContent).toBe('必填：写清楚你改了什么，发布前要有。')
      expect(bodyOf(calls, '/projects/update')).toBeUndefined()
      await act(async () => { setValue(sheet.querySelector('[data-section="transform"] textarea'), '重剪节奏 + 中文字幕') })
      await act(async () => { sheet.querySelector('[data-action="transform"]').click() })
      expect(bodyOf(calls, '/projects/update')).toEqual({ id: 'p1', transform: '重剪节奏 + 中文字幕' })
      expect(sheet.querySelector('[data-check="transform"]').getAttribute('data-ok')).toBe('true')
      expect(linkSave().disabled).toBe(false)

      const input = sheet.querySelector('[data-platform="tiktok"] input[type="url"]')
      await act(async () => { setValue(input, 'https://evil.example/video/1') })
      await act(async () => { linkSave().click() })
      expect(sheet.querySelector('.vw-pack-link[data-platform="tiktok"] [role="alert"]').textContent).toBe('链接要以 https:// 开头，并且是 TikTok 的域名。')
      expect(bodyOf(calls, '/projects/publish')).toBeUndefined()
      await act(async () => { setValue(input, 'https://www.tiktok.com/@farm/video/9') })
      await act(async () => { linkSave().click() })
      expect(bodyOf(calls, '/projects/publish')).toEqual({ id: 'p1', platform: 'tiktok', url: 'https://www.tiktok.com/@farm/video/9' })
      expect(container.querySelector('.vw-projbar').getAttribute('data-stage')).toBe('published')
      expect(sheet.querySelector('.vw-pack-link[data-platform="tiktok"] .vw-pack-open').getAttribute('href')).toBe('https://www.tiktok.com/@farm/video/9')
    } finally { delete navigator.clipboard }
  })

  it('explains why the package cannot be generated yet, then generates it', async () => {
    let current = { ...projectBase, stage: 'package', renderIds: ['r1'] }
    const { calls, container } = await setup(route({
      state: () => projectState(current, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/package': () => { current = packed; return { body: { project: packed } } }
    }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    const generate = container.querySelector('.vw-pack [data-action="generate"]')
    expect(generate.disabled).toBe(false)
    await act(async () => { generate.click() })
    expect(bodyOf(calls, '/projects/package')).toEqual({ id: 'p1' })
    expect(container.querySelector('.vw-pack-checks')).not.toBeNull()
    expect(container.querySelector('.vw-toast').textContent).toBe('发布包已生成')
  })

  it('disables package generation with a visible reason when the project has no finished re-cut', async () => {
    const { container } = await setup(route({ state: projectState({ ...projectBase, renderIds: [], stage: 'clip' }) }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    expect(container.querySelector('.vw-pack [data-action="generate"]').disabled).toBe(true)
    expect(container.querySelector('.vw-pack [data-reason="render"]').textContent).toBe('这个片子还没有完成的成片。先去剪辑台剪一条，再回来生成。')
  })

  it('exports the package to a Maitian project and shows the path and warnings', async () => {
    const dir = '/Users/me/Downloads/视频工作台/发布/农村赶集-1a2b3c4d'
    const warnings = ['没有封面，麦田会跳过封面']
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const { calls, container } = await setup(route({
      state: () => projectState(packed, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/export': () => ({
        body: { dir, files: ['成片.mp4', '发布素材.md', 'publish.json', '封面/cover-16x9.jpg'], warnings }
      })
    }))
    try {
      await openTab(container, 'publish')
      await act(async () => { container.querySelector('.vw-pub-row').click() })
      const sheet = container.querySelector('.vw-pack')
      const button = sheet.querySelector('[data-action="export"]')
      expect(button.textContent).toBe('导出发布工程')
      expect(sheet.querySelector('.vw-pack-export-hint').textContent).toBe('给麦田用：YouTube 可自动填，TikTok 只出文案，最后一下你自己点')
      await act(async () => { button.click() })
      expect(calls.filter(entry => entry.url.endsWith('/projects/export')).at(-1)).toMatchObject({ method: 'POST', body: { id: 'p1' } })
      expect(sheet.querySelector('.vw-pack-export-path').textContent).toBe(dir)
      expect([...sheet.querySelectorAll('.vw-pack-export-warnings li')].map(node => node.textContent)).toEqual(warnings)
      expect(sheet.querySelector('.vw-pack-export-error')).toBeNull()
      await act(async () => { sheet.querySelector('[data-action="copy-path"]').click() })
      expect(writeText).toHaveBeenCalledWith(dir)
      expect(sheet.querySelector('[data-action="copy-path"]').textContent).toBe('路径已复制')
      expect(container.querySelector('.vw-toast').textContent).toBe('路径已复制')
    } finally { delete navigator.clipboard }
  })

  it('explains why the package export failed', async () => {
    const { container } = await setup(route({
      state: () => projectState(packed, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/export': () => ({ status: 503, body: { error: { code: 'EXPORT_UNAVAILABLE' } } })
    }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    const sheet = container.querySelector('.vw-pack')
    await act(async () => { sheet.querySelector('[data-action="export"]').click() })
    expect(sheet.querySelector('.vw-pack-export-error').textContent).toBe('导出没成功，确认 ffmpeg 可用后再试')
    expect(sheet.querySelector('.vw-pack-export-path')).toBeNull()
  })

  it('disables the export button and says so while the project is being written', async () => {
    let release
    const { container } = await setup(route({
      state: () => projectState(packed, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/export': () => new Promise(resolve => { release = () => resolve({ body: { dir: '/tmp/export', files: [], warnings: [] } }) })
    }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    const button = container.querySelector('.vw-pack [data-action="export"]')
    await act(async () => { button.click() })
    expect(button.disabled).toBe(true)
    expect(button.textContent).toBe('导出中…')
    await act(async () => { release() })
    expect(button.disabled).toBe(false)
    expect(button.textContent).toBe('导出发布工程')
  })

  it('shows the service reason when the package export is rejected', async () => {
    const { container } = await setup(route({
      state: () => projectState(packed, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }),
      '/projects/export': () => ({ status: 409, body: { error: { code: 'PROJECT_NEEDS_PACKAGE' } } })
    }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    const sheet = container.querySelector('.vw-pack')
    await act(async () => { sheet.querySelector('[data-action="export"]').click() })
    expect(sheet.querySelector('.vw-pack-export-error').textContent).toBe('先生成发布包。')
  })

  it('walks a new visitor from the publish tab back to the two ways in', async () => {
    const { container } = await setup(route({ state: projectState({ ...projectBase, stage: 'topic', downloadIds: [], watchId: null }, { projects: [] }) }))
    await openTab(container, 'publish')
    const empty = container.querySelector('.vw-pub-empty')
    expect(empty.querySelector('h2').textContent).toBe('还没有可以发布的片子')
    expect([...empty.querySelectorAll('.vw-empty-actions button')].map(node => node.textContent)).toEqual(['从选题开始', '去看板挑选'])
    await act(async () => { empty.querySelector('.vw-empty-actions .vw-primary').click() })
    expect(navTab(container, 'topics').getAttribute('aria-current')).toBe('page')
  })

  it('lists the finished and the still-cutting projects on the publish tab', async () => {
    const cutting = { ...projectBase, id: 'p2', title: '赶集翻车', stage: 'clip' }
    const live = { ...packed, id: 'p3', title: '已经发出去的', stage: 'published', publish: { ...packed.publish, links: { tiktok: 'https://www.tiktok.com/@farm/video/9' } } }
    const { container } = await setup(route({ state: projectState(packed, { projects: [packed, cutting, live], activeProject: 'p1' }) }))
    await openTab(container, 'publish')
    const sections = [...container.querySelectorAll('.vw-pub-sec')]
    expect(sections.map(node => node.querySelector('h2').textContent)).toEqual(['待发布2', '已发布1'])
    const rows = [...sections[0].querySelectorAll('.vw-pub-row')]
    expect(rows.map(node => node.textContent)).toEqual(['农村赶集TikTok发布包', '赶集翻车TikTok还在剪，剪完再来'])
    expect(rows[0].getAttribute('data-stage')).toBeNull()
    expect(rows[0].closest('li').getAttribute('data-stage')).toBe('package')
    expect(sections[1].querySelector('.vw-pub-row').closest('li').getAttribute('data-stage')).toBe('published')
  })

  it('opens the package sheet from a publish row and closes it again', async () => {
    const { container } = await setup(route({ state: projectState(packed, { renders: [{ id: 'r1', downloadId: 'd1', status: 'done', aspect: '9:16', effects: [] }] }) }))
    await openTab(container, 'publish')
    await act(async () => { container.querySelector('.vw-pub-row').click() })
    expect(container.querySelector('.vw-pack').getAttribute('aria-label')).toBe('发布包 · 农村赶集')
    expect(container.querySelector('.vw-pack-scrim')).not.toBeNull()
    await press({ key: 'Escape' })
    expect(container.querySelector('.vw-pack')).toBeNull()
    expect(navTab(container, 'publish').getAttribute('aria-current')).toBe('page')
  })

  it('renders the project bar in English', async () => {
    installFetch(route({ state: projectState() }))
    const plugin = await loadClient()
    const host = hostContext('en')
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    await act(async () => {})
    const bar = container.querySelector('.vw-projbar')
    expect(bar.querySelector('[data-action="next"]').textContent).toBe('Next · Re-cut')
    expect([...bar.querySelectorAll('.vw-steps li')].map(node => node.getAttribute('data-stage'))).toEqual(['topic', 'reference', 'clip', 'package', 'published'])
    expect(bar.querySelector('.vw-projbar-now').textContent).toBe('Cutting')
    const copy = host.dictionaries.get('video-workbench').en
    expect(copy['pack.export']).toBe('Export publish project')
    expect(copy['pack.exportHint']).toBe('For Maitian: YouTube fills automatically, TikTok gets copy only — the last click is yours.')
    expect(copy['pack.exporting']).toBe('Exporting…')
    expect(copy['pack.exportDone']).toBe('Exported to')
    expect(copy['pack.exportCopy']).toBe('Copy path')
    expect(copy['pack.exportCopied']).toBe('Path copied')
    expect(copy['pack.exportFailed']).toBe('Export didn’t finish. Check that ffmpeg is available and try again.')
  })

  const sweepFx = { type: 'sweep', period: 4, intensity: 0.55, slope: 0.78, warmth: 0.85 }
  const cleanFx = { type: 'clean', threshold: 35, minSilence: 0.4, padding: 0.12 }
  const planFixture = (overrides = {}) => ({
    id: 'p1', downloadId: 'd1', name: '扫光版', effects: [sweepFx], trim: null, aspect: 'source', fit: 'pad',
    lastRenderId: null, createdAt: 1, updatedAt: 1, ...overrides
  })
  const planRender = libraryItem({
    id: 'r2', kind: 'render', downloadId: 'd1', planId: 'p2', effects: [{ type: 'clean' }],
    file: '/Users/me/Downloads/视频工作台/剪辑/低粉爆款-clean.mp4', exists: true, size: 9000000, duration: 54,
    finishedAt: 1765000200000, mediaUrl: '/api/video-workbench/media?kind=render&id=r2'
  })
  const studioPlans = (container, type) => container.querySelector(`.vw-fx[data-effect="${type}"] [role="switch"]`)

  it('lists the plans of the current original with their state and swaps the studio on pick', async () => {
    const clean = planFixture({
      id: 'p2', name: '去静音竖版', effects: [cleanFx], trim: { start: 6, end: 60 }, aspect: '9:16',
      lastRenderId: 'r2', createdAt: 2, updatedAt: 4
    })
    const sweep = planFixture({ id: 'p1', updatedAt: 3 })
    const { container } = await setup(route({
      '/plans': () => ({ body: { plans: [clean, sweep] } }),
      library: libraryPayload([planRender, doneRender, doneSource])
    }))
    await openTab(container, 'studio')
    await act(async () => {})

    const rows = () => [...container.querySelectorAll('.vw-plan-row')]
    expect(rows().map(row => row.getAttribute('data-plan'))).toEqual(['p2', 'p1'])
    expect(rows().map(row => row.getAttribute('data-status'))).toEqual(['rendered', 'draft'])
    expect(rows().map(row => row.querySelector('.vw-plan-state').textContent)).toEqual(['已渲染', '草稿'])
    expect(rows()[0].textContent).toContain('去静音 · 9:16')
    expect(rows()[0].getAttribute('aria-pressed')).toBe('true')
    expect(rows()[1].getAttribute('aria-pressed')).toBe('false')
    expect(studioPlans(container, 'clean').getAttribute('aria-checked')).toBe('true')
    expect(studioPlans(container, 'sweep').getAttribute('aria-checked')).toBe('false')
    expect(container.querySelector('.vw-frame .vw-seg button[aria-pressed="true"]').textContent).toBe('9:16 竖屏')
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('0:54 → 0:54')
    expect(container.querySelector('.vw-tl-window').textContent).toContain('0:06 – 1:00')

    await act(async () => { rows()[1].click() })
    expect(rows()[1].getAttribute('aria-pressed')).toBe('true')
    expect(rows()[0].getAttribute('aria-pressed')).toBe('false')
    expect(studioPlans(container, 'sweep').getAttribute('aria-checked')).toBe('true')
    expect(studioPlans(container, 'clean').getAttribute('aria-checked')).toBe('false')
    expect(container.querySelector('.vw-frame .vw-seg button[aria-pressed="true"]').textContent).toBe('原画')
    expect(container.querySelector('.vw-studio-title .vw-sub').textContent).toContain('1:35 → 1:35')
    expect(container.querySelector('.vw-tl-window')).toBeNull()
  })

  it('previews only the render that belongs to the selected plan', async () => {
    const clean = planFixture({ id: 'p2', name: '去静音竖版', effects: [cleanFx], lastRenderId: 'r2', updatedAt: 4 })
    const { calls, container } = await setup(route({
      '/plans': () => ({ body: { plans: [clean, planFixture({ id: 'p1' })] } }),
      library: libraryPayload([planRender, doneRender, doneSource])
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    const compare = id => [...container.querySelectorAll('.vw-compare button')].find(node => node.textContent === id)
    await act(async () => { compare('剪辑后').click() })
    await waitPreview(container)
    expect(calls.some(entry => entry.url === '/api/video-workbench/media?kind=render&id=r2')).toBe(true)
    expect(calls.some(entry => entry.url === renderMedia)).toBe(false)
    expect(container.querySelector('.vw-preview .vw-stamp').textContent).toBe('成片')
  })

  it('marks a changed plan item as unrendered until the change is rendered', async () => {
    let plans = [planFixture({ id: 'p2', name: '去静音竖版', effects: [cleanFx], trim: { start: 6, end: 60 }, aspect: '9:16', lastRenderId: 'r2', createdAt: 2, updatedAt: 4 })]
    const { calls, container } = await setup(route({
      '/plans': () => ({ body: { plans } }),
      '/plans/update': entry => {
        plans = plans.map(plan => plan.id === entry.body.id ? { ...plan, ...entry.body, updatedAt: 10 } : plan)
        return { body: { plan: plans[0] } }
      },
      '/plans/render': entry => {
        plans = plans.map(plan => plan.id === entry.body.id ? { ...plan, lastRenderId: 'r9' } : plan)
        return { body: { plan: plans[0], renders: [] } }
      },
      library: libraryPayload([planRender, doneRender, doneSource])
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    const button = () => container.querySelector('[data-action="render-plan"]')
    expect(button().textContent).toBe('已是最新')
    expect(button().disabled).toBe(true)
    expect(container.querySelector('.vw-plan-dirty')).toBeNull()

    await act(async () => { studioPlans(container, 'sweep').click() })
    expect(container.querySelector('.vw-plan-dirty').textContent).toBe('有未渲染的改动')
    expect(container.querySelector('.vw-plan-row[data-plan="p2"]').getAttribute('data-status')).toBe('dirty')
    expect(container.querySelector('.vw-fx[data-effect="sweep"]').getAttribute('data-changed')).toBe('true')
    expect(container.querySelector('.vw-fx[data-effect="sweep"] .vw-fx-name .vw-chg')).not.toBeNull()
    expect(container.querySelector('.vw-fx[data-effect="clean"]').getAttribute('data-changed')).toBeNull()
    expect(button().textContent).toBe('渲染改动')
    expect(button().disabled).toBe(false)

    await act(async () => { button().click() })
    await wait(0)
    const update = calls.find(entry => entry.url.endsWith('/plans/update'))
    expect(update.body).toEqual({ id: 'p2', effects: [cleanFx, sweepFx], trim: { start: 6, end: 60 }, aspect: '9:16', fit: 'pad' })
    expect(calls.find(entry => entry.url.endsWith('/plans/render')).body).toEqual({ id: 'p2' })
    expect(container.querySelector('.vw-plan-dirty')).toBeNull()
    expect(container.querySelector('.vw-plan-row[data-plan="p2"]').getAttribute('data-status')).toBe('rendered')
    expect(container.querySelector('.vw-fx[data-effect="sweep"]').getAttribute('data-changed')).toBeNull()
    expect(button().textContent).toBe('已是最新')
    expect(button().disabled).toBe(true)
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入剪辑队列')
  })

  it('creates a draft plan from the rail and renders it as it stands', async () => {
    let plans = []
    const { calls, container } = await setup(route({
      '/plans': entry => {
        if (entry.method !== 'POST') return { body: { plans } }
        plans = [planFixture({
          id: 'p3', name: entry.body.name, effects: entry.body.effects, trim: entry.body.trim,
          aspect: entry.body.aspect, fit: entry.body.fit, updatedAt: 5
        })]
        return { body: { plan: plans[0] } }
      },
      '/plans/render': entry => {
        plans = plans.map(plan => plan.id === entry.body.id ? { ...plan, lastRenderId: 'r7' } : plan)
        return { body: { plan: plans[0], renders: [] } }
      }
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    expect(container.querySelector('.vw-plan-empty').textContent).toBe('还没有方案，改一项就能渲染。')
    const button = () => container.querySelector('[data-action="render-plan"]')
    expect(button().textContent).toBe('渲染')
    expect(button().disabled).toBe(true)

    await act(async () => { container.querySelector('.vw-plan-new').click() })
    await wait(0)
    const created = calls.find(entry => entry.url.endsWith('/plans') && entry.method === 'POST')
    expect(created.body).toEqual({ downloadId: 'd1', name: '未命名方案 1', effects: [], trim: null, aspect: 'source', fit: 'pad' })
    expect(container.querySelector('.vw-plan-row[data-plan="p3"]').getAttribute('data-status')).toBe('draft')
    expect(container.querySelector('.vw-plan-row[data-plan="p3"]').getAttribute('aria-pressed')).toBe('true')
    expect(button().textContent).toBe('渲染')
    expect(button().disabled).toBe(false)

    await act(async () => { button().click() })
    await wait(0)
    expect(calls.find(entry => entry.url.endsWith('/plans/render')).body).toEqual({ id: 'p3' })
    expect(calls.some(entry => entry.url.endsWith('/plans/update'))).toBe(false)
    expect(button().textContent).toBe('已是最新')
    expect(button().disabled).toBe(true)
  })

  it('deletes the selected plan after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const keep = planFixture({ id: 'p1' })
    const { calls, container } = await setup(route({
      '/plans': () => ({ body: { plans: [planFixture({ id: 'p2', name: '去静音竖版', effects: [cleanFx], lastRenderId: 'r2' }), keep] } }),
      '/plans/delete': () => ({ body: { plans: [keep] } })
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    await act(async () => { container.querySelector('.vw-plan-acts [aria-label="删除方案"]').click() })
    await wait(0)
    expect(window.confirm).toHaveBeenCalledWith('删除这个方案？成片文件不会被删掉。')
    expect(calls.find(entry => entry.url.endsWith('/plans/delete')).body).toEqual({ id: 'p2' })
    expect([...container.querySelectorAll('.vw-plan-row')].map(row => row.getAttribute('data-plan'))).toEqual(['p1'])
    expect(container.querySelector('.vw-plan-row[data-plan="p1"]').getAttribute('aria-pressed')).toBe('true')
    expect(container.querySelector('.vw-toast').textContent).toBe('方案已删除')
  })

  it('renames a plan in place and duplicates it next to the original', async () => {
    let plans = [planFixture({ id: 'p1', name: '扫光版' })]
    const { calls, container } = await setup(route({
      '/plans': entry => entry.method === 'POST'
        ? { body: { plan: planFixture({ id: 'p3', name: entry.body.name, effects: entry.body.effects, updatedAt: 7 }) } }
        : { body: { plans } },
      '/plans/update': entry => {
        plans = plans.map(plan => plan.id === entry.body.id ? { ...plan, name: entry.body.name, updatedAt: 6 } : plan)
        return { body: { plan: plans[0] } }
      }
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    await act(async () => { container.querySelector('.vw-plan-acts [aria-label="重命名"]').click() })
    const input = container.querySelector('.vw-plan-rename input')
    await act(async () => { setValue(input, '扫光精剪') })
    await act(async () => { input.form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    await wait(0)
    expect(calls.filter(entry => entry.url.endsWith('/plans/update')).map(entry => entry.body)).toEqual([{ id: 'p1', name: '扫光精剪' }])
    expect(container.querySelector('.vw-plan-name').textContent).toBe('扫光精剪')

    await act(async () => { container.querySelector('.vw-plan-acts [aria-label="复制"]').click() })
    await wait(0)
    expect(calls.find(entry => entry.url.endsWith('/plans') && entry.method === 'POST').body)
      .toEqual({ downloadId: 'd1', name: '扫光精剪 (2)', effects: [sweepFx], trim: null, aspect: 'source', fit: 'pad' })
    expect(container.querySelector('.vw-plan-row[data-plan="p3"]').getAttribute('aria-pressed')).toBe('true')
  })

  it('turns a breakdown into a plan draft on the picked original', async () => {
    const breakdown = {
      status: 'done',
      result: {
        url: repPost.url, platform: 'youtube', title: repPost.title, hook: '镜头直接怼进人堆',
        timeline: [{ t: '00:24', label: '赶集开场', note: '俯拍人流再落下' }],
        highlights: [{ t: '00:30', why: '摊主砍价最常被回看' }],
        visual: '手持跟拍', why: '集市声音密度高', shoot: ['先去早市收声'], basis: ['public', 'meta'], model: 'test-model', generatedAt: 1
      }
    }
    let plans = []
    let draftBody = null
    const { container } = await setup(topicRoutes({
      '/topic-center': () => ({ body: repPayload() }),
      '/topic-center/breakdown': () => ({ body: { breakdown } }),
      '/plans': () => ({ body: { plans } }),
      '/plans/from-breakdown': entry => {
        draftBody = entry.body
        plans = [planFixture({ id: 'p9', name: '拆解草稿', effects: [{ type: 'sweep' }], updatedAt: 8 })]
        return { body: { plan: plans[0] } }
      }
    }))
    await openTab(container, 'topics')
    await openLegacy(container)
    await act(async () => { container.querySelector('.vw-tc-break-btn').click() })
    await act(async () => {})
    await act(async () => { container.querySelector('.vw-tc-break-foot [data-action="plan"]').click() })
    const picker = container.querySelector('.vw-plan-picker')
    expect(picker).not.toBeNull()
    expect(picker.querySelector('.vw-plan-source[data-source="d1"]')).not.toBeNull()
    await act(async () => { picker.querySelector('.vw-plan-source[data-source="d1"]').click() })
    await wait(0)
    expect(draftBody.downloadId).toBe('d1')
    expect(draftBody.breakdown.url).toBe(repPost.url)
    expect(draftBody.breakdown.hook).toBe('镜头直接怼进人堆')
    expect(container.querySelector('.vw-plan-picker')).toBeNull()
    expect(navTab(container, 'studio').getAttribute('aria-current')).toBe('page')
    const row = container.querySelector('.vw-plan-row[data-plan="p9"]')
    expect(row.getAttribute('aria-pressed')).toBe('true')
    expect(row.getAttribute('data-status')).toBe('draft')
    expect(container.querySelector('.vw-plan-dirty')).toBeNull()
    expect(container.querySelector('[data-action="render-plan"]').disabled).toBe(false)
  })

  it('keeps the plan rail and its meta lines inside a narrow studio', async () => {
    await act(async () => { setViewport(700) })
    const { container } = await setup(route({
      '/plans': () => ({ body: { plans: [planFixture({ id: 'p2', name: '去静音竖版', effects: [cleanFx], trim: { start: 6, end: 60 }, aspect: '9:16', lastRenderId: 'r2' })] } })
    }))
    await openTab(container, 'studio')
    await act(async () => {})
    expect(container.querySelector('.vw-root').getAttribute('data-narrow')).toBe('true')
    expect(container.querySelector('.vw-studio-fx .vw-plans')).not.toBeNull()
    expect(container.querySelector('.vw-plan-row .vw-plan-name')).not.toBeNull()
    const css = document.getElementById('dsh-video-workbench-style').textContent
    expect(css).toContain('.vw-plan-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto')
    expect(css).toContain('.vw-plan-name{grid-column:2;min-width:0')
    expect(css).toMatch(/\.vw-studio-fx\{[^}]*overflow-x:hidden/)
  })

  it('renders the plan rail in English', async () => {
    installFetch(route({
      '/plans': () => ({ body: { plans: [planFixture({ id: 'p2', name: 'Clean cut', effects: [cleanFx], aspect: '9:16', lastRenderId: 'r2' }), planFixture({ id: 'p1', name: 'Sweep' })] } })
    }))
    const plugin = await loadClient()
    const host = hostContext('en')
    await act(async () => { plugin.apply(host.ctx) })
    const container = await mount(host)
    await act(async () => {})
    await openTab(container, 'studio')
    await act(async () => {})
    expect(container.querySelector('.vw-plans').getAttribute('aria-label')).toBe('Plans')
    expect([...container.querySelectorAll('.vw-plan-state')].map(node => node.textContent)).toEqual(['Rendered', 'Draft'])
    expect(container.querySelector('.vw-plan-new').textContent).toBe('New plan')
    expect(container.querySelector('[data-action="render-plan"]').textContent).toBe('Up to date')
    await act(async () => { studioPlans(container, 'sweep').click() })
    expect(container.querySelector('.vw-plan-dirty').textContent).toBe('Unrendered changes')
    expect(container.querySelector('[data-action="render-plan"]').textContent).toBe('Render changes')
  })
})

describe('video workbench inspirations', () => {
  const cat = {
    id: 'i-cat', url: 'https://x.com/i/status/111', platform: 'x', title: '橘猫偷吃被抓包', author: '猫猫日常',
    duration: 12.5, width: 720, height: 1280, status: 'done', progress: 100, stage: null, error: null, message: null,
    hasFile: true, hasCover: true, metrics: { play: 1200000, like: 88000, comment: 420, share: 130 },
    analysis: {
      pet: '猫', genre: '反差搞笑', tags: ['橘猫', '偷吃', '抓包'],
      summary: '橘猫偷吃被主人抓个正着，立刻装无辜。', hook: '先给猫一个偷吃特写',
      funnyPoints: [
        { t: '00:03', moment: '猫正啃鸡腿', why: '偷吃行为被当场发现', craft: '先给特写再切主人视角' },
        { t: '00:08', moment: '猫瞬间定住装无辜', why: '反应与吃货本能反差', craft: '用定格放大表情' }
      ],
      idea: '让猫以为主人没看见，其实全程被拍下', basis: ['meta', 'asr', 'frames'], model: 'm', generatedAt: 1765000000000
    },
    createdAt: 1765000000000, updatedAt: 1765000000000
  }
  const dog = {
    ...cat, id: 'i-dog', url: 'https://x.com/i/status/222', title: '柯基起跳翻车', author: '柯基日记', metrics: null,
    analysis: {
      pet: '狗', genre: '意外翻车', tags: ['柯基', '翻车'], summary: '柯基想跳上沙发，结果脚滑摔进靠垫。', hook: '',
      funnyPoints: [{ t: '00:05', moment: '柯基落地失败', why: '预期落空', craft: '慢动作回放落地瞬间' }],
      idea: '', basis: ['meta', 'frames'], model: 'm', generatedAt: 1765000000000
    },
    createdAt: 1764999900000, updatedAt: 1764999900000
  }
  const inner = {
    ...cat, id: 'i-inner', url: 'https://x.com/i/status/333', title: '猫被配音说话', author: '配音喵',
    analysis: { ...cat.analysis, genre: '拟人剧情', tags: ['配音'], summary: '给猫配了一段内心独白。', funnyPoints: [], idea: '' }
  }
  const withCount = (items, count = items.length) => ({
    ...statePayload,
    inspirationCount: count
  })
  const inspoRoutes = (items, extra = {}) => route({
    state: withCount(items),
    '/inspirations': entry => entry.method === 'POST'
      ? { body: { items: extra.postItems || items, added: extra.added ?? 1, skipped: extra.skipped ?? 0 } }
      : { body: { items } },
    '/inspirations/action': entry => ({ body: { items: typeof extra.action === 'function' ? extra.action(entry.body) : items } }),
    ...extra.handlers
  })

  const openInspirations = async container => {
    await openTab(container, 'inspirations')
    await act(async () => {})
  }

  it('shows the inspiration tab, cards and summary in the header', async () => {
    const { container } = await setup(inspoRoutes([cat, dog]))
    expect(navTab(container, 'inspirations').textContent).toContain('灵感')
    await openInspirations(container)
    expect(container.querySelector('.vw-insp-head h1').textContent).toBe('灵感')
    expect(container.querySelector('.vw-insp-head .vw-sub').textContent).toBe('2 条视频 · 3 个爆笑点')
    const cards = [...container.querySelectorAll('.vw-insp-card')]
    expect(cards.map(card => card.getAttribute('data-id'))).toEqual(['i-cat', 'i-dog'])
    const first = cards[0]
    expect(first.textContent).toContain('橘猫偷吃被抓包')
    expect(first.textContent).toContain('猫猫日常')
    expect(first.textContent).toContain('反差搞笑')
    expect(first.textContent).toContain('橘猫偷吃被主人抓个正着')
    expect(first.textContent).toContain('2 个爆笑点')
    expect(first.textContent).toContain('00:03 猫正啃鸡腿')
    expect(first.querySelector('.vw-insp-cover img').getAttribute('src')).toBe('/api/video-workbench/media?kind=inspiration-cover&id=i-cat')
    expect(first.querySelector('.vw-insp-dur').textContent).toBe('0:13')
  })

  it('filters by pet, genre, tag and search text', async () => {
    const { container } = await setup(inspoRoutes([cat, dog, inner]))
    await openInspirations(container)
    const ids = () => [...container.querySelectorAll('.vw-insp-card')].map(card => card.getAttribute('data-id'))
    const petButton = label => [...container.querySelectorAll('.vw-insp-tools .vw-seg button')].find(button => button.textContent === label)
    await act(async () => { petButton('狗').click() })
    expect(ids()).toEqual(['i-dog'])
    await act(async () => { petButton('全部').click() })
    expect(ids()).toEqual(['i-cat', 'i-dog', 'i-inner'])
    const select = container.querySelector('.vw-insp-tools select')
    const chooseGenre = async value => act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set.call(select, value)
      select.dispatchEvent(new window.Event('change', { bubbles: true }))
    })
    await chooseGenre('拟人剧情')
    expect(ids()).toEqual(['i-inner'])
    await chooseGenre('all')
    const tagButton = label => [...container.querySelectorAll('.vw-chips .vw-chip')].find(button => button.firstChild.textContent === label)
    await act(async () => { tagButton('翻车').click() })
    expect(ids()).toEqual(['i-dog'])
    expect(tagButton('翻车').getAttribute('data-state')).toBe('include')
    await act(async () => { tagButton('翻车').click() })
    const search = container.querySelector('.vw-insp-tools .vw-search')
    await act(async () => { setValue(search, '装无辜') })
    expect(ids()).toEqual(['i-cat'])
    await act(async () => { setValue(search, '没有这个内容') })
    expect(container.querySelector('.vw-insp-grid')).toBeNull()
    expect(container.querySelector('.vw-empty-text').textContent).toContain('没有符合筛选的视频')
    await act(async () => { container.querySelector('.vw-empty-text button').click() })
    expect(ids()).toEqual(['i-cat', 'i-dog', 'i-inner'])
  })

  it('adds a pasted link and clears the input', async () => {
    const { container, calls } = await setup(inspoRoutes([], { postItems: [cat], added: 1 }))
    await openInspirations(container)
    expect(container.querySelector('.vw-empty h2').textContent).toBe('还没有灵感')
    const input = container.querySelector('.vw-insp-add input')
    expect(input.getAttribute('placeholder')).toContain('粘贴视频链接')
    await act(async () => { setValue(input, 'https://x.com/cat/status/111') })
    expect(container.querySelector('.vw-insp-add button').disabled).toBe(false)
    await act(async () => { container.querySelector('.vw-insp-add').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    await act(async () => {})
    const post = calls.find(call => call.url.endsWith('/inspirations') && call.method === 'POST')
    expect(post.body).toEqual({ text: 'https://x.com/cat/status/111' })
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入 1 条')
    expect(container.querySelector('.vw-insp-card[data-id="i-cat"]')).not.toBeNull()
    expect(container.querySelector('.vw-insp-add input').value).toBe('')
  })

  it('imports X bookmarks from pasted text or an exported file and caps one batch at 50', async () => {
    const { container, calls } = await setup(inspoRoutes([], { postItems: [cat, dog], added: 2 }))
    await openInspirations(container)
    await act(async () => { container.querySelector('.vw-insp-head-actions [data-action="batch-import"]').click() })
    const dialog = container.querySelector('.vw-dialog[aria-label="批量导入视频链接"]')
    expect(dialog).not.toBeNull()
    const textarea = dialog.querySelector('textarea')
    await act(async () => { setValue(textarea, 'https://x.com/cat/status/111\nhttps://twitter.com/cat/status/111\nhttps://x.com/dog/status/222') })
    expect(dialog.textContent).toContain('识别到 2 条链接')
    const fileInput = dialog.querySelector('input[type=file]')
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [{ name: 'bookmarks.json', text: async () => JSON.stringify([{ url: 'https://x.com/cat/status/111' }, { url: 'https://x.com/dog/status/222' }, { url: 'https://x.com/fox/status/333' }]) }]
    })
    await act(async () => { fileInput.dispatchEvent(new window.Event('change', { bubbles: true })) })
    await act(async () => {})
    expect(textarea.value.split('\n')).toHaveLength(3)
    expect(dialog.textContent).toContain('bookmarks.json · 识别到 3 条链接')
    const many = Array.from({ length: 51 }, (_, index) => `https://x.com/i/status/${1000 + index}`).join('\n')
    await act(async () => { setValue(textarea, many) })
    expect(dialog.querySelector('button[type=submit]').disabled).toBe(true)
    expect(dialog.textContent).toContain('一次最多导入 50 条')
    await act(async () => { setValue(textarea, 'https://x.com/cat/status/111\nhttps://x.com/dog/status/222') })
    await act(async () => { dialog.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })) })
    await act(async () => {})
    const post = calls.find(call => call.url.endsWith('/inspirations') && call.method === 'POST')
    expect(post.body.text).toContain('https://x.com/dog/status/222')
    expect(container.querySelector('.vw-dialog[aria-label="批量导入视频链接"]')).toBeNull()
    expect(container.querySelectorAll('.vw-insp-card')).toHaveLength(2)
  })

  it('opens a detail dialog with playback, funny beats and timestamp seeking', async () => {
    const { container } = await setup(inspoRoutes([cat]))
    await openInspirations(container)
    await act(async () => { container.querySelector('.vw-insp-open').click() })
    const dialog = container.querySelector('.vw-dialog.vw-insp-dialog')
    expect(dialog).not.toBeNull()
    const video = dialog.querySelector('video')
    expect(video.getAttribute('src')).toBe('/api/video-workbench/media?kind=inspiration&id=i-cat')
    expect(video.getAttribute('poster')).toBe('/api/video-workbench/media?kind=inspiration-cover&id=i-cat')
    expect(dialog.textContent).toContain('橘猫偷吃被主人抓个正着')
    expect(dialog.textContent).toContain('先给特写再切主人视角')
    expect(dialog.textContent).toContain('依据：标题 + 语音 + 画面')
    const times = [...dialog.querySelectorAll('button.vw-insp-time')]
    expect(times.map(node => node.textContent)).toEqual(['00:03', '00:08'])
    await act(async () => { times[1].click() })
    expect(video.currentTime).toBe(8)
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    try {
      const copyButton = [...dialog.querySelectorAll('.vw-insp-detail-actions button')].find(button => button.textContent.includes('复制灵感'))
      await act(async () => { copyButton.click() })
      expect(writeText).toHaveBeenCalledTimes(1)
      const copied = writeText.mock.calls[0][0]
      expect(copied).toContain('橘猫偷吃被抓包')
      expect(copied).toContain('[00:03] 猫正啃鸡腿')
      expect(copied).toContain('https://x.com/i/status/111')
      expect(container.querySelector('.vw-toast').textContent).toBe('灵感已复制')
    } finally { delete navigator.clipboard }
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await act(async () => { dialog.querySelector('.vw-danger').click() })
    await act(async () => {})
    expect(confirm).toHaveBeenCalledWith('删除这条灵感？下载的视频和封面也会一起删掉。')
  })

  it('shows failure and progress states and retries or cancels through the action route', async () => {
    const failed = { ...cat, id: 'i-fail', title: '加载失败的猫', status: 'failed', error: 'DOWNLOAD_FAILED', analysis: null, hasFile: false, hasCover: false }
    const running = { ...cat, id: 'i-run', title: '下载中的猫', status: 'downloading', progress: 42, analysis: null, hasFile: false, hasCover: false }
    const { container, calls } = await setup(inspoRoutes([failed, running], {
      action: body => body.action === 'retry'
        ? [{ ...failed, status: 'queued', error: null }, running]
        : [failed, { ...running, status: 'cancelled' }]
    }))
    await openInspirations(container)
    expect(container.querySelector('.vw-insp-head .vw-sub').textContent).toBe('2 条视频 · 0 个爆笑点')
    const failedCard = container.querySelector('.vw-insp-card[data-id="i-fail"]')
    expect(failedCard.textContent).toContain('失败')
    expect(failedCard.querySelector('.vw-insp-err').textContent).toBe('下载失败，可以重试。')
    const runningCard = container.querySelector('.vw-insp-card[data-id="i-run"]')
    expect(runningCard.querySelector('.vw-insp-state').textContent).toBe('下载中 42%')
    expect(container.querySelector('.vw-insp-live').textContent).toBe('进行中 1')
    await act(async () => { failedCard.querySelector('.vw-insp-foot button').click() })
    await act(async () => {})
    const retryCall = calls.find(call => call.url.endsWith('/inspirations/action') && call.body.action === 'retry')
    expect(retryCall.body).toEqual({ id: 'i-fail', action: 'retry' })
    expect(container.querySelector('.vw-insp-card[data-id="i-fail"] .vw-insp-state').textContent).toBe('排队中')
    const cancelButton = container.querySelector('.vw-insp-card[data-id="i-run"] .vw-insp-foot button')
    await act(async () => { cancelButton.click() })
    await act(async () => {})
    expect(calls.some(call => call.url.endsWith('/inspirations/action') && call.body.action === 'cancel')).toBe(true)
  })
})

describe('video workbench X sync', () => {
  const xCat = {
    id: '123', url: 'https://x.com/i/status/123', source: 'likes', text: '橘猫偷吃被抓包 #橘猫',
    author: '猫猫日常', authorHandle: 'catdaily', authorDescription: '每天更新猫咪视频',
    publishedAt: 1765000000000, duration: 12.5, width: 1080, height: 1920,
    thumbnail: 'https://pbs.twimg.com/amplify_video_thumb/123/img/preview.jpg',
    mediaCount: 1, metrics: { play: 120000, like: 8800, repost: 130, reply: 42 }, tags: ['橘猫'],
    theme: '萌宠', themeMatched: true, themeTerms: ['橘猫', '猫'], addedAt: 1765000000000
  }
  const xOther = {
    ...xCat, id: '456', url: 'https://x.com/i/status/456', text: 'city walk and coffee', author: 'Travel',
    authorHandle: 'travel', authorDescription: 'travel notes', thumbnail: 'https://pbs.twimg.com/amplify_video_thumb/456/img/preview.jpg',
    metrics: { play: 5000, like: 120, repost: 4, reply: 2 }, tags: [], themeMatched: false, themeTerms: []
  }
  const xLast = {
    likes: { at: 1765000000000, fetched: 12, videos: 2, added: 2, skipped: 0, error: null, message: null, cancelled: false },
    bookmarks: null
  }
  const xView = (overrides = {}) => {
    const candidates = (overrides.candidates || [xCat, xOther]).map(item => ({
      ...item,
      status: item.status || (item.inLibrary ? 'imported' : item.ignoredAt ? 'ignored' : 'pending')
    }))
    const value = {
      handle: 'catdaily', theme: '萌宠', last: xLast, browser: 'chrome', available: true, running: null,
      limits: { candidates: 300, import: 50, min: 10, max: 500 }, ...overrides, candidates
    }
    const tally = list => ({
      total: list.length,
      matched: list.filter(item => item.themeMatched).length,
      pending: list.filter(item => item.status === 'pending').length,
      pendingMatched: list.filter(item => item.status === 'pending' && item.themeMatched).length,
      imported: list.filter(item => item.status === 'imported').length,
      ignored: list.filter(item => item.status === 'ignored').length
    })
    value.counts = overrides.counts || {
      ...tally(candidates),
      bySource: {
        likes: tally(candidates.filter(item => item.source === 'likes')),
        bookmarks: tally(candidates.filter(item => item.source === 'bookmarks'))
      }
    }
    return value
  }
  const xRoutes = (items, extra = {}) => route({
    state: { ...statePayload, inspirationCount: items.length },
    '/inspirations': entry => entry.method === 'POST'
      ? { body: { items: extra.postItems || items, added: extra.added ?? 0, skipped: extra.skipped ?? 0 } }
      : { body: { items: extra.postItems || items } },
    ...extra.handlers
  })
  const openXSync = async container => {
    await openTab(container, 'inspirations')
    await act(async () => { container.querySelector('.vw-insp-head-actions [data-action="x-sync"]').click() })
    await act(async () => {})
    return container.querySelector('.vw-dialog[aria-label="同步 X 点赞与收藏"]')
  }

  it('opens X sync, starts a likes sync and shows results after polling', async () => {
    let synced = false
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: synced ? xView() : xView({ candidates: [], last: { likes: null, bookmarks: null } }) }),
        '/x/sync/start': entry => {
          synced = true
          return { body: xView({ candidates: [], running: { source: 'likes', startedAt: 1765000000000 }, last: { likes: null, bookmarks: null } }) }
        }
      }
    }))
    const dialog = await openXSync(container)
    expect(dialog).not.toBeNull()
    expect(dialog.textContent).toContain('用本机浏览器里的 X 登录态')
    expect(dialog.querySelector('input[aria-label="X 用户名"]').value).toBe('catdaily')
    expect(dialog.querySelector('input[aria-label="主题"]').value).toBe('萌宠')
    expect(dialog.querySelector('.vw-xsync-row-bottom').textContent).toContain('Chrome')
    const start = dialog.querySelector('.vw-xsync-row-bottom button[type=submit]')
    await act(async () => { start.click() })
    const post = calls.find(call => call.url.endsWith('/x/sync/start'))
    expect(post.body).toEqual({ source: 'likes', handle: 'catdaily', theme: '萌宠', limit: 100 })
    expect(dialog.querySelector('.vw-xsync-row-bottom').textContent).toContain('同步中…')
    expect(calls.some(call => call.url.endsWith('/deps/install'))).toBe(false)
    expect([...dialog.querySelectorAll('button')].some(button => button.textContent === '取消同步')).toBe(true)
    await wait(1600)
    expect(dialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
    expect(dialog.textContent).toContain('共 2 条 · 待挑选 2 条')
    expect(dialog.querySelector('.vw-xsync-theme').textContent).toContain('匹配主题 1')
  })

  it('shows elapsed seconds and busy state while an X sync is running', async () => {
    const startedAt = Date.now() - 4000
    const runningView = xView({ candidates: [], running: { source: 'likes', startedAt }, last: { likes: null, bookmarks: null } })
    const { container } = await setup(xRoutes([], {
      handlers: { '/x/sync': () => ({ body: runningView }), '/x/sync/start': () => ({ body: runningView }) }
    }))
    const dialog = await openXSync(container)
    const submit = dialog.querySelector('.vw-xsync-row-bottom button[type=submit]')
    expect(submit.getAttribute('aria-busy')).toBe('true')
    expect(submit.disabled).toBe(true)
    expect(submit.textContent).toMatch(/^同步中… \d+s$/)
    expect(Number(submit.textContent.match(/(\d+)s$/)?.[1] || 0)).toBeGreaterThanOrEqual(4)
  })

  it('filters theme matches, clears selection without deleting, and ignores or restores candidates', async () => {
    let current = xView()
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: current }),
        '/x/dismiss': entry => {
          current = xView({ candidates: current.candidates.map(item => entry.body.ids.includes(item.id) ? { ...item, status: 'ignored', ignoredAt: 1 } : item) })
          return { body: current }
        },
        '/x/restore': entry => {
          current = xView({ candidates: current.candidates.map(item => entry.body.ids.includes(item.id) ? { ...item, status: 'pending', ignoredAt: null } : item) })
          return { body: current }
        }
      }
    }))
    const dialog = await openXSync(container)
    const ids = () => [...dialog.querySelectorAll('.vw-xcand')].map(card => card.getAttribute('data-id'))
    expect(ids()).toEqual(['123'])
    const thumb = dialog.querySelector('.vw-xcand img')
    expect(thumb.getAttribute('loading')).toBe('lazy')
    expect(thumb.getAttribute('decoding')).toBe('async')
    const themeButtons = [...dialog.querySelectorAll('.vw-xsync-theme button')]
    await act(async () => { themeButtons.find(button => button.textContent.includes('全部')).click() })
    expect(ids()).toEqual(['123', '456'])
    await act(async () => { dialog.querySelector('.vw-xcand[data-id="123"] .vw-xcand-open').click() })
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 1/50')
    const clear = dialog.querySelector('.vw-xsync-foot [data-action="clear-selection"]')
    await act(async () => { clear.click() })
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 0/50')
    expect(calls.some(call => call.url.endsWith('/x/dismiss'))).toBe(false)
    expect(ids()).toEqual(['123', '456'])

    await act(async () => { dialog.querySelector('.vw-xcand[data-id="123"] .vw-xcand-open').click() })
    const ignore = dialog.querySelector('.vw-xsync-foot [data-action="ignore-selected"]')
    await act(async () => { ignore.click() })
    await act(async () => {})
    expect(calls.find(call => call.url.endsWith('/x/dismiss')).body).toEqual({ ids: ['123'] })
    expect(ids()).toEqual(['456'])
    expect(container.querySelector('.vw-toast').textContent).toBe('已忽略 1 条，可在「已忽略」里恢复。')
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 0/50')

    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-status button')].find(button => button.textContent.includes('已忽略')).click() })
    expect(ids()).toEqual(['123'])
    const ignoredCard = dialog.querySelector('.vw-xcand[data-id="123"]')
    expect(ignoredCard.getAttribute('data-status')).toBe('ignored')
    expect(ignoredCard.querySelector('.vw-xcand-state').textContent).toBe('已忽略')
    expect(ignoredCard.querySelector('.vw-xcand-pick')).toBeNull()
    await act(async () => { ignoredCard.querySelector('.vw-xcand-restore').click() })
    await act(async () => {})
    expect(calls.find(call => call.url.endsWith('/x/restore')).body).toEqual({ ids: ['123'] })
    expect(container.querySelector('.vw-toast').textContent).toBe('已恢复 1 条到待挑选。')
    expect(dialog.querySelector('.vw-xsync-empty').textContent).toContain('没有已忽略的视频。')
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('待挑选 2')
  })

  it('keeps the dialog open after importing and shows imported candidates under the Added tab', async () => {
    let current = xView()
    const imported = { ...xCat, id: 'i-cat', platform: 'x', title: '橘猫偷吃被抓包', status: 'queued', progress: 0, hasFile: false, hasCover: false, analysis: null }
    const { container, calls } = await setup(xRoutes([], {
      postItems: [imported],
      added: 1,
      handlers: {
        '/x/sync': () => ({ body: current }),
        '/x/import': entry => {
          current = xView({ candidates: current.candidates.map(item => entry.body.ids.includes(item.id) ? { ...item, status: 'imported', inLibrary: true } : item) })
          return { body: { added: 1, skipped: 0, items: [imported], x: current } }
        }
      }
    }))
    const dialog = await openXSync(container)
    const ids = () => [...dialog.querySelectorAll('.vw-xcand')].map(card => card.getAttribute('data-id'))
    expect(ids()).toEqual(['123'])
    await act(async () => { dialog.querySelector('.vw-xcand[data-id="123"] .vw-xcand-open').click() })
    const analyze = dialog.querySelector('.vw-xsync-foot [data-action="analyze-selected"]')
    expect(analyze.textContent).toContain('拆解所选 1')
    await act(async () => { analyze.click() })
    await act(async () => {})
    expect(calls.find(call => call.url.endsWith('/x/import')).body).toEqual({ ids: ['123'] })
    expect(container.querySelector('.vw-dialog[aria-label="同步 X 点赞与收藏"]')).not.toBeNull()
    expect(container.querySelector('.vw-toast').textContent).toBe('已加入 1 条，开始下载拆解')
    expect(container.querySelector('.vw-insp-card[data-id="i-cat"]')).not.toBeNull()
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 0/50')
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('已加入 1')

    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-status button')].find(button => button.textContent.includes('已加入')).click() })
    expect(ids()).toEqual(['123'])
    const addedCard = dialog.querySelector('.vw-xcand[data-id="123"]')
    expect(addedCard.getAttribute('data-status')).toBe('imported')
    expect(addedCard.querySelector('.vw-xcand-state').textContent).toBe('已加入')
    expect(addedCard.querySelector('.vw-xcand-pick')).toBeNull()

    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-status button')].find(button => button.textContent.includes('待挑选')).click() })
    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-theme button')].find(button => button.textContent.includes('全部')).click() })
    expect(ids()).toEqual(['456'])
  })

  it('keeps imported and ignored candidates visible and restores all ignored candidates', async () => {
    let current = xView({
      candidates: [
        { ...xCat, status: 'imported', inLibrary: true },
        xOther,
        { ...xCat, id: '789', url: 'https://x.com/i/status/789', text: '忽略的猫', status: 'ignored', ignoredAt: 5 }
      ]
    })
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: current }),
        '/x/restore': entry => {
          current = xView({ candidates: current.candidates.map(item => entry.body.ids.includes(item.id) ? { ...item, status: 'pending', ignoredAt: null } : item) })
          return { body: current }
        }
      }
    }))
    const dialog = await openXSync(container)
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('待挑选 1')
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('已加入 1')
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('已忽略 1')
    const ids = () => [...dialog.querySelectorAll('.vw-xcand')].map(card => card.getAttribute('data-id'))
    expect(ids()).toEqual(['456'])
    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-status button')].find(button => button.textContent.includes('已加入')).click() })
    expect(ids()).toEqual(['123'])
    expect(dialog.querySelector('.vw-xcand[data-id="123"] .vw-xcand-open').tagName).toBe('DIV')
    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-status button')].find(button => button.textContent.includes('已忽略')).click() })
    expect(ids()).toEqual(['789'])
    expect(dialog.querySelector('.vw-xcand[data-id="789"] .vw-xcand-open').tagName).toBe('DIV')
    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-tools button')].find(button => button.textContent === '恢复全部').click() })
    await act(async () => {})
    expect(calls.find(call => call.url.endsWith('/x/restore')).body).toEqual({ ids: ['789'] })
    expect(dialog.querySelector('.vw-xsync-empty').textContent).toContain('没有已忽略的视频。')
  })

  it('explains a legacy empty candidate list and offers a resync instead of claiming no new videos', async () => {
    const legacyLast = { likes: { at: 1765000000000, fetched: 100, videos: 68, added: 0, skipped: 68, error: null, message: null, cancelled: false }, bookmarks: null }
    let started = false
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: xView({ candidates: [], last: legacyLast, running: started ? { source: 'likes', startedAt: Date.now() - 2000 } : null }) }),
        '/x/sync/start': () => { started = true; return { body: xView({ candidates: [], last: legacyLast, running: { source: 'likes', startedAt: Date.now() - 2000 } }) } }
      }
    }))
    const dialog = await openXSync(container)
    await act(async () => {})
    const empty = dialog.querySelector('.vw-xsync-empty')
    expect(empty.textContent).toContain('上次同步读取到 68 条视频，但当前列表为空')
    expect(empty.textContent).toContain('重新同步即可再次显示这些视频')
    expect(dialog.textContent).not.toContain('这次没有发现新的视频')
    const resync = [...empty.querySelectorAll('button')].find(button => button.textContent === '再次同步')
    expect(resync).not.toBeUndefined()
    await act(async () => { resync.click() })
    await act(async () => {})
    expect(calls.find(call => call.url.endsWith('/x/sync/start')).body).toEqual({ source: 'likes', handle: 'catdaily', theme: '萌宠', limit: 100 })
    expect(dialog.querySelector('.vw-xsync-empty').textContent).toContain('正在同步「点赞」')
  })

  it('keeps existing candidates visible while a new sync is running', async () => {
    const runningView = xView({ running: { source: 'likes', startedAt: Date.now() - 2000 } })
    const { container } = await setup(xRoutes([], { handlers: { '/x/sync': () => ({ body: runningView }) } }))
    const dialog = await openXSync(container)
    expect(dialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
    expect(dialog.querySelector('.vw-xsync-empty')).toBeNull()
    expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').textContent).toMatch(/^同步中… \d+s$/)
  })

  it('shows all-processed, zero-match and search-empty states with recovery actions', async () => {
    const processed = xView({
      candidates: [
        { ...xCat, status: 'imported', inLibrary: true },
        { ...xOther, status: 'ignored', ignoredAt: 5 }
      ]
    })
    const first = await setup(xRoutes([], { handlers: { '/x/sync': () => ({ body: processed }) } }))
    const firstDialog = await openXSync(first.container)
    expect(firstDialog.querySelector('.vw-xsync-empty').textContent).toContain('这一组的视频都已处理。')
    expect(firstDialog.querySelector('.vw-xsync-empty').textContent).toContain('已加入 1 条 · 已忽略 1 条')
    const showAdded = [...firstDialog.querySelectorAll('.vw-xsync-empty button')].find(button => button.textContent === '查看已加入')
    await act(async () => { showAdded.click() })
    expect(firstDialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
    expect(firstDialog.querySelector('.vw-xcand').getAttribute('data-status')).toBe('imported')
    await act(async () => { [...firstDialog.querySelectorAll('button')].find(button => button.textContent === '关闭').click() })

    const second = await setup(xRoutes([], { handlers: { '/x/sync': () => ({ body: xView({ candidates: [xOther] }) }) } }))
    const secondDialog = await openXSync(second.container)
    expect(secondDialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
    expect(secondDialog.querySelector('.vw-xsync-theme').textContent).toContain('匹配主题 0')
    const matchTab = [...secondDialog.querySelectorAll('.vw-xsync-theme button')].find(button => button.textContent.includes('匹配主题'))
    await act(async () => { matchTab.click() })
    expect(secondDialog.querySelector('.vw-xsync-empty').textContent).toContain('「萌宠」没有匹配到待挑选视频。')
    expect(secondDialog.querySelector('.vw-xsync-empty').textContent).toContain('当前待挑选共 1 条。')
    const showAll = [...secondDialog.querySelectorAll('.vw-xsync-empty button')].find(button => button.textContent === '查看全部待挑选')
    await act(async () => { showAll.click() })
    expect(secondDialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
    const search = secondDialog.querySelector('input[aria-label="搜文案、作者或标签"]')
    await act(async () => { setValue(search, 'zzz') })
    expect(secondDialog.querySelector('.vw-xsync-empty').textContent).toContain('没有找到匹配「zzz」的视频。')
    const clearSearch = [...secondDialog.querySelectorAll('.vw-xsync-empty button')].find(button => button.textContent === '清除搜索')
    await act(async () => { clearSearch.click() })
    expect(secondDialog.querySelectorAll('.vw-xcand')).toHaveLength(1)
  })

  it('caps select-all at 50 and lets the same button clear that capped selection', async () => {
    const many = Array.from({ length: 60 }, (_, index) => ({
      ...xCat, id: String(1000 + index), url: `https://x.com/i/status/${1000 + index}`,
      text: `候选视频 ${index + 1}`, thumbnail: ''
    }))
    const { container } = await setup(xRoutes([], { handlers: { '/x/sync': () => ({ body: xView({ candidates: many }) }) } }))
    const dialog = await openXSync(container)
    const selectAll = [...dialog.querySelectorAll('.vw-xsync-tools button')].find(button => button.textContent === '全选当前')
    await act(async () => { selectAll.click() })
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 50/50')
    expect(container.querySelector('.vw-toast').textContent).toBe('一次最多拆解 50 条，已选前 50 条。')
    const clearShown = [...dialog.querySelectorAll('.vw-xsync-tools button')].find(button => button.textContent === '取消全选当前')
    expect(clearShown).not.toBeUndefined()
    await act(async () => { clearShown.click() })
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 0/50')
  })

  it('filters the list by source, shows per-source counts and clears selection on source switch', async () => {
    const liked = { ...xCat, source: 'likes' }
    const bookmarked = { ...xOther, source: 'bookmarks', themeMatched: true, themeTerms: ['猫'] }
    const { container, calls } = await setup(xRoutes([], {
      handlers: { '/x/sync': () => ({ body: xView({ candidates: [liked, bookmarked] }) }) }
    }))
    const dialog = await openXSync(container)
    const ids = () => [...dialog.querySelectorAll('.vw-xcand')].map(card => card.getAttribute('data-id'))
    const sourceButtons = [...dialog.querySelectorAll('.vw-xsync-source .vw-seg button')]
    expect(sourceButtons[0].textContent).toBe('点赞1')
    expect(sourceButtons[1].textContent).toBe('收藏1')
    expect(ids()).toEqual(['123'])
    await act(async () => { dialog.querySelector('.vw-xcand[data-id="123"] .vw-xcand-open').click() })
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 1/50')
    await act(async () => { sourceButtons[1].click() })
    expect(ids()).toEqual(['456'])
    expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 0/50')
    expect(dialog.querySelector('.vw-xsync-status').textContent).toContain('待挑选 1')
    expect(calls.some(call => call.url.endsWith('/x/sync/start'))).toBe(false)
  })

  it('points to settings when no browser session is selected and omits handle for bookmarks', async () => {
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: xView({ browser: 'none', candidates: [], last: { likes: null, bookmarks: null } }) }),
        '/x/sync/start': () => ({ body: xView({ candidates: [] }) })
      }
    }))
    const dialog = await openXSync(container)
    expect(dialog.querySelector('.vw-xsync-notice').textContent).toContain('先在设置里选择已登录 X 的浏览器')
    expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').disabled).toBe(true)
    await act(async () => { [...dialog.querySelectorAll('.vw-xsync-notice button')].find(button => button.textContent === '去设置').click() })
    expect(container.querySelector('.vw-dialog[aria-label="设置"]')).not.toBeNull()

    const { container: paper, calls: paperCalls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: xView() }),
        '/x/sync/start': () => ({ body: xView({ running: { source: 'bookmarks', startedAt: 1765000000000 } }) })
      }
    }))
    const bookmarks = await openXSync(paper)
    await act(async () => { [...bookmarks.querySelectorAll('.vw-xsync-source .vw-seg button')].find(button => button.textContent.includes('收藏')).click() })
    expect(bookmarks.querySelector('input[aria-label="X 用户名"]')).toBeNull()
    await act(async () => { bookmarks.querySelector('.vw-xsync-row-bottom button[type=submit]').click() })
    expect(paperCalls.find(call => call.url.endsWith('/x/sync/start')).body).toEqual({ source: 'bookmarks', theme: '萌宠', limit: 100 })
  })

  it('auto-installs a missing gallery-dl and enables sync when it completes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      let available = false
      let status = 'installing'
      let step = 'brew'
      const { container, calls } = await setup(xRoutes([], {
        handlers: {
          '/x/sync': () => ({ body: xView({ available, candidates: [], last: { likes: null, bookmarks: null } }) }),
          '/deps/install': entry => entry.method === 'POST'
            ? { body: { install: { name: 'gallery-dl', status: 'installing', step: 'brew' } } }
            : { body: { install: { name: 'gallery-dl', status, step } } }
        }
      }))
      const dialog = await openXSync(container)
      await act(async () => {})
      const posts = calls.filter(call => call.method === 'POST' && call.url.endsWith('/deps/install'))
      expect(posts).toHaveLength(1)
      expect(posts[0].body).toEqual({ name: 'gallery-dl' })
      const notice = dialog.querySelector('.vw-xinstall')
      expect(notice).not.toBeNull()
      expect(notice.getAttribute('data-state')).toBe('installing')
      expect(notice.textContent).toContain('正在自动安装 gallery-dl')
      expect(notice.textContent).toContain('正在通过 Homebrew 安装')
      expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').disabled).toBe(true)
      status = 'done'
      step = 'ready'
      available = true
      await act(async () => { await vi.advanceTimersByTimeAsync(1300) })
      await act(async () => {})
      expect(calls.some(call => call.method === 'GET' && call.url.endsWith('/deps/install?name=gallery-dl'))).toBe(true)
      expect(dialog.querySelector('.vw-xinstall')).toBeNull()
      expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').disabled).toBe(false)
      expect(container.querySelector('.vw-toast').textContent).toBe('gallery-dl 已安装，可以开始同步了。')
    } finally { vi.useRealTimers() }
  })

  it('shows a retry after a failed auto-installation and retries on demand', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      let posts = 0
      let status = 'installing'
      const { container } = await setup(xRoutes([], {
        handlers: {
          '/x/sync': () => ({ body: xView({ available: false, candidates: [], last: { likes: null, bookmarks: null } }) }),
          '/deps/install': entry => {
            if (entry.method === 'POST') {
              posts += 1
              status = 'installing'
              return { body: { install: { name: 'gallery-dl', status: 'installing', step: 'python' } } }
            }
            return { body: { install: { name: 'gallery-dl', status, step: 'python', detail: 'python: network down' } } }
          }
        }
      }))
      const dialog = await openXSync(container)
      await act(async () => {})
      expect(posts).toBe(1)
      status = 'failed'
      await act(async () => { await vi.advanceTimersByTimeAsync(1300) })
      await act(async () => {})
      const notice = dialog.querySelector('.vw-xinstall')
      expect(notice.getAttribute('data-state')).toBe('failed')
      expect(notice.textContent).toContain('gallery-dl 自动安装失败，可以重试。')
      const retry = notice.querySelector('[data-action="install-tool"]')
      expect(retry.textContent).toBe('重试安装')
      await act(async () => { retry.click() })
      await act(async () => {})
      expect(posts).toBe(2)
      expect(dialog.querySelector('.vw-xinstall').textContent).toContain('正在自动安装 gallery-dl')
      expect(dialog.querySelector('.vw-xinstall').textContent).toContain('正在通过 Python 安装')
    } finally { vi.useRealTimers() }
  })

  it('keeps manual recheck when auto-install has failed', async () => {
    let available = false
    const { container, calls } = await setup(xRoutes([], {
      handlers: {
        '/x/sync': () => ({ body: xView({ available, candidates: [], last: { likes: null, bookmarks: null } }) }),
        '/deps/install': () => ({ body: { install: { name: 'gallery-dl', status: 'failed', step: 'brew', detail: 'network blocked' } } })
      }
    }))
    const dialog = await openXSync(container)
    await act(async () => {})
    expect(dialog.querySelector('.vw-xinstall').getAttribute('data-state')).toBe('failed')
    expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').disabled).toBe(true)
    const before = calls.filter(call => call.url.endsWith('/x/sync')).length
    available = true
    await act(async () => { [...dialog.querySelectorAll('button')].find(button => button.textContent === '重新检查').click() })
    await act(async () => {})
    expect(calls.filter(call => call.url.endsWith('/x/sync')).length).toBeGreaterThan(before)
    expect(dialog.querySelector('.vw-xinstall')).toBeNull()
    expect(dialog.querySelector('.vw-xsync-row-bottom button[type=submit]').disabled).toBe(false)
  })

  it('keeps candidates in one scroll container and lazily renders them in batches', async () => {
    for (const count of [36, 59, 300]) {
      const many = Array.from({ length: count }, (_, index) => ({
        ...xCat, id: String(1000 + index), url: `https://x.com/i/status/${1000 + index}`,
        text: `候选视频 ${index + 1}`, thumbnail: ''
      }))
      const { container } = await setup(xRoutes([], { handlers: { '/x/sync': () => ({ body: xView({ candidates: many }) }) } }))
      const dialog = await openXSync(container)
      const form = dialog.querySelector(':scope > form.vw-xsync')
      const controls = form.querySelector(':scope > .vw-xsync-controls')
      const footer = form.querySelector(':scope > footer.vw-xsync-foot')
      const listwrap = form.querySelector(':scope > .vw-xsync-listwrap')
      const tools = listwrap.querySelector(':scope > .vw-xsync-tools')
      const list = listwrap.querySelector(':scope > .vw-xsync-list')
      expect(dialog.classList.contains('vw-tall')).toBe(true)
      expect(dialog.classList.contains('vw-xsync-dialog')).toBe(true)
      expect(form.children).toHaveLength(3)
      expect([...form.children]).toEqual([controls, listwrap, footer])
      expect([...listwrap.children]).toEqual([tools, list])
      expect(list.querySelectorAll(':scope > .vw-xcand')).toHaveLength(Math.min(count, 40))
      expect(list.querySelectorAll(':scope > .vw-xcand img')).toHaveLength(0)
      const more = list.querySelector(':scope > .vw-xsync-more')
      if (count > 40) {
        expect(more).not.toBeNull()
        expect(more.textContent).toContain(`还有 ${count - 40} 条`)
        await act(async () => { more.click() })
        expect(list.querySelectorAll(':scope > .vw-xcand')).toHaveLength(Math.min(count, 80))
      } else {
        expect(more).toBeNull()
      }
      if (count > 80) {
        Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 2400 })
        Object.defineProperty(list, 'clientHeight', { configurable: true, value: 400 })
        Object.defineProperty(list, 'scrollTop', { configurable: true, value: 1850 })
        await act(async () => { list.dispatchEvent(new Event('scroll', { bubbles: true })) })
        expect(list.querySelectorAll(':scope > .vw-xcand')).toHaveLength(120)
      }
      // selection still works in a large list
      await act(async () => { list.querySelector('.vw-xcand .vw-xcand-open').click() })
      expect(dialog.querySelector('.vw-xsync-foot .vw-xsync-count').textContent).toBe('已选 1/50')
      // cleanup between sizes
      await act(async () => { [...dialog.querySelectorAll('button')].find(button => button.textContent === '关闭').click() })
    }

    const css = document.getElementById('dsh-video-workbench-style').textContent
    expect(css).toMatch(/\.vw-dialog\.vw-xsync-dialog\{[^}]*height:min\(760px,100%\)[^}]*max-height:100%/)
    expect(css).not.toMatch(/\.vw-dialog\.vw-xsync-dialog\{[^}]*calc\(100vh/)
    expect(css).toMatch(/\.vw-xsync\{[^}]*flex:1 1 0;[^}]*min-height:0;[^}]*overflow:hidden/)
    expect(css).toMatch(/\.vw-xsync-listwrap\{[^}]*flex:1 1 0;[^}]*min-height:0;[^}]*overflow:hidden/)
    expect(css).toMatch(/\.vw-xsync-list\{[^}]*min-height:0;[^}]*overflow-x:hidden;overflow-y:auto/)
    expect(css).toMatch(/\.vw-xsync-list\{[^}]*grid-auto-rows:max-content/)
    expect(css).not.toMatch(/\.vw-xcand-(pick|link)\{[^}]*backdrop-filter/)
    expect(css).toMatch(/\.vw-xsync-more\{[^}]*grid-column:1\/-1/)
  })
})
