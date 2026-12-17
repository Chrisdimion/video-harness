import { constants } from 'node:fs'
import { access } from 'node:fs/promises'
import { homedir } from 'node:os'
import { delimiter, dirname, join, win32 } from 'node:path'

const CACHE_MS = 60_000

/** Directory owned by the workbench for self-installed CLI tools. */
export function managedToolDirectory({ home = homedir() } = {}) {
  return join(home, '.local', 'bin')
}

/** Isolated Python environment used when gallery-dl is installed through pip. */
export function pythonVenvToolDirectory({ home = homedir(), platform = process.platform } = {}) {
  return join(home, '.cache', 'dsh-video-workbench', 'gallery-dl-venv', platform === 'win32' ? 'Scripts' : 'bin')
}

/** GUI-launched hosts often have a minimal PATH, so common package-manager locations are checked first. */
export function toolDirectories({ env = process.env, platform = process.platform, home = homedir() } = {}) {
  const common = platform === 'win32'
    ? [join(home, 'scoop', 'shims'), join(home, 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links')]
    : ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', join(home, '.local', 'bin')]
  const owned = [managedToolDirectory({ home }), pythonVenvToolDirectory({ home, platform })]
  return [...new Set([...common, ...owned, ...String(env.PATH || env.Path || '').split(delimiter)].filter(Boolean))]
}

export function executableName(name, platform = process.platform) {
  return platform === 'win32' ? `${name}.exe` : name
}

export async function executable(path, { platform = process.platform, accessImpl = access } = {}) {
  if (!path) return false
  try {
    await accessImpl(path, platform === 'win32' ? constants.F_OK : constants.X_OK)
    return true
  } catch { return false }
}

export async function locate(name, options = {}) {
  const { platform = process.platform, accessImpl = access } = options
  const file = executableName(name, platform)
  for (const directory of toolDirectories(options)) {
    const candidate = join(directory, file)
    if (await executable(candidate, { platform, accessImpl })) return candidate
  }
  return null
}

/** ffmpeg and ffprobe ship together; prefer the sibling so a split PATH cannot mix versions. */
export function siblingProbe(ffmpeg, platform = process.platform) {
  if (!ffmpeg) return null
  const paths = platform === 'win32' ? win32 : { dirname, join }
  return paths.join(paths.dirname(ffmpeg), executableName('ffprobe', platform))
}

export function createToolLocator(options = {}) {
  let cached = null
  return async function tools(force = false) {
    if (!force && cached && Date.now() - cached.at < CACHE_MS) return cached.value
    const [ytDlp, ffmpeg, located, galleryDl] = await Promise.all([
      locate('yt-dlp', options), locate('ffmpeg', options), locate('ffprobe', options), locate('gallery-dl', options)
    ])
    const sibling = siblingProbe(ffmpeg, options.platform)
    const ffprobe = sibling && await executable(sibling, options) ? sibling : located
    const value = { ytDlp, ffmpeg, ffprobe, ffmpegDir: ffmpeg ? dirname(ffmpeg) : null, galleryDl }
    cached = { at: Date.now(), value }
    return value
  }
}
