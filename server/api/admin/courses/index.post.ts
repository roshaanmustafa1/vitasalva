import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optBool, optInt, optStr, reqStr } from '../../../lib/validate'

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * Admin: create a new course type. The course stores its own DE and EN title (and optional blurbs), so it renders
 * correctly in both languages without touching the locale files. The price may stay empty (= by agreement).
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const b = await readBody<Record<string, unknown>>(event)
  const slug = reqStr(b?.slug, 'slug', 60).toLowerCase()
  if (!SLUG_RE.test(slug)) throw createError({ statusCode: 400, statusMessage: 'Invalid slug' })
  if (await prisma.course.findUnique({ where: { slug }, select: { id: true } }))
    throw createError({ statusCode: 409, statusMessage: 'Course slug already exists' })

  const last = await prisma.course.aggregate({ _max: { sortOrder: true } })
  return prisma.course.create({
    data: {
      slug,
      titleDe: reqStr(b?.titleDe, 'titleDe'),
      titleEn: reqStr(b?.titleEn, 'titleEn'),
      blurbDe: optStr(b?.blurbDe, 'blurbDe', 500) ?? null,
      blurbEn: optStr(b?.blurbEn, 'blurbEn', 500) ?? null,
      priceCents: optInt(b?.priceCents, 'priceCents', 0, 10_000_000) ?? null,
      durationUnits: optInt(b?.durationUnits, 'durationUnits', 1, 200) ?? null,
      bookable: optBool(b?.bookable, 'bookable') ?? true,
      active: optBool(b?.active, 'active') ?? true,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
    },
  })
})
