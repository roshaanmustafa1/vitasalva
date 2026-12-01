/**
 * DEMO seed data only. Prices, locations and dates are placeholders and must be
 * replaced with owner-confirmed business data before launch (plan Phase 0).
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // DEMO: price intentionally unset (null) until the owner confirms it.
  const course = await prisma.course.upsert({
    where: { slug: 'first-aid' },
    update: {},
    create: { slug: 'first-aid', priceCents: null, durationUnits: 9 },
  })
  const location = await prisma.location.upsert({
    where: { id: 'demo-krefeld' },
    update: {},
    create: { id: 'demo-krefeld', city: 'Krefeld', street: 'DEMO Strasse 1', postcode: '47798' },
  })
  await prisma.courseSession.upsert({
    where: { id: 'demo-session-1' },
    update: {},
    create: {
      id: 'demo-session-1',
      courseId: course.id,
      locationId: location.id,
      startsAt: new Date('2026-12-12T08:30:00Z'),
      endsAt: new Date('2026-12-12T16:00:00Z'),
      capacity: 20,
    },
  })
}

main().finally(() => prisma.$disconnect())
