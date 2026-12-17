import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply, Config } from '../packages/dsh-video-workbench/index.js'
import { createDependencies } from '../packages/dsh-video-workbench/lib/deps.js'

const temporary = []
afterEach(async () => {
  await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true })))
})

async function directory(prefix = 'vwb-deps-') {
  const path = await mkdtemp(join(tmpdir(), prefix))
  temporary.push(path)
  return path
}

function fakeChild() {
  const child = new EventEmitter()
  child.stdout = new EventEmitter()
  child.stderr = new EventEmitter()
  child.kill = vi.fn(() => { setTimeout(() => child.emit('close', null), 1) })
  return child
}

function respond(child, code, output = '') {
  setTimeout(() => {
    if (output) child.stdout.emit('data', Buffer.from(output))
    child.emit('close', code)
  }, 1)
  return child
}

async function settle(deps, status) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const current = await deps.status()
    if (current.status === status) return current
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  return deps.status()
}

describe('dependency auto-install', () => {
  it('reports an already installed gallery-dl without spawning anything', async () => {
    const spawn = vi.fn()
    const deps = createDependencies({ tools: async () => ({ galleryDl: '/fake/bin/gallery-dl' }), spawnImpl: spawn })
    expect(await deps.status()).toMatchObject({ name: 'gallery-dl', status: 'done', tool: '/fake/bin/gallery-dl' })
    expect(await deps.start('gallery-dl')).toMatchObject({ status: 'done' })
    expect(spawn).not.toHaveBeenCalled()
  })

  it('rejects dependencies it cannot install automatically', async () => {
    const deps = createDependencies({ tools: async () => ({}) })
    await expect(deps.start('yt-dlp')).rejects.toMatchObject({ code: 'DEPENDENCY_UNSUPPORTED', status: 400 })
    await expect(deps.status('ffmpeg')).rejects.toMatchObject({ code: 'DEPENDENCY_UNSUPPORTED' })
  })

  it('installs through Homebrew first on macOS and verifies the binary', async () => {
    let installed = false
    const calls = []
    let hold
    const spawn = vi.fn((command, args, options) => {
      calls.push({ command, args, options })
      if (args[0] === 'install') {
        hold = fakeChild()
        return hold
      }
      return respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')
    })
    const locate = vi.fn(async name => name === 'brew' ? '/opt/homebrew/bin/brew' : name === 'python3' ? '/usr/bin/python3' : null)
    const deps = createDependencies({
      tools: async () => ({ galleryDl: installed ? '/opt/homebrew/bin/gallery-dl' : null }),
      locateImpl: locate,
      spawnImpl: spawn,
      home: await directory(),
      platform: 'darwin',
      env: { PATH: '/usr/bin:/bin' }
    })
    const started = await deps.start()
    expect(started.status).toBe('installing')
    for (let attempt = 0; attempt < 50 && !hold; attempt += 1) await new Promise(resolve => setTimeout(resolve, 2))
    expect((await deps.status()).step).toBe('brew')
    expect(calls[0]).toMatchObject({ command: '/opt/homebrew/bin/brew', args: ['install', 'gallery-dl'] })
    expect(calls[0].options.env.HOMEBREW_NO_AUTO_UPDATE).toBe('1')
    installed = true
    hold.emit('close', 0)
    await deps.idle()
    const done = await deps.status()
    expect(done).toMatchObject({ status: 'done', step: 'ready', tool: '/opt/homebrew/bin/gallery-dl', error: null })
    expect(calls[1]).toMatchObject({ command: '/opt/homebrew/bin/gallery-dl', args: ['--version'] })
    expect(locate.mock.calls.map(call => call[0])).toEqual(['brew'])
  })

  it('falls back to an isolated Python venv and pip when Homebrew is unavailable', async () => {
    const home = await directory()
    const venv = join(home, '.cache', 'dsh-video-workbench', 'gallery-dl-venv')
    const venvPython = join(venv, 'bin', 'python')
    const venvTool = join(venv, 'bin', 'gallery-dl')
    let installed = false
    const calls = []
    const spawn = vi.fn((command, args) => {
      calls.push({ command, args })
      if (args[0] === '-m' && args[1] === 'venv') return respond(fakeChild(), 0)
      if (args.includes('pip')) { installed = true; return respond(fakeChild(), 0, 'Successfully installed gallery-dl') }
      return respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')
    })
    const deps = createDependencies({
      tools: async () => ({ galleryDl: installed ? venvTool : null }),
      locateImpl: vi.fn(async name => name === 'python3' ? '/usr/bin/python3' : null),
      spawnImpl: spawn,
      home,
      platform: 'darwin',
      env: { PATH: '/usr/bin:/bin' }
    })
    await deps.start()
    await deps.idle()
    expect(await deps.status()).toMatchObject({ status: 'done', tool: venvTool })
    expect(calls[0]).toMatchObject({ command: '/usr/bin/python3', args: ['-m', 'venv', venv] })
    expect(calls[1]).toMatchObject({ command: venvPython, args: ['-m', 'pip', 'install', '--upgrade', '--disable-pip-version-check', '--no-input', 'gallery-dl'] })
    expect(calls[2]).toMatchObject({ command: venvTool, args: ['--version'] })
  })

  it('downloads the official standalone binary on Linux when no package manager or Python is available', async () => {
    const home = await directory()
    const target = join(home, '.local', 'bin', 'gallery-dl')
    let installed = false
    const fetchImpl = vi.fn(async url => {
      if (url === 'https://codeberg.org/mikf/gallery-dl/releases/latest') {
        return new Response(null, { status: 302, headers: { location: 'https://codeberg.org/mikf/gallery-dl/releases/tag/v1.32.22' } })
      }
      expect(url).toBe('https://codeberg.org/mikf/gallery-dl/releases/download/v1.32.22/gallery-dl.bin')
      installed = true
      return new Response(Buffer.from('#!/bin/sh\necho gallery-dl\n'), { status: 200 })
    })
    const deps = createDependencies({
      tools: async () => ({ galleryDl: installed ? target : null }),
      locateImpl: vi.fn(async () => null),
      spawnImpl: vi.fn(() => respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')),
      fetchImpl,
      home,
      platform: 'linux',
      arch: 'x64',
      env: { PATH: '/usr/bin:/bin' }
    })
    await deps.start()
    await deps.idle()
    expect(await deps.status()).toMatchObject({ status: 'done', tool: target })
    expect(await readFile(target, 'utf8')).toContain('gallery-dl')
    expect((await stat(target)).mode & 0o111).toBeTruthy()
  })

  it('downloads the 64-bit Windows executable into the managed tools directory', async () => {
    const home = await directory()
    const target = join(home, '.local', 'bin', 'gallery-dl.exe')
    let installed = false
    const fetchImpl = vi.fn(async url => {
      if (url.endsWith('/releases/latest')) return new Response(null, { status: 302, headers: { location: '/mikf/gallery-dl/releases/tag/v1.32.22' } })
      expect(url).toBe('https://codeberg.org/mikf/gallery-dl/releases/download/v1.32.22/gallery-dl.exe')
      installed = true
      return new Response(Buffer.from('MZ fake executable'), { status: 200 })
    })
    const deps = createDependencies({
      tools: async () => ({ galleryDl: installed ? target : null }),
      locateImpl: vi.fn(async () => null),
      spawnImpl: vi.fn(() => respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')),
      fetchImpl,
      home,
      platform: 'win32',
      arch: 'x64',
      env: { Path: 'C:\\Windows\\System32' }
    })
    await deps.start()
    await deps.idle()
    expect(await deps.status()).toMatchObject({ status: 'done', tool: target })
    expect(await readFile(target, 'utf8')).toBe('MZ fake executable')
  })

  it('tries the next strategy after a failed command and reports the failure when all fail', async () => {
    const calls = []
    const spawn = vi.fn((command, args) => {
      calls.push({ command, args })
      return respond(fakeChild(), 1, 'network blocked')
    })
    const deps = createDependencies({
      tools: async () => ({}),
      locateImpl: vi.fn(async name => name === 'brew' ? '/opt/homebrew/bin/brew' : name === 'python3' ? '/usr/bin/python3' : null),
      spawnImpl: spawn,
      home: await directory(),
      platform: 'darwin',
      env: { PATH: '/usr/bin:/bin' }
    })
    await deps.start()
    await deps.idle()
    const failed = await deps.status()
    expect(failed).toMatchObject({ status: 'failed', error: 'GALLERYDL_INSTALL_FAILED' })
    expect(failed.detail).toContain('brew: network blocked')
    expect(failed.detail).toContain('python: network blocked')
    expect(calls.map(call => call.command)).toEqual(['/opt/homebrew/bin/brew', '/usr/bin/python3'])
  })

  it('cancels an in-flight install when disposed', async () => {
    const child = fakeChild()
    const deps = createDependencies({
      tools: async () => ({}),
      locateImpl: vi.fn(async name => name === 'brew' ? '/opt/homebrew/bin/brew' : null),
      spawnImpl: vi.fn(() => child),
      home: await directory(),
      platform: 'darwin'
    })
    await deps.start()
    for (let attempt = 0; attempt < 50 && !child.kill.mock.calls.length; attempt += 1) await new Promise(resolve => setTimeout(resolve, 2))
    deps.dispose()
    await deps.idle()
    expect(child.kill).toHaveBeenCalledWith('SIGTERM')
    expect(await deps.status()).toMatchObject({ status: 'failed', error: 'CANCELLED' })
  })

  it('deduplicates concurrent install requests into a single job', async () => {
    let installed = false
    let hold
    const spawn = vi.fn((command, args) => {
      if (args[0] === 'install') { hold = fakeChild(); return hold }
      return respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')
    })
    const deps = createDependencies({
      tools: async () => ({ galleryDl: installed ? '/opt/homebrew/bin/gallery-dl' : null }),
      locateImpl: vi.fn(async name => name === 'brew' ? '/opt/homebrew/bin/brew' : null),
      spawnImpl: spawn,
      home: await directory(),
      platform: 'darwin'
    })
    const [first, second] = await Promise.all([deps.start(), deps.start()])
    expect(first.status).toBe('installing')
    expect(second.status).toBe('installing')
    expect(spawn).toHaveBeenCalledTimes(1)
    installed = true
    hold.emit('close', 0)
    await deps.idle()
    expect(await deps.status()).toMatchObject({ status: 'done', tool: '/opt/homebrew/bin/gallery-dl' })
  })
})

describe('dependency auto-install routes', () => {
  it('exposes install start and status through the workbench API and rejects unknown names', async () => {
    const root = await directory()
    const routes = new Map()
    let installed = false
    const spawn = vi.fn((command, args) => {
      if (args[0] === 'install') { installed = true; return respond(fakeChild(), 0) }
      return respond(fakeChild(), 0, 'gallery-dl 1.32.22\n')
    })
    const instance = apply({
      connection: { fetch: { register: route => routes.set(route.path, route) } },
      logger: { warn() {}, info() {} },
      credentials: { readRecord: async () => null, modifyRecord: async (key, fn) => fn(null) }
    }, Config({ root }), {
      clock: () => Date.UTC(2026, 11, 17),
      pause: async () => {},
      home: join(root, 'home'),
      platform: 'darwin',
      whisper: async () => ({ cli: null, model: null }),
      tools: async () => ({ galleryDl: installed ? '/opt/homebrew/bin/gallery-dl' : null }),
      locateImpl: async name => name === 'brew' ? '/opt/homebrew/bin/brew' : null,
      spawn
    })
    const call = async (path, { method = 'GET', body } = {}) => {
      const [pathname, query] = path.split('?')
      const route = routes.get(`/api/video-workbench${pathname}`)
      const response = await route.fetch(new Request(`http://127.0.0.1/api/video-workbench${pathname}${query ? `?${query}` : ''}`, {
        method,
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      }))
      return { status: response.status, body: await response.json() }
    }
    expect((await call('/deps/install')).body.install).toMatchObject({ name: 'gallery-dl', status: 'idle', tool: null })
    const started = await call('/deps/install', { method: 'POST', body: { name: 'gallery-dl' } })
    expect(started.status).toBe(200)
    expect(started.body.install.status).toBe('installing')
    let current = started.body.install
    for (let attempt = 0; attempt < 50 && current.status === 'installing'; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 5))
      current = (await call('/deps/install?name=gallery-dl')).body.install
    }
    expect(current).toMatchObject({ status: 'done', tool: '/opt/homebrew/bin/gallery-dl' })
    const unknown = await call('/deps/install?name=ffmpeg')
    expect(unknown.status).toBe(400)
    expect(unknown.body.error.code).toBe('DEPENDENCY_UNSUPPORTED')
    expect(instance.store).toBeTruthy()
  })
})
