import { prisma } from '../lib/db'

/** Active locations with their number of upcoming bookable sessions. */
export default defineEventHandler(async () => {
  const locations = await prisma.location.findMany({
    where: { active: true },
    orderBy: { city: 'asc' },
    include: {
      sessions: { where: { active: true, startsAt: { gte: new Date() } }, select: { id: true } },
    },
  })
  return locations.map((l) => ({
    id: l.id,
    city: l.city,
    street: l.street,
    postcode: l.postcode,
    phone: l.phone,
    upcoming: l.sessions.length,
  }))
})
