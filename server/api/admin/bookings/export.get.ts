import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { courseTitleFor } from '../../../lib/mail'

/**
 * CSV export of the (filtered) bookings: same filters as the list (?q=, ?status=, ?sessionId=) and ?lang=de|en for
 * headers and course titles. UTF-8 with BOM (Excel). Cells starting with = + - @ are prefixed to block CSV formula injection.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { sessionId, status, q, lang } = getQuery(event)
  const en = lang === 'en'
  const term = typeof q === 'string' ? q.trim() : ''
  const rows = await prisma.booking.findMany({
    where: {
      deletedAt: null,
      ...(typeof sessionId === 'string' && sessionId ? { sessionId } : {}),
      ...(status === 'PENDING' || status === 'CONFIRMED' || status === 'CANCELLED' ? { status } : {}),
      ...(term
        ? {
            OR: [
              { reference: { contains: term, mode: 'insensitive' as const } },
              { contactEmail: { contains: term, mode: 'insensitive' as const } },
              { companyName: { contains: term, mode: 'insensitive' as const } },
              { participants: { some: { OR: [{ firstName: { contains: term, mode: 'insensitive' as const } }, { lastName: { contains: term, mode: 'insensitive' as const } }] } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 5000,
    include: {
      participants: { select: { firstName: true, lastName: true } },
      session: { include: { course: true, location: { select: { city: true } } } },
    },
  })

  const cell = (v: unknown) => {
    let s = v == null ? '' : String(v)
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const date = (d: Date) => new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(d)
  const money = (c: number) => (c / 100).toFixed(2).replace('.', en ? '.' : ',')
  const head = en
    ? ['Reference', 'Status', 'Type', 'Created', 'Course', 'City', 'Session start', 'Participants', 'Email', 'Phone', 'Company', 'Payment method', 'Payment status', 'Total EUR', 'Insurer', 'Membership no.']
    : ['Nummer', 'Status', 'Art', 'Erstellt', 'Schulung', 'Ort', 'Termin', 'Teilnehmende', 'E-Mail', 'Telefon', 'Firma', 'Zahlungsart', 'Zahlungsstatus', 'Gesamt EUR', 'Versicherungsträger', 'Mitgliedsnr.']
  const lines = [head.map(cell).join(';')]
  for (const b of rows) {
    lines.push([
      b.reference, b.status, b.type, date(b.createdAt), courseTitleFor(b.session.course, en ? 'en' : 'de'), b.session.location.city, date(b.session.startsAt),
      b.participants.map((p) => p.firstName + ' ' + p.lastName).join(' / '), b.contactEmail, b.contactPhone, b.companyName,
      b.paymentMethod, b.paymentStatus, money(b.totalCents), b.accidentInsurer ? b.insurerType : '', b.accidentInsurer ? b.insurerMemberNumber : '',
    ].map(cell).join(';'))
  }
  setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
  setHeader(event, 'Content-Disposition', 'attachment; filename="vitasalva-bookings-' + new Date().toISOString().slice(0, 10) + '.csv"')
  setHeader(event, 'Cache-Control', 'private, no-store')
  return '\ufeff' + lines.join('\r\n') + '\r\n'
})
