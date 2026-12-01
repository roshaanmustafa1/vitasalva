import { prisma } from '../../lib/db'
import { expireUnpaidOnline } from '../../lib/booking'

/** Upcoming sessions with live seat counts. Optional ?city= and ?course= (slug) filters. */
export default defineEventHandler(async (event) => {
  const { city, course, locationId } = getQuery(event)
  await expireUnpaidOnline()
  const sessions = await prisma.courseSession.findMany({
    where: {
      active: true,
      startsAt: { gte: new Date() },
      course: { active: true, ...(typeof course === 'string' ? { slug: course } : {}) },
      location: {
        active: true,
        ...(typeof city === 'string' ? { city } : {}),
        ...(typeof locationId === 'string' ? { id: locationId } : {}),
      },
    },
    include: {
      course: true,
      location: true,
      bookings: {
        where: { status: { not: 'CANCELLED' }, deletedAt: null },
        select: { _count: { select: { participants: true } } },
      },
    },
    orderBy: { startsAt: 'asc' },
  })

  return sessions.map((s) => {
    const taken = s.bookings.reduce((n, b) => n + b._count.participants, 0)
    return {
      id: s.id,
      courseSlug: s.course.slug,
      locationId: s.location.id,
      city: s.location.city,
      street: s.location.street,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      priceCents: s.priceCents ?? s.course.priceCents,
      capacity: s.capacity,
      spotsLeft: Math.max(0, s.capacity - taken),
    }
  })
})
