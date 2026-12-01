import { prisma } from '../../../lib/db'
import { canChange, expireUnpaidOnline } from '../../../lib/booking'

/** Booking details for the token link (no login). The token is the credential. */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  await expireUnpaidOnline()
  const b = await prisma.booking.findUnique({
    where: { token },
    include: { participants: true, session: { include: { course: true, location: true } } },
  })
  if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  return {
    reference: b.reference,
    status: b.status,
    type: b.type,
    paymentMethod: b.paymentMethod,
    paymentStatus: b.paymentStatus,
    totalCents: b.totalCents,
    participants: b.participants.map((p) => ({ firstName: p.firstName, lastName: p.lastName })),
    session: {
      id: b.session.id,
      courseSlug: b.session.course.slug,
      city: b.session.location.city,
      street: b.session.location.street,
      postcode: b.session.location.postcode,
      startsAt: b.session.startsAt,
      endsAt: b.session.endsAt,
    },
    canChange: b.status !== 'CANCELLED' && canChange(b.session.startsAt),
  }
})
