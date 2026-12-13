import { spawn } from 'node:child_process'
import { mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export function coverFile(directory, id, at) {
  const centiseconds = Math.round(Number(at) * 100)
  return join(directory, '封面', `${id}-${centiseconds}.jpg`)
}

// Covers are consumed by YouTube/Maitian as 16:9 thumbnails, so the frame is
// cropped to a 1280x720 canvas even when the finished render is vertical.
export function coverArgs({ file, at, output }) {
  return [
    '-y', '-hide_banner', '-loglevel', 'error', '-ss', String(at), '-i', file, '-frames:v', '1',
    '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720', '-q:v', '3', output
  ]
}

export async function buildCover({ file, at, output, ffmpeg, spawnImpl = spawn, signal }) {
  await mkdir(dirname(output), { recursive: true })
  const child = spawnImpl(ffmpeg, coverArgs({ file, at, output }), {
    stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true
  })
  return await new Promise((resolve, reject) => {
    let detail = ''
    const abort = () => { child.kill?.('SIGTERM'); reject(Object.assign(new Error('Aborted.'), { name: 'AbortError' })) }
    if (signal?.aborted) return abort()
    signal?.addEventListener?.('abort', abort, { once: true })
    child.stderr?.on('data', chunk => { detail = (detail + chunk.toString('utf8')).slice(-4000) })
    child.on('error', error => { signal?.removeEventListener?.('abort', abort); reject(error) })
    child.on('close', code => {
      signal?.removeEventListener?.('abort', abort)
      if (code === 0) resolve(output)
      else reject(new Error(detail || `ffmpeg exited ${code}`))
    })
  })
}

export async function coverReady(path) {
  const info = await stat(path).catch(() => null)
  return info?.isFile() && info.size > 0
}
