import { prisma } from '../../../lib/db'

/** Certificates of a booking (for the manage page). The booking token is the credential. */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const b = await prisma.booking.findUnique({
    where: { token },
    include: { participants: { include: { certificate: true } } },
  })
  if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  return b.participants.map((p) => ({
    name: `${p.firstName} ${p.lastName}`,
    code: p.certificate?.code ?? null,
  }))
})
