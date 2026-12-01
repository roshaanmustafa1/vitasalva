import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** All sessions (past and future, active or not) with seats taken. ?upcoming=1 limits to future ones. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { upcoming } = getQuery(event)
  const rows = await prisma.courseSession.findMany({
    where: upcoming === '1' ? { startsAt: { gte: new Date() } } : {},
    orderBy: { startsAt: 'asc' },
    include: {
      course: { select: { slug: true } },
      location: { select: { city: true } },
      bookings: { where: { status: { not: 'CANCELLED' }, deletedAt: null }, select: { _count: { select: { participants: true } } } },
    },
  })
  return rows.map((s) => {
    const taken = s.bookings.reduce((n, b) => n + b._count.participants, 0)
    return {
      id: s.id,
      courseId: s.courseId,
      courseSlug: s.course.slug,
      locationId: s.locationId,
      city: s.location.city,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      capacity: s.capacity,
      priceCents: s.priceCents,
      active: s.active,
      taken,
      spotsLeft: Math.max(0, s.capacity - taken),
    }
  })
})
