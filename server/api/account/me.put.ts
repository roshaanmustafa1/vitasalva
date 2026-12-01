import { prisma } from '../../lib/db'
import { hashPassword, verifyPassword } from '../../lib/password'
import { requireUser } from '../../lib/userAuth'
import { reqStr } from '../../lib/validate'

/** Profile update: names, and optionally a new password (requires the current one). */
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const b = await readBody<Record<string, unknown>>(event)
  const data: { firstName?: string, lastName?: string, passwordHash?: string } = {}
  if (b?.firstName !== undefined) data.firstName = reqStr(b.firstName, 'firstName', 100)
  if (b?.lastName !== undefined) data.lastName = reqStr(b.lastName, 'lastName', 100)
  if (b?.newPassword !== undefined) {
    const np = typeof b.newPassword === 'string' ? b.newPassword : ''
    const cur = typeof b.currentPassword === 'string' ? b.currentPassword : ''
    if (np.length < 10 || np.length > 200)
      throw createError({ statusCode: 400, statusMessage: 'Password must be at least 10 characters' })
    if (!verifyPassword(cur, u.passwordHash))
      throw createError({ statusCode: 403, statusMessage: 'Current password is wrong' })
    data.passwordHash = hashPassword(np)
  }
  const r = await prisma.user.update({ where: { id: u.id }, data })
  return { email: r.email, firstName: r.firstName, lastName: r.lastName }
})
