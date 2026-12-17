import { spawn } from 'node:child_process'
import { chmod, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { WorkbenchError } from './errors.js'
import { locate, managedToolDirectory } from './tools.js'

const GALLERY_DL = 'gallery-dl'
const INSTALL_TIMEOUT_MS = 5 * 60_000
const VERIFY_TIMEOUT_MS = 20_000
const OUTPUT_LIMIT = 16 * 1024
const MAX_DOWNLOAD_BYTES = 64 * 1024 * 1024
const CODEBERG_LATEST = 'https://codeberg.org/mikf/gallery-dl/releases/latest'
const CODEBERG_DOWNLOAD = 'https://codeberg.org/mikf/gallery-dl/releases/download/'
const RELEASE_TAG = /^v\d+\.\d+(?:\.\d+)?$/

function clip(text, limit = 240) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, limit)
}

function tailLine(output) {
  const lines = String(output || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  return clip(lines.at(-1) || '')
}

function toolEnvironment(base = process.env, extraDirectories = [], overrides = {}, platform = process.platform) {
  const pathKey = Object.keys(base).find(key => key.toLowerCase() === 'path') || 'PATH'
  const existing = String(base[pathKey] || '')
  const standard = platform === 'win32' ? [] : ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin']
  const path = [...new Set([...extraDirectories, ...standard, existing].join(delimiter).split(delimiter).filter(Boolean))].join(delimiter)
  return { ...base, ...overrides, [pathKey]: path }
}

function runProcess(spawnImpl, command, args, { env, signal, timeoutMs, onChild, onOutput } = {}) {
  return new Promise(resolve => {
    let output = ''
    let settled = false
    let timer
    let child
    const finish = (code, reason, error) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      signal?.removeEventListener?.('abort', abort)
      resolve({ code, output, reason, error })
    }
    const terminate = () => {
      try { child?.kill?.('SIGTERM') } catch {}
      const later = setTimeout(() => { try { child?.kill?.('SIGKILL') } catch {} }, 1500)
      later.unref?.()
    }
    const abort = () => { terminate(); finish(null, 'aborted') }
    try {
      child = spawnImpl(command, args, { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    } catch (error) {
      resolve({ code: null, output: error?.message || String(error), reason: 'error', error })
      return
    }
    onChild?.(child)
    if (signal?.aborted) { abort(); return }
    signal?.addEventListener?.('abort', abort, { once: true })
    timer = setTimeout(() => { terminate(); finish(null, 'timeout') }, Math.max(1, timeoutMs || INSTALL_TIMEOUT_MS))
    const collect = chunk => {
      const text = typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8')
      output = `${output}${text}`.slice(-OUTPUT_LIMIT)
      onOutput?.(text)
    }
    child.stdout?.on?.('data', collect)
    child.stderr?.on?.('data', collect)
    child.once?.('error', error => finish(null, 'error', error))
    child.once?.('close', code => finish(code, code === 0 ? 'done' : 'exit'))
  })
}

function installFailure(message, code = 'GALLERYDL_INSTALL_FAILED') {
  const error = new Error(message)
  error.code = code
  return error
}

export function createDependencies(options = {}) {
  const {
    tools = async () => ({}),
    locateImpl = (name, locateOptions) => locate(name, locateOptions),
    spawnImpl = spawn,
    fetchImpl = fetch,
    home = homedir(),
    platform = process.platform,
    arch = process.arch,
    env = process.env,
    logger,
    timeoutMs = INSTALL_TIMEOUT_MS
  } = options
  const locateOptions = { home, platform, env }
  const managedDir = managedToolDirectory({ home })
  const managedTool = join(managedDir, platform === 'win32' ? `${GALLERY_DL}.exe` : GALLERY_DL)
  let job = null
  let state = {
    name: GALLERY_DL, status: 'idle', step: 'check', tool: null, error: null, detail: '', startedAt: 0, updatedAt: 0
  }

  const snapshot = () => ({ ...state })
  const update = patch => { state = { ...state, ...patch, updatedAt: Date.now() } }

  function assertSupported(name) {
    if (name !== GALLERY_DL) throw new WorkbenchError('Only gallery-dl can be installed automatically.', 400, 'DEPENDENCY_UNSUPPORTED')
  }

  async function findTool() {
    const found = await Promise.resolve(tools(true)).catch(() => ({}))
    return found?.galleryDl || null
  }

  async function status(name = GALLERY_DL) {
    assertSupported(name)
    if (!job) {
      const found = await findTool()
      if (found) update({ status: 'done', step: 'ready', tool: found, error: null, detail: '' })
      else if (state.status === 'done') update({ status: 'idle', step: 'check', tool: null })
    }
    return snapshot()
  }

  async function start(name = GALLERY_DL) {
    assertSupported(name)
    if (job) return snapshot()
    const found = await findTool()
    if (job) return snapshot()
    if (found) {
      update({ status: 'done', step: 'ready', tool: found, error: null, detail: '' })
      return snapshot()
    }
    update({ status: 'installing', step: 'check', tool: null, error: null, detail: '', startedAt: Date.now() })
    const controller = new AbortController()
    const current = { controller, child: null, done: null }
    job = current
    const registerChild = child => {
      current.child = child
      if (controller.signal.aborted) { try { child?.kill?.('SIGTERM') } catch {} }
    }
    current.done = (async () => {
      try {
        await installGalleryDl(controller.signal, registerChild)
        const installed = await findTool()
        if (!installed) throw installFailure('gallery-dl was not found after installation.')
        update({ step: 'verify', detail: 'Verifying gallery-dl' })
        const verified = await verifyTool(installed, controller.signal, registerChild)
        if (!verified.ok) {
          if (installed === managedTool) await rm(installed, { force: true }).catch(() => {})
          throw installFailure(verified.detail || 'gallery-dl could not be started after installation.', 'GALLERYDL_VERIFY_FAILED')
        }
        update({ status: 'done', step: 'ready', tool: installed, error: null, detail: '' })
        logger?.info?.('video-workbench: gallery-dl installed at %s', installed)
      } catch (error) {
        const aborted = controller.signal.aborted
        update({
          status: 'failed',
          step: state.step,
          error: aborted ? 'CANCELLED' : (error?.code || 'GALLERYDL_INSTALL_FAILED'),
          detail: clip(error?.message || error, 240)
        })
        if (!aborted) logger?.warn?.('video-workbench: gallery-dl install failed: %s', error?.message || error)
      } finally {
        if (job === current) job = null
      }
    })()
    return snapshot()
  }

  async function runTool(command, args, { signal, registerChild, timeout = timeoutMs, overrides } = {}) {
    const outcome = await runProcess(spawnImpl, command, args, {
      env: toolEnvironment(env, [dirname(command), managedDir], overrides, platform),
      signal,
      timeoutMs: timeout,
      onChild: registerChild
    })
    if (outcome.reason === 'aborted') throw installFailure('gallery-dl installation was cancelled.', 'CANCELLED')
    if (outcome.reason === 'timeout') throw installFailure(`Installing gallery-dl timed out: ${command}`, 'GALLERYDL_TIMEOUT')
    return outcome
  }

  async function viaBrew({ signal, registerChild }) {
    const brew = await locateImpl('brew', locateOptions)
    if (!brew) return false
    update({ step: 'brew', detail: 'Installing gallery-dl with Homebrew' })
    const outcome = await runTool(brew, ['install', 'gallery-dl'], {
      signal,
      registerChild,
      overrides: {
        HOMEBREW_NO_AUTO_UPDATE: '1',
        HOMEBREW_NO_INSTALL_CLEANUP: '1',
        HOMEBREW_NO_ENV_HINTS: '1',
        NONINTERACTIVE: '1'
      }
    })
    if (outcome.code !== 0) throw installFailure(tailLine(outcome.output) || `Homebrew exited ${outcome.code}.`)
    return Boolean(await findTool())
  }

  async function viaPython({ signal, registerChild }) {
    const python = await locateImpl('python3', locateOptions)
      || await locateImpl('python', locateOptions)
      || await locateImpl('py', locateOptions)
    if (!python) return false
    update({ step: 'python', detail: 'Installing gallery-dl with pip' })
    const root = join(home, '.cache', 'dsh-video-workbench')
    const venv = join(root, 'gallery-dl-venv')
    await mkdir(root, { recursive: true })
    const venvPython = platform === 'win32' ? join(venv, 'Scripts', 'python.exe') : join(venv, 'bin', 'python')
    const created = await runTool(python, ['-m', 'venv', venv], { signal, registerChild })
    if (created.code !== 0) throw installFailure(tailLine(created.output) || 'Python could not create a virtual environment.')
    const installed = await runTool(venvPython, ['-m', 'pip', 'install', '--upgrade', '--disable-pip-version-check', '--no-input', 'gallery-dl'], {
      signal,
      registerChild
    })
    if (installed.code !== 0) throw installFailure(tailLine(installed.output) || 'pip could not install gallery-dl.')
    return Boolean(await findTool())
  }

  async function viaBinary(signal) {
    const asset = platform === 'win32'
      ? (arch === 'ia32' || arch === 'x86' ? 'gallery-dl_x86.exe' : 'gallery-dl.exe')
      : platform === 'linux' ? 'gallery-dl.bin' : null
    if (!asset) return false
    update({ step: 'download', detail: 'Downloading gallery-dl' })
    const latest = await fetchImpl(CODEBERG_LATEST, { redirect: 'manual', signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) })
    const candidate = latest.headers?.get?.('location') || latest.url || ''
    const tag = /\/releases\/tag\/(v\d+\.\d+(?:\.\d+)?)\/?$/.exec(candidate)?.[1]
    if (!tag || !RELEASE_TAG.test(tag)) throw installFailure('Could not resolve the latest gallery-dl release.')
    const response = await fetchImpl(`${CODEBERG_DOWNLOAD}${tag}/${asset}`, {
      redirect: 'follow',
      signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)])
    })
    if (!response.ok) throw installFailure(`gallery-dl download failed with HTTP ${response.status}.`)
    const buffer = Buffer.from(await response.arrayBuffer())
    if (!buffer.length || buffer.length > MAX_DOWNLOAD_BYTES) throw installFailure('The gallery-dl download was empty or too large.')
    await mkdir(managedDir, { recursive: true })
    const temporary = `${managedTool}.${process.pid}.download`
    await writeFile(temporary, buffer)
    if (platform !== 'win32') await chmod(temporary, 0o755)
    await rename(temporary, managedTool)
    return Boolean(await findTool())
  }

  async function verifyTool(command, signal, registerChild) {
    const outcome = await runTool(command, ['--version'], { signal, registerChild, timeout: VERIFY_TIMEOUT_MS })
    if (outcome.code !== 0) return { ok: false, detail: tailLine(outcome.output) || `gallery-dl exited ${outcome.code}.` }
    return { ok: true }
  }

  async function installGalleryDl(signal, registerChild) {
    const branches = platform === 'darwin'
      ? ['brew', 'python']
      : platform === 'win32'
        ? ['binary', 'python']
        : platform === 'linux'
          ? ['brew', 'python', 'binary']
          : ['python']
    const failures = []
    for (const branch of branches) {
      if (signal.aborted) throw installFailure('gallery-dl installation was cancelled.', 'CANCELLED')
      try {
        const installed = branch === 'brew'
          ? await viaBrew({ signal, registerChild })
          : branch === 'python'
            ? await viaPython({ signal, registerChild })
            : await viaBinary(signal)
        if (installed) return
        failures.push(`${branch}: gallery-dl was not found after this step`)
      } catch (error) {
        if (signal.aborted) throw error
        failures.push(`${branch}: ${clip(error?.message || error, 180)}`)
      }
    }
    throw installFailure(failures.join('; ') || 'No supported installation method is available for gallery-dl.')
  }

  return {
    status,
    start,
    async idle() {
      if (job) await job.done
    },
    dispose() {
      if (!job) return
      job.controller.abort()
      try { job.child?.kill?.('SIGTERM') } catch {}
    }
  }
}
