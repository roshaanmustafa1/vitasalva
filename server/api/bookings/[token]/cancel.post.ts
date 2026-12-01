import { prisma } from '../../../lib/db'
import { canChange } from '../../../lib/booking'

/** Cancels a booking via its token link. Online payments are NOT refunded automatically (manual refund by the owner). */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const b = await prisma.booking.findUnique({ where: { token }, include: { session: true } })
  if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (b.status === 'CANCELLED') return { status: 'CANCELLED' }
  if (!canChange(b.session.startsAt))
    throw createError({ statusCode: 409, statusMessage: 'Cancellation deadline has passed' })
  await prisma.booking.update({ where: { id: b.id }, data: { status: 'CANCELLED' } })
  return { status: 'CANCELLED' }
})
