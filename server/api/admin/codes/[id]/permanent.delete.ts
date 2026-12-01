import { prisma } from '../../../../lib/db'
import { requireAdmin } from '../../../../lib/admin'

/** Permanently deletes a code. ONLY from the Trash, and blocked when the code was ever used in a booking. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const c = await prisma.discountCode.findUnique({ where: { id }, include: { _count: { select: { bookings: true } } } })
  if (!c) throw createError({ statusCode: 404, statusMessage: 'Code not found' })
  if (!c.deletedAt) throw createError({ statusCode: 409, statusMessage: 'Only items in the trash can be deleted permanently' })
  if (c._count.bookings > 0) throw createError({ statusCode: 409, statusMessage: 'Code was used in bookings' })
  await prisma.discountCode.delete({ where: { id } })
  return { deleted: true }
})
