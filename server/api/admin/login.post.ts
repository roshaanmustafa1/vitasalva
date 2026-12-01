import { prisma } from '../../lib/db'
import { setAdminCookie } from '../../lib/admin'
import { hashPassword, verifyPassword } from '../../lib/password'

const attempts = new Map<string, { n: number, until: number }>()
const MAX = 5
const WINDOW_MS = 15 * 60_000
// Rate limiting is only enforced in production (NODE_ENV=production); it is off during local development.
const enforce = () => process.env.NODE_ENV === 'production'
const DUMMY = hashPassword('dummy-password-for-timing')

/** Admin login. Rate limited per IP (in-memory, resets on restart). */
export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: false }) ?? 'unknown'
  const now = Date.now()
  const rec = attempts.get(ip)
  if (enforce() && rec && rec.until > now && rec.n >= MAX)
    throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Try again later.' })

  const body = await readBody<{ email?: unknown, password?: unknown }>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const admin = email ? await prisma.adminUser.findUnique({ where: { email } }) : null
  const ok = verifyPassword(password, admin?.passwordHash ?? DUMMY) && !!admin

  if (!ok) {
    if (!enforce()) throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
    const fresh = !rec || rec.until <= now
    attempts.set(ip, { n: fresh ? 1 : rec.n + 1, until: fresh ? now + WINDOW_MS : rec.until })
    throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }
  attempts.delete(ip)
  setAdminCookie(event, admin.id)
  return { email: admin.email }
})
