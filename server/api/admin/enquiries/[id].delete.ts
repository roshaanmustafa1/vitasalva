import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Moves an enquiry to the Trash (soft delete). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const q = await prisma.enquiry.findUnique({ where: { id }, select: { deletedAt: true } })
  if (!q) throw createError({ statusCode: 404, statusMessage: 'Enquiry not found' })
  if (!q.deletedAt) await prisma.enquiry.update({ where: { id }, data: { deletedAt: new Date() } })
  return { trashed: true }
})
