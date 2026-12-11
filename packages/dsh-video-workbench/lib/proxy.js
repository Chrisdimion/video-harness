import { createHash } from 'node:crypto'
import { join } from 'node:path'

export const PROXY_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000
export const PROXY_MAX_BYTES = 4 * 1024 * 1024 * 1024

/** Proxy names carry the source fingerprint, so a changed file can never serve a stale cache. */
export function proxyName(source, info) {
  const key = `${source}|${info.size}|${Math.floor(info.mtimeMs)}`
  return createHash('sha1').update(key).digest('hex').slice(0, 16)
}

export function proxyPath(directory, source, info) {
  return join(directory, `${proxyName(source, info)}.mp4`)
}

export function proxyArgs({ source, output }) {
  return [
    '-y', '-hide_banner', '-loglevel', 'error', '-i', source,
    '-map', '0:v:0', '-map', '0:a?', '-sn', '-dn',
    '-vf', 'scale=-2:720',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-g', '30', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k',
    '-movflags', '+faststart', output
  ]
}

/** A leftover scratch file from an interrupted build is never playable and is always reclaimed. */
export function isScratch(name) {
  return /\.tmp\.(?:mp4|jpg)$/i.test(name) || /\.tmp-\d+\./i.test(name)
}

/**
 * Files to delete from a derived-asset directory. Age and the byte budget apply
 * to cached strips/proxies only; `keep` names are the ones the current player
 * holds, and a scratch file is dropped regardless of age.
 *
 * Newest-first accumulation means the least recently produced assets are the
 * ones that go, so a burst of new downloads never evicts what is being watched.
 */
export function prunePlan(entries, {
  now = Date.now(), maxAgeMs = PROXY_MAX_AGE_MS, maxBytes = PROXY_MAX_BYTES, keep = []
} = {}) {
  const kept = new Set(keep)
  const newestFirst = [...entries].sort((left, right) => right.mtimeMs - left.mtimeMs || left.name.localeCompare(right.name))
  const drop = []
  let total = 0
  for (const entry of newestFirst) {
    if (kept.has(entry.name)) { total += entry.size || 0; continue }
    if (isScratch(entry.name)) { drop.push(entry.name); continue }
    if (now - entry.mtimeMs > maxAgeMs) { drop.push(entry.name); continue }
    total += entry.size || 0
    if (total > maxBytes) drop.push(entry.name)
  }
  return drop
}
