/**
 * DEMO seed data only. Prices, locations, addresses and dates are PLACEHOLDERS
 * and must be replaced with owner-confirmed business data before launch
 * (plan Phase 0). Nothing here is a confirmed VITASALVA fact.
 *
 * - First aid: EUR 55 placeholder (orientation only). Driving-student voucher
 *   code DEMO-FAHRSCHULE takes EUR 15 off (=> EUR 40).
 * - The six other course families exist as catalogue entries only (bookable =
 *   false, no price): price by agreement / enquiry, no online booking.
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const COURSES = [
  { slug: 'first-aid', priceCents: 5500, durationUnits: 9, bookable: true, sortOrder: 1 },
  { slug: 'fire-safety', priceCents: null, durationUnits: null, bookable: false, sortOrder: 2 },
  { slug: 'forklift', priceCents: null, durationUnits: null, bookable: false, sortOrder: 3 },
  { slug: 'load-securing', priceCents: null, durationUnits: null, bookable: false, sortOrder: 4 },
  { slug: 'aerial-work-platform', priceCents: null, durationUnits: null, bookable: false, sortOrder: 5 },
  { slug: 'earthmoving-machinery', priceCents: null, durationUnits: null, bookable: false, sortOrder: 6 },
  { slug: 'fall-protection', priceCents: null, durationUnits: null, bookable: false, sortOrder: 7 },
]

const LOCATIONS = [
  { id: 'demo-krefeld', city: 'Krefeld', postcode: '47798' },
  { id: 'demo-duesseldorf', city: 'Düsseldorf', postcode: '40213' },
  { id: 'demo-koeln', city: 'Köln', postcode: '50667' },
  { id: 'demo-essen', city: 'Essen', postcode: '45127' },
  { id: 'demo-duisburg', city: 'Duisburg', postcode: '47051' },
  { id: 'demo-dortmund', city: 'Dortmund', postcode: '44135' },
]

/** 07:30-15:00 UTC = 08:30-16:00 Europe/Berlin (winter time; all seeded dates are before the March DST change). */
function sessionTimes(isoDate: string) {
  return {
    startsAt: new Date(`${isoDate}T07:30:00Z`),
    endsAt: new Date(`${isoDate}T15:00:00Z`),
  }
}

async function main() {
  for (const c of COURSES) {
    await prisma.course.upsert({ where: { slug: c.slug }, update: c, create: c })
  }
  const firstAid = await prisma.course.findUniqueOrThrow({ where: { slug: 'first-aid' } })

  for (const l of LOCATIONS) {
    const data = { city: l.city, postcode: l.postcode, street: 'DEMO Straße 1' }
    await prisma.location.upsert({ where: { id: l.id }, update: data, create: { id: l.id, ...data } })
  }

  // Phase 1 demo session (kept, id stable) - normalised to the same times.
  await prisma.courseSession.upsert({
    where: { id: 'demo-session-1' },
    update: sessionTimes('2026-12-12'),
    create: { id: 'demo-session-1', courseId: firstAid.id, locationId: 'demo-krefeld', capacity: 20, ...sessionTimes('2026-12-12') },
  })

  // Saturdays: Dec 2026 - Mar 2027, staggered per city.
  const saturdays = ['2026-12-19', '2027-01-09', '2027-01-23', '2027-02-06', '2027-02-20', '2027-03-06', '2027-03-20']
  for (const [li, l] of LOCATIONS.entries()) {
    for (const [di, date] of saturdays.entries()) {
      if ((li + di) % 2 === 1) continue
      const id = `demo-s-${l.id.replace('demo-', '')}-${date}`
      await prisma.courseSession.upsert({
        where: { id },
        update: {},
        create: { id, courseId: firstAid.id, locationId: l.id, capacity: 20, ...sessionTimes(date) },
      })
    }
  }

  // Small session for sold-out / overbooking checks.
  await prisma.courseSession.upsert({
    where: { id: 'demo-session-small' },
    update: {},
    create: { id: 'demo-session-small', courseId: firstAid.id, locationId: 'demo-krefeld', capacity: 2, ...sessionTimes('2026-12-14') },
  })

  await prisma.discountCode.upsert({
    where: { code: 'DEMO-FAHRSCHULE' },
    update: {},
    create: { code: 'DEMO-FAHRSCHULE', amountCents: 1500 },
  })
}

main().finally(() => prisma.$disconnect())
