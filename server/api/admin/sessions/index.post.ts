import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optInt, reqDate, reqInt, reqStr } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const b = await readBody<Record<string, unknown>>(event)
  const courseId = reqStr(b?.courseId, 'courseId')
  const locationId = reqStr(b?.locationId, 'locationId')
  const startsAt = reqDate(b?.startsAt, 'startsAt')
  const endsAt = reqDate(b?.endsAt, 'endsAt')
  if (endsAt <= startsAt) throw createError({ statusCode: 400, statusMessage: 'endsAt must be after startsAt' })
  const [course, location] = await Promise.all([
    prisma.course.findUnique({ where: { id: courseId }, select: { id: true } }),
    prisma.location.findUnique({ where: { id: locationId }, select: { id: true } }),
  ])
  if (!course || !location) throw createError({ statusCode: 404, statusMessage: 'Course or location not found' })
  return prisma.courseSession.create({
    data: {
      courseId,
      locationId,
      startsAt,
      endsAt,
      capacity: reqInt(b?.capacity, 'capacity', 1, 500),
      priceCents: optInt(b?.priceCents, 'priceCents', 0, 10_000_000) ?? null,
    },
  })
})
