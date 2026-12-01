import { requireAdmin } from '../../../../lib/admin'
import { recordAudit } from '../../../../lib/audit'
import { prisma } from '../../../../lib/db'
import { serializable } from '../../../../lib/tx'

/** Restores a booking from the Trash. Seats are re-checked (409 if the session is full now). */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  await serializable(async (tx) => {
    const b = await tx.booking.findUnique({
      where: { id },
      include: { participants: { select: { id: true } }, session: true },
    })
    if (!b || !b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found in trash' })
    if (b.status !== 'CANCELLED') {
      const taken = await tx.participant.count({
        where: { booking: { id: { not: id }, sessionId: b.sessionId, status: { not: 'CANCELLED' }, deletedAt: null } },
      })
      if (taken + b.participants.length > b.session.capacity)
        throw createError({ statusCode: 409, statusMessage: 'Not enough seats left to restore this booking' })
    }
    await tx.booking.update({ where: { id }, data: { deletedAt: null } })
  }, 'Conflict, please retry')
  const b = await prisma.booking.findUnique({ where: { id }, select: { reference: true } })
  await recordAudit(adminId, 'BOOKING_RESTORED', { bookingId: id, reference: b?.reference })
  return { restored: true }
})
