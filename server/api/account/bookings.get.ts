import { prisma } from '../../lib/db'
import { canChange } from '../../lib/booking'
import { requireUser } from '../../lib/userAuth'

/** The logged-in customer's bookings with certificate codes. `token` opens the existing manage page. */
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const rows = await prisma.booking.findMany({
    where: { userId: u.id, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    include: {
      participants: { select: { firstName: true, lastName: true, certificate: { select: { code: true } } } },
      session: { include: { course: { select: { slug: true } }, location: { select: { city: true } } } },
    },
  })
  return rows.map((b) => ({
    token: b.token,
    reference: b.reference,
    status: b.status,
    paymentStatus: b.paymentStatus,
    totalCents: b.totalCents,
    courseSlug: b.session.course.slug,
    city: b.session.location.city,
    startsAt: b.session.startsAt,
    canChange: b.status !== 'CANCELLED' && canChange(b.session.startsAt),
    participants: b.participants.map((p) => ({ name: `${p.firstName} ${p.lastName}`, certificate: p.certificate?.code ?? null })),
  }))
})
