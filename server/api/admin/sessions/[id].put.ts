import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optBool, optDate, optInt, reqInt } from '../../../lib/validate'

/** Edit a session. Capacity can never drop below the seats already booked (no overbooking). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  const startsAt = optDate(b?.startsAt, 'startsAt')
  const endsAt = optDate(b?.endsAt, 'endsAt')
  const priceCents = optInt(b?.priceCents, 'priceCents', 0, 10_000_000)
  const active = optBool(b?.active, 'active')
  const capacity = b?.capacity === undefined ? undefined : reqInt(b.capacity, 'capacity', 1, 500)

  const run = () =>
    prisma.$transaction(
      async (tx) => {
        const s = await tx.courseSession.findUnique({ where: { id } })
        if (!s) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
        const newStart = startsAt ?? s.startsAt
        const newEnd = endsAt ?? s.endsAt
        if (newEnd <= newStart) throw createError({ statusCode: 400, statusMessage: 'endsAt must be after startsAt' })
        if (capacity !== undefined) {
          const taken = await tx.participant.count({
            where: { booking: { sessionId: id, status: { not: 'CANCELLED' }, deletedAt: null } },
          })
          if (capacity < taken)
            throw createError({ statusCode: 409, statusMessage: `Capacity cannot be below booked seats (${taken})` })
        }
        return tx.courseSession.update({
          where: { id },
          data: {
            ...(startsAt ? { startsAt } : {}),
            ...(endsAt ? { endsAt } : {}),
            ...(capacity !== undefined ? { capacity } : {}),
            ...(priceCents !== undefined ? { priceCents } : {}),
            ...(active !== undefined ? { active } : {}),
          },
        })
      },
      { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 },
    )
  try {
    return await run()
  } catch (e) {
    if (['P2034', 'P2028'].includes((e as { code?: string })?.code ?? ''))
      throw createError({ statusCode: 409, statusMessage: 'Conflict, please retry' })
    throw e
  }
})
