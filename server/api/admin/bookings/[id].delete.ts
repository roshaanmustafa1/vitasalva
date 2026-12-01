import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { recordAudit } from '../../../lib/audit'

/** Moves a booking to the Trash (soft delete). It disappears from the main list and frees its seats. */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await prisma.booking.findUnique({ where: { id }, select: { deletedAt: true, reference: true } })
  if (!b) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (!b.deletedAt) {
    await prisma.booking.update({ where: { id }, data: { deletedAt: new Date() } })
    await recordAudit(adminId, 'BOOKING_TRASHED', { bookingId: id, reference: b.reference })
  }
  return { trashed: true }
})
