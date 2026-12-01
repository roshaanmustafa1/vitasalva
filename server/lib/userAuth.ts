import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { prisma } from './db'

/**
 * Customer account session: signed httpOnly cookie (env USER_SESSION_SECRET, separate from the admin one).
 * Writes also need the header `x-requested-with: vitasalva` (CSRF guard on top of SameSite=Lax).
 */
export const USER_COOKIE = 'vs_user'
const DAYS = 7

const secret = () => {
  const s = process.env.USER_SESSION_SECRET
  if (!s || s.length < 16) throw createError({ statusCode: 503, statusMessage: 'Accounts are not configured' })
  return `${s}:user`
}
const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')
const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function setUserCookie(event: H3Event, userId: string) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + DAYS * 86_400_000 })).toString('base64url')
  setCookie(event, USER_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DAYS * 86_400,
  })
}

/** User id from a valid session cookie, else null (never throws, safe for optional use). */
export function getUserId(event: H3Event): string | null {
  const raw = getCookie(event, USER_COOKIE)
  const s = process.env.USER_SESSION_SECRET
  if (!raw || !s || s.length < 16) return null
  const [payload, sig] = raw.split('.')
  if (!payload || !sig || !safeEq(sig, sign(payload))) return null
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string, exp: number }
    return exp > Date.now() ? sub : null
  } catch {
    return null
  }
}

/** Requires a logged-in user; returns the user record. */
export async function requireUser(event: H3Event) {
  const id = getUserId(event)
  if (!id) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  if (event.method !== 'GET' && getHeader(event, 'x-requested-with') !== 'vitasalva')
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  return user
}
