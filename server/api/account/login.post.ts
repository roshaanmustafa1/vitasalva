import { prisma } from '../../lib/db'
import { hashPassword, verifyPassword } from '../../lib/password'
import { rateLimit } from '../../lib/rateLimit'
import { setUserCookie } from '../../lib/userAuth'

const DUMMY = hashPassword('dummy-password-for-timing')

export default defineEventHandler(async (event) => {
  rateLimit(event, 'user-login', 10, 15 * 60_000)
  const b = await readBody<{ email?: unknown, password?: unknown }>(event)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const password = typeof b?.password === 'string' ? b.password : ''
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY) && !!user
  if (!ok) throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  setUserCookie(event, user.id)
  return { email: user.email, firstName: user.firstName, lastName: user.lastName }
})
