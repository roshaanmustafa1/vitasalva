import { prisma } from '../../lib/db'
import { hashPassword } from '../../lib/password'
import { rateLimit } from '../../lib/rateLimit'
import { reqStr } from '../../lib/validate'
import { setUserCookie } from '../../lib/userAuth'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async (event) => {
  rateLimit(event, 'register', 10, 60 * 60_000)
  const b = await readBody<Record<string, unknown>>(event)
  const email = reqStr(b?.email, 'email').toLowerCase()
  if (!EMAIL_RE.test(email)) throw createError({ statusCode: 400, statusMessage: 'Invalid email' })
  const password = typeof b?.password === 'string' ? b.password : ''
  if (password.length < 10 || password.length > 200)
    throw createError({ statusCode: 400, statusMessage: 'Password must be at least 10 characters' })
  const firstName = reqStr(b?.firstName, 'firstName', 100)
  const lastName = reqStr(b?.lastName, 'lastName', 100)
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } }))
    throw createError({ statusCode: 409, statusMessage: 'Email already registered' })
  const user = await prisma.user.create({ data: { email, passwordHash: hashPassword(password), firstName, lastName } })
  setUserCookie(event, user.id)
  return { email: user.email, firstName, lastName }
})
