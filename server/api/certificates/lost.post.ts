import { prisma } from '../../lib/db'
import { sendCertificateLinks } from '../../lib/mail'

/**
 * Lost certificate: if booking reference + contact email match and certificates exist, the links are re-sent
 * to that email. Always answers the same way so it cannot be used to probe for bookings.
 * (No reissue fee is charged - owner to decide whether to introduce one.)
 */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ reference?: unknown, email?: unknown }>(event)
  const reference = typeof body?.reference === 'string' ? body.reference.trim().toUpperCase() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!reference || !email) throw createError({ statusCode: 400, statusMessage: 'Reference and email required' })

  const booking = await prisma.booking.findUnique({ where: { reference }, select: { id: true, contactEmail: true, deletedAt: true } })
  if (booking && !booking.deletedAt && booking.contactEmail.toLowerCase() === email) await sendCertificateLinks(booking.id)
  return { ok: true }
})
