import { createHash } from 'node:crypto'
import { join } from 'node:path'

/** One tile every ~0.5s, capped so a long talk still costs a single decode pass. */
export const FILM_MAX_TILES = 60
export const FILM_TILE_W = 80
export const FILM_TILE_H = 45
export const FILM_TIMEOUT_MS = 25_000
/**
 * `fps` drops the frame that lands on or past the duration, which leaves the
 * tail of the strip black. Sampling 1% denser guarantees a full row, and the
 * extra frames are discarded by the first `tile` flush.
 */
const OVERSAMPLE = 1.01

/**
 * Tile geometry for one file. `tiles` follows 0.5s granularity until the cap,
 * then the step widens so the strip still spans the whole timeline linearly —
 * which is what keeps tile N at time N*step when the strip is stretched to width.
 */
export function filmShape(duration, { maxTiles = FILM_MAX_TILES } = {}) {
  const length = Number(duration)
  if (!Number.isFinite(length) || !(length > 0)) return null
  const tiles = Math.max(1, Math.min(maxTiles, Math.ceil(length / 0.5)))
  return { tiles, step: length / tiles }
}

/** The strip name carries the source fingerprint and geometry, so a changed file never reuses a stale strip. */
export function filmName(source, info, shape) {
  const key = `${source}|${info.size}|${Math.floor(info.mtimeMs)}|${shape.tiles}|${shape.step.toFixed(3)}`
  return `${createHash('sha1').update(key).digest('hex').slice(0, 16)}.jpg`
}

export function filmPath(directory, source, info, shape) {
  return join(directory, filmName(source, info, shape))
}

/** `tile` flushes one image at EOF, so a short clip yields a narrower strip that still maps linearly. */
export function filmArgs({ source, output, shape }) {
  const rate = ((1 / shape.step) * OVERSAMPLE).toFixed(4)
  const tile = `scale=${FILM_TILE_W}:${FILM_TILE_H}:force_original_aspect_ratio=increase,`
    + `crop=${FILM_TILE_W}:${FILM_TILE_H},tile=${shape.tiles}x1`
  return [
    '-y', '-hide_banner', '-loglevel', 'error', '-i', source,
    '-map', '0:v:0', '-an', '-sn', '-dn',
    '-vf', `fps=${rate},${tile}`,
    '-frames:v', '1', '-q:v', '6', '-f', 'mjpeg', output
  ]
}
