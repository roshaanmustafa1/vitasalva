import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optBool, optInt, optStr } from '../../../lib/validate'

/**
 * Edit a course: default price (cents, null = by agreement), duration, bookable/active and the optional own
 * DE/EN titles and blurbs (own texts win over the i18n copy; empty = fall back to i18n).
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  const exists = await prisma.course.findUnique({ where: { id }, select: { id: true } })
  if (!exists) throw createError({ statusCode: 404, statusMessage: 'Course not found' })
  const priceCents = optInt(b?.priceCents, 'priceCents', 0, 10_000_000)
  const durationUnits = optInt(b?.durationUnits, 'durationUnits', 1, 200)
  const bookable = optBool(b?.bookable, 'bookable')
  const active = optBool(b?.active, 'active')
  const titleDe = optStr(b?.titleDe, 'titleDe')
  const titleEn = optStr(b?.titleEn, 'titleEn')
  const blurbDe = optStr(b?.blurbDe, 'blurbDe', 500)
  const blurbEn = optStr(b?.blurbEn, 'blurbEn', 500)
  return prisma.course.update({
    where: { id },
    data: {
      ...(priceCents !== undefined ? { priceCents } : {}),
      ...(durationUnits !== undefined ? { durationUnits } : {}),
      ...(bookable !== undefined ? { bookable } : {}),
      ...(active !== undefined ? { active } : {}),
      ...(titleDe !== undefined ? { titleDe } : {}),
      ...(titleEn !== undefined ? { titleEn } : {}),
      ...(blurbDe !== undefined ? { blurbDe } : {}),
      ...(blurbEn !== undefined ? { blurbEn } : {}),
    },
  })
})
