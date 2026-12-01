import { prisma } from '../../../../lib/db'
import { requireAdmin } from '../../../../lib/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const q = await prisma.enquiry.findUnique({ where: { id }, select: { deletedAt: true } })
  if (!q || !q.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Enquiry not found in trash' })
  await prisma.enquiry.update({ where: { id }, data: { deletedAt: null } })
  return { restored: true }
})
