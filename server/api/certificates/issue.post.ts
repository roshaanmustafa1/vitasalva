import { prisma } from '../../lib/db'
import { requireAdmin } from '../../lib/admin'
import { issueForSession } from '../../lib/certificate'
import { sendCertificateLinks } from '../../lib/mail'

/**
 * Admin (x-admin-key): issue certificates for every participant of CONFIRMED bookings of a session.
 * Only once the course has started, unless `force: true`. Idempotent; emails links for newly issued ones.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody<{ sessionId?: unknown, force?: unknown }>(event)
  if (typeof body?.sessionId !== 'string' || !body.sessionId)
    throw createError({ statusCode: 400, statusMessage: 'Invalid session' })
  const session = await prisma.courseSession.findUnique({ where: { id: body.sessionId } })
  if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
  if (session.startsAt > new Date() && body.force !== true)
    throw createError({ statusCode: 409, statusMessage: 'Course has not started yet' })

  const result = await issueForSession(session.id)
  for (const id of result.bookingIds) await sendCertificateLinks(id)
  return { issued: result.issued }
})
