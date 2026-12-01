import { prisma } from '../../../lib/db'
import { canChange } from '../../../lib/booking'

/** Moves a booking to another session of the same course (serializable, seat-checked). */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const body = await readBody<{ sessionId?: unknown }>(event)
  if (typeof body?.sessionId !== 'string' || !body.sessionId)
    throw createError({ statusCode: 400, statusMessage: 'Invalid session' })
  const sessionId = body.sessionId

  const run = () =>
    prisma.$transaction(
      async (tx) => {
        const b = await tx.booking.findUnique({
          where: { token },
          include: { session: true, participants: { select: { id: true } } },
        })
        if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
        if (b.status === 'CANCELLED')
          throw createError({ statusCode: 409, statusMessage: 'Booking is cancelled' })
        if (!canChange(b.session.startsAt))
          throw createError({ statusCode: 409, statusMessage: 'Change deadline has passed' })
        if (sessionId === b.sessionId) return { sessionId }

        const target = await tx.courseSession.findFirst({
          where: { id: sessionId, active: true, startsAt: { gte: new Date() }, courseId: b.session.courseId },
        })
        if (!target) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
        const taken = await tx.participant.count({
          where: { booking: { sessionId: target.id, status: { not: 'CANCELLED' }, deletedAt: null } },
        })
        if (taken + b.participants.length > target.capacity)
          throw createError({ statusCode: 409, statusMessage: 'Not enough seats left' })

        await tx.booking.update({ where: { id: b.id }, data: { sessionId: target.id } })
        return { sessionId: target.id }
      },
      { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 },
    )

  const isConflict = (e: unknown) => ['P2034', 'P2028'].includes((e as { code?: string })?.code ?? '')
  try {
    return await run()
  } catch (e) {
    if (!isConflict(e)) throw e
  }
  try {
    return await run()
  } catch (e) {
    if (isConflict(e)) throw createError({ statusCode: 409, statusMessage: 'Not enough seats left' })
    throw e
  }
})
