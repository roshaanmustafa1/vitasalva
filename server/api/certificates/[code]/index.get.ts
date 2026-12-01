import { certificateView, loadCertificate } from '../../../lib/certificate'

/** Public verification: confirms a certificate code exists and returns its non-sensitive facts (no DOB). */
export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code') ?? ''
  const c = await loadCertificate(code)
  if (!c) throw createError({ statusCode: 404, statusMessage: 'Certificate not found' })
  const locale = c.participant.booking.locale === 'en' ? 'en' : 'de'
  const v = certificateView(c, locale)
  return {
    valid: true,
    name: v.name,
    courseSlug: v.courseSlug,
    date: c.participant.booking.session.startsAt,
    city: v.city,
    issuedAt: c.issuedAt,
  }
})
