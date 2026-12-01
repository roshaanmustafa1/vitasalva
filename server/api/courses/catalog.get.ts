import { prisma } from '../../lib/db'

/** All active course families (bookable online or by agreement), incl. optional own DE/EN titles and blurbs. */
export default defineEventHandler(async () => {
  return prisma.course.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      slug: true, bookable: true, durationUnits: true, priceCents: true,
      titleDe: true, titleEn: true, blurbDe: true, blurbEn: true,
    },
  })
})
