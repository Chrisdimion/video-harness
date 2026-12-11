import { randomUUID } from 'node:crypto'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import { USER_AGENT, count, imageUrl, plainText } from './bilibili.js'
import { WorkbenchError, isAbort } from './errors.js'
import { qrImage } from './qr.js'

export const PLATFORMS = [
  { id: 'bilibili', supported: true },
  { id: 'douyin', supported: false },
  { id: 'xiaohongshu', supported: false }
]
export const RECORD = credentialKey('dsh-video-workbench', 'accounts')
export const LOGIN_TTL_MS = 180_000
export const POLL_GAP_MS = 1500
const PASSPORT = 'https://passport.bilibili.com/x/passport-login/web/qrcode'
const NAV = 'https://api.bilibili.com/x/web-interface/nav'
const REQUEST_TIMEOUT_MS = 15_000
const DEFAULT_TTL_MS = 30 * 86_400_000
const MAX_PENDING = 3
const KEPT = ['SESSDATA', 'bili_jct', 'DedeUserID', 'DedeUserID__ckMd5', 'sid']
const COOKIE_VALUE = /^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]{1,2048}$/
const ACCOUNT_ID = /^bilibili-[1-9]\d{0,15}$/
const MID = /^[1-9]\d{0,15}$/

const loginFailed = () => new WorkbenchError('Bilibili did not complete the login.', 502, 'LOGIN_FAILED')

function expiryOf(attributes, now) {
  let expiry = null
  for (const attribute of attributes) {
    const index = attribute.indexOf('=')
    if (index < 0) continue
    const key = attribute.slice(0, index).trim().toLowerCase()
    const text = attribute.slice(index + 1).trim()
    const value = key === 'max-age' && /^\d+$/.test(text) ? now + Number(text) * 1000 : key === 'expires' ? Date.parse(text) : NaN
    if (Number.isFinite(value) && value > now) expiry = Math.min(expiry ?? Infinity, value)
  }
  return expiry
}

/** Session cookies from the confirmed poll; the redirect URL carries the same values when headers are unavailable. */
export function parseLoginCookies(setCookies, fallbackUrl, now) {
  const values = {}
  let expiresAt = null
  for (const header of Array.isArray(setCookies) ? setCookies : []) {
    const [pair, ...attributes] = String(header).split(';')
    const index = pair.indexOf('=')
    if (index <= 0) continue
    const name = pair.slice(0, index).trim()
    if (!KEPT.includes(name) || values[name]) continue
    const value = pair.slice(index + 1).trim()
    if (!COOKIE_VALUE.test(value)) throw loginFailed()
    values[name] = value
    if (name === 'SESSDATA') expiresAt = expiryOf(attributes, now)
  }
  if (!values.SESSDATA && typeof fallbackUrl === 'string') {
    let url = null
    try { url = new URL(fallbackUrl) } catch {}
    if (url?.protocol === 'https:' && /(^|\.)(bilibili|biligame)\.com$/.test(url.hostname)) {
      for (const name of KEPT) {
        const raw = url.searchParams.get(name)
        const value = raw ? encodeURIComponent(raw) : ''
        if (value && COOKIE_VALUE.test(value)) values[name] = value
      }
      const expires = Number(url.searchParams.get('Expires'))
      if (Number.isFinite(expires) && expires > 0) expiresAt = expires > 1e9 ? expires * 1000 : now + expires * 1000
    }
  }
  if (!values.SESSDATA || !values.bili_jct || !MID.test(values.DedeUserID || '')) throw loginFailed()
  return { cookies: values, expiresAt: expiresAt && expiresAt > now ? expiresAt : now + DEFAULT_TTL_MS }
}

export function cookieHeader(cookies) {
  return KEPT.filter(name => typeof cookies?.[name] === 'string' && COOKIE_VALUE.test(cookies[name])).map(name => `${name}=${cookies[name]}`).join('; ')
}

function sanitizeBook(record) {
  const payload = record?.kind === 'grant' && record.payload && typeof record.payload === 'object' ? record.payload : {}
  const accounts = {}
  for (const [id, account] of Object.entries(payload.accounts && typeof payload.accounts === 'object' ? payload.accounts : {})) {
    if (ACCOUNT_ID.test(id) && account?.id === id && typeof account.cookies?.SESSDATA === 'string') accounts[id] = account
  }
  const active = {}
  if (typeof payload.active?.bilibili === 'string' && accounts[payload.active.bilibili]) active.bilibili = payload.active.bilibili
  return { version: 1, active, accounts }
}

function statusOf(account, now) {
  return account.status === 'expired' || !(account.expiresAt > now) ? 'expired' : 'ok'
}

export function publicAccount(account, activeId, now) {
  return {
    id: account.id, platform: account.platform, mid: account.mid, name: account.name, face: account.face || '',
    level: account.level ?? null, vip: Boolean(account.vip), active: account.id === activeId,
    status: statusOf(account, now), addedAt: account.addedAt, checkedAt: account.checkedAt, expiresAt: account.expiresAt
  }
}

/** Platform accounts kept in the host credential store; cookies never leave this module except as request headers. */
export function createAccounts({ ctx, fetchImpl = globalThis.fetch, clock = Date.now, logger }) {
  const pending = new Map()

  async function readBook() {
    if (!ctx.credentials?.readRecord) throw new WorkbenchError('The host has no credential store.', 503, 'ACCOUNTS_UNAVAILABLE')
    try { return sanitizeBook(await ctx.credentials.readRecord(RECORD)) }
    catch { throw new WorkbenchError('Saved accounts could not be read.', 503, 'ACCOUNTS_UNAVAILABLE') }
  }

  async function writeBook(mutate) {
    if (!ctx.credentials?.modifyRecord) throw new WorkbenchError('The host has no credential store.', 503, 'ACCOUNTS_UNAVAILABLE')
    let result
    await ctx.credentials.modifyRecord(RECORD, async record => {
      const draft = sanitizeBook(record)
      result = await mutate(draft)
      if (!draft.active.bilibili) {
        const next = Object.values(draft.accounts).find(account => account.platform === 'bilibili')
        if (next) draft.active.bilibili = next.id
      }
      return { kind: 'grant', payload: draft }
    })
    return result
  }

  async function fetchJson(url, { cookie, signal } = {}) {
    const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    let response
    try {
      response = await fetchImpl(url, {
        headers: { 'user-agent': USER_AGENT, referer: 'https://www.bilibili.com/', accept: 'application/json', ...(cookie ? { cookie } : {}) },
        redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout
      })
    } catch (error) {
      if (signal?.aborted) throw error
      throw new WorkbenchError(isAbort(error) ? 'Bilibili did not respond in time.' : 'Bilibili is unreachable.', 502, 'BILIBILI_UNREACHABLE')
    }
    if (!response.ok) throw new WorkbenchError(`Bilibili returned HTTP ${response.status}.`, 502, 'BILIBILI_FAILED')
    try { return { body: await response.json(), headers: response.headers } }
    catch { throw new WorkbenchError('Bilibili returned an unreadable response.', 502, 'BILIBILI_FAILED') }
  }

  /** The signed-in profile, or null when Bilibili no longer accepts these cookies. */
  async function profile(cookies, signal) {
    const { body } = await fetchJson(NAV, { cookie: cookieHeader(cookies), signal })
    if (body?.code === -101 || body?.data?.isLogin === false) return null
    if (body?.code !== 0 || !body.data?.isLogin) throw new WorkbenchError(`Bilibili returned code ${body?.code ?? 'unknown'}.`, 502, 'BILIBILI_FAILED')
    const data = body.data
    return {
      mid: count(data.mid), name: plainText(data.uname, 40) || String(data.mid), face: imageUrl(data.face),
      level: Number.isInteger(data.level_info?.current_level) ? data.level_info.current_level : null, vip: data.vipStatus === 1
    }
  }

  function sweep() {
    const now = clock()
    for (const [id, login] of pending) if (now >= login.expiresAt) pending.delete(id)
    while (pending.size >= MAX_PENDING) pending.delete(pending.keys().next().value)
  }

  async function establish(parsed, refreshToken) {
    const found = await profile(parsed.cookies)
    if (!found || String(found.mid) !== parsed.cookies.DedeUserID) throw loginFailed()
    const now = clock()
    const id = `bilibili-${found.mid}`
    let saved
    await writeBook(draft => {
      saved = {
        id, platform: 'bilibili', ...found, cookies: parsed.cookies,
        refreshToken: typeof refreshToken === 'string' && /^[0-9a-f]{16,128}$/i.test(refreshToken) ? refreshToken : null,
        expiresAt: parsed.expiresAt, addedAt: draft.accounts[id]?.addedAt ?? now, checkedAt: now, status: 'ok'
      }
      draft.accounts[id] = saved
      draft.active.bilibili = id
    })
    logger?.info?.('video-workbench: account signed in; platform=bilibili')
    return publicAccount(saved, id, now)
  }

  async function find(id) {
    if (typeof id !== 'string' || !ACCOUNT_ID.test(id)) throw new WorkbenchError('Invalid account.', 400, 'ACCOUNT_INVALID')
    const book = await readBook()
    if (!book.accounts[id]) throw new WorkbenchError('The account was removed.', 404, 'ACCOUNT_NOT_FOUND')
    return book.accounts[id]
  }

  return {
    async list() {
      const book = await readBook()
      const now = clock()
      return Object.values(book.accounts).sort((left, right) => (left.addedAt || 0) - (right.addedAt || 0))
        .map(account => publicAccount(account, book.active[account.platform], now))
    },
    async startLogin(platform) {
      if (!PLATFORMS.some(item => item.id === platform && item.supported)) throw new WorkbenchError('This platform is not supported yet.', 400, 'PLATFORM_UNSUPPORTED')
      if (!ctx.credentials?.modifyRecord) throw new WorkbenchError('The host has no credential store.', 503, 'ACCOUNTS_UNAVAILABLE')
      sweep()
      const { body } = await fetchJson(`${PASSPORT}/generate?source=main-fe-header`)
      const key = body?.data?.qrcode_key
      let url = null
      try { url = new URL(body?.data?.url) } catch {}
      if (body?.code !== 0 || typeof key !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(key) || !url || url.protocol !== 'https:' ||
        url.hostname !== 'account.bilibili.com' || url.pathname !== '/h5/account-h5/auth/scan-web' || url.href.length > 2048) throw loginFailed()
      const id = randomUUID()
      const login = { id, platform, key, expiresAt: clock() + LOGIN_TTL_MS, polledAt: 0, status: 'waiting', polling: null }
      pending.set(id, login)
      return { id, platform, status: 'waiting', expiresAt: login.expiresAt, qr: qrImage(url.href) }
    },
    async pollLogin(id) {
      const login = typeof id === 'string' ? pending.get(id) : null
      if (!login) throw new WorkbenchError('The login has ended.', 404, 'LOGIN_NOT_FOUND')
      if (clock() >= login.expiresAt) { pending.delete(id); return { status: 'expired' } }
      if (login.polling) return login.polling
      if (clock() - login.polledAt < POLL_GAP_MS) return { status: login.status }
      login.polledAt = clock()
      login.polling = (async () => {
        const { body, headers } = await fetchJson(`${PASSPORT}/poll?qrcode_key=${encodeURIComponent(login.key)}&source=main-fe-header`)
        const code = body?.data?.code
        if (body?.code === 0 && code === 86101) return { status: login.status = 'waiting' }
        if (body?.code === 0 && code === 86090) return { status: login.status = 'scanned' }
        pending.delete(id)
        if (body?.code === 0 && code === 86038) return { status: 'expired' }
        if (body?.code !== 0 || code !== 0) throw loginFailed()
        const parsed = parseLoginCookies(headers.getSetCookie?.() || [], body.data.url, clock())
        return { status: 'done', account: await establish(parsed, body.data.refresh_token) }
      })().finally(() => { login.polling = null })
      return login.polling
    },
    cancelLogin(id) { pending.delete(id) },
    async check(id) {
      const account = await find(id)
      const found = await profile(account.cookies)
      const now = clock()
      let updated
      await writeBook(draft => {
        const target = draft.accounts[id]
        if (!target) return
        target.checkedAt = now
        if (found && String(found.mid) === String(target.mid)) Object.assign(target, found, { status: 'ok' })
        else target.status = 'expired'
        updated = publicAccount(target, draft.active[target.platform], now)
      })
      return updated
    },
    async activate(id) {
      await find(id)
      await writeBook(draft => { if (draft.accounts[id]) draft.active[draft.accounts[id].platform] = id })
    },
    async remove(id) {
      await find(id)
      await writeBook(draft => {
        const platform = draft.accounts[id]?.platform
        delete draft.accounts[id]
        if (platform && draft.active[platform] === id) delete draft.active[platform]
      })
      logger?.info?.('video-workbench: account removed; platform=bilibili')
    },
    async markExpired(id) {
      await writeBook(draft => { if (draft.accounts[id]) draft.accounts[id].status = 'expired' }).catch(() => {})
    },
    /** Request identity for the active account; null means guest. */
    async active(platform = 'bilibili') {
      let book
      try { book = await readBook() }
      catch (error) {
        logger?.warn?.('video-workbench: saved accounts unavailable; code=%s', error?.code || 'UNKNOWN')
        return null
      }
      const account = book.accounts[book.active[platform]]
      if (!account || statusOf(account, clock()) !== 'ok') return null
      return { id: account.id, name: account.name, mid: account.mid, cookies: account.cookies, cookie: cookieHeader(account.cookies), expiresAt: account.expiresAt }
    }
  }
}
