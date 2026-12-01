import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

/**
 * Admin auth: signed httpOnly session cookie (from /api/admin/login) OR the header `x-admin-key`
 * (= env ADMIN_API_KEY, kept for scripts). Cookie-authenticated writes also need the
 * `x-requested-with: vitasalva-admin` header (CSRF guard on top of SameSite=Lax).
 */
export const ADMIN_COOKIE = 'vs_admin'
const SESSION_HOURS = 8

const secret = () => {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s || s.length < 16) throw createError({ statusCode: 503, statusMessage: 'Admin login is not configured' })
  return s
}
const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')
const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function createSessionToken(adminId: string) {
  const payload = Buffer.from(JSON.stringify({ sub: adminId, exp: Date.now() + SESSION_HOURS * 3_600_000 })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function readSession(event: H3Event): string | null {
  const raw = getCookie(event, ADMIN_COOKIE)
  if (!raw || !process.env.ADMIN_SESSION_SECRET) return null
  const [payload, sig] = raw.split('.')
  if (!payload || !sig || !safeEq(sig, sign(payload))) return null
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string, exp: number }
    return exp > Date.now() ? sub : null
  } catch {
    return null
  }
}

export function setAdminCookie(event: H3Event, adminId: string) {
  setCookie(event, ADMIN_COOKIE, createSessionToken(adminId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  })
}

/** Returns the admin id ('key' for API-key access). Throws 401 otherwise. */
export function requireAdmin(event: H3Event): string {
  const key = process.env.ADMIN_API_KEY
  const given = getHeader(event, 'x-admin-key')
  if (key && given && safeEq(given, key)) return 'key'

  const sub = readSession(event)
  if (!sub) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (event.method !== 'GET' && getHeader(event, 'x-requested-with') !== 'vitasalva-admin')
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  return sub
}
