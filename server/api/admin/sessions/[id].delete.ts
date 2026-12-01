import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Deletes a session without bookings; one with bookings must be cancelled/deactivated instead. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const s = await prisma.courseSession.findUnique({ where: { id }, include: { _count: { select: { bookings: true } } } })
  if (!s) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
  if (s._count.bookings > 0)
    throw createError({ statusCode: 409, statusMessage: 'Session has bookings - deactivate it instead' })
  await prisma.courseSession.delete({ where: { id } })
  return { deleted: true }
})
