import { prisma } from '../../lib/db'
import { requireUser } from '../../lib/userAuth'

/**
 * Adds a guest booking to the account. Proof of ownership = the booking's private manage token
 * (from the confirmation email). Email matching alone is NOT used, as emails are not verified.
 */
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const b = await readBody<{ token?: unknown }>(event)
  const token = typeof b?.token === 'string' ? b.token.trim() : ''
  const booking = token ? await prisma.booking.findUnique({ where: { token }, select: { id: true, userId: true, deletedAt: true } }) : null
  if (!booking || booking.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (booking.userId && booking.userId !== u.id)
    throw createError({ statusCode: 409, statusMessage: 'Booking already belongs to another account' })
  await prisma.booking.update({ where: { id: booking.id }, data: { userId: u.id } })
  return { ok: true }
})
