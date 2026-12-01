import { prisma } from '../../lib/db'
import { requireAdmin } from '../../lib/admin'

export default defineEventHandler(async (event) => {
  const id = requireAdmin(event)
  if (id === 'key') return { email: 'api-key' }
  const admin = await prisma.adminUser.findUnique({ where: { id }, select: { email: true } })
  if (!admin) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  return admin
})
