import { prisma } from '../../../../lib/db'
import { requireAdmin } from '../../../../lib/admin'
import { recordAudit } from '../../../../lib/audit'

/**
 * Permanently deletes a booking (+ participants). ONLY for bookings in the Trash. Blocked when it would orphan a
 * certificate or a payment record: issued certificates must be handled first, and paid bookings must be
 * marked refunded (or otherwise settled) first.
 */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await prisma.booking.findUnique({
    where: { id },
    include: { participants: { select: { certificate: { select: { id: true } } } } },
  })
  if (!b) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (!b.deletedAt) throw createError({ statusCode: 409, statusMessage: 'Only bookings in the trash can be deleted permanently' })
  if (b.participants.some((p) => p.certificate))
    throw createError({ statusCode: 409, statusMessage: 'Booking has issued certificates' })
  if (b.paymentStatus === 'PAID')
    throw createError({ statusCode: 409, statusMessage: 'Booking was paid - mark it as refunded first' })
  await prisma.booking.delete({ where: { id } })
  await recordAudit(adminId, 'BOOKING_DELETED', { bookingId: id, reference: b.reference })
  return { deleted: true }
})
