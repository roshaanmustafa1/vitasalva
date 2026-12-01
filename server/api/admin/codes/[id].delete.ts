import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Moves a discount code to the Trash (soft delete). It can no longer be used for new bookings. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const c = await prisma.discountCode.findUnique({ where: { id }, select: { deletedAt: true } })
  if (!c) throw createError({ statusCode: 404, statusMessage: 'Code not found' })
  if (!c.deletedAt) await prisma.discountCode.update({ where: { id }, data: { deletedAt: new Date() } })
  return { trashed: true }
})
