import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib'
import { prisma } from './db'
import { courseTitleFor } from './mail'

const TZ = 'Europe/Berlin'

/** Standard PDF fonts only support WinAnsi: fall back to ASCII transliteration for other characters. */
function safe(text: string, font: PDFFont) {
  try {
    font.encodeText(text)
    return text
  } catch {
    return text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\x20-\x7E -ÿ]/g, '?')
  }
}

export async function loadCertificate(code: string) {
  return prisma.certificate.findUnique({
    where: { code },
    include: {
      participant: {
        include: { booking: { include: { session: { include: { course: true, location: true } } } } },
      },
    },
  })
}
export type LoadedCertificate = NonNullable<Awaited<ReturnType<typeof loadCertificate>>>

export function certificateView(c: LoadedCertificate, locale: 'de' | 'en') {
  const s = c.participant.booking.session
  const fmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'long', timeZone: TZ })
  return {
    name: `${c.holderFirstName ?? c.participant.firstName} ${c.holderLastName ?? c.participant.lastName}`,
    courseSlug: s.course.slug,
    courseTitle: courseTitleFor(s.course, locale),
    units: s.course.durationUnits,
    date: fmt.format(s.startsAt),
    city: s.location.city,
    address: `${s.location.street}, ${s.location.postcode} ${s.location.city}`,
    issued: fmt.format(c.issuedAt),
    dob: new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(c.holderDateOfBirth ?? c.participant.dateOfBirth),
  }
}

/** Generates the certificate PDF (A4 portrait). The certificate row is the source of truth, so reissue = regenerate. */
export async function buildCertificatePdf(c: LoadedCertificate) {
  const locale = c.participant.booking.locale === 'en' ? 'en' : 'de'
  const v = certificateView(c, locale)
  const de = locale === 'de'
  const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
  const verifyUrl = `${base}${de ? '' : '/en'}/zertifikat/${c.code}`

  const pdf = await PDFDocument.create()
  pdf.setTitle(de ? 'Teilnahmebescheinigung' : 'Certificate of attendance')
  pdf.setProducer('VITASALVA')
  const page = pdf.addPage([595.28, 841.89])
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const { width } = page.getSize()
  const pine = rgb(0.102, 0.184, 0.122)
  const grey = rgb(0.29, 0.33, 0.37)

  const center = (text: string, y: number, size: number, font: PDFFont, color = pine) => {
    const t = safe(text, font)
    page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color })
  }

  page.drawRectangle({ x: 28, y: 28, width: width - 56, height: 841.89 - 56, borderColor: pine, borderWidth: 2 })
  page.drawRectangle({ x: 36, y: 36, width: width - 72, height: 841.89 - 72, borderColor: pine, borderWidth: 0.5 })

  center('VITASALVA', 760, 26, bold)
  center('Learn to Help', 742, 10, regular, grey)
  center(de ? 'Teilnahmebescheinigung' : 'Certificate of Attendance', 670, 30, bold)

  center(de ? 'Hiermit wird bestätigt, dass' : 'This is to certify that', 610, 12, regular, grey)
  center(v.name, 570, 26, bold)
  center(de ? `geboren am ${v.dob}` : `born on ${v.dob}`, 546, 11, regular, grey)
  center(de ? 'an der Schulung' : 'has attended the training', 505, 12, regular, grey)
  center(v.courseTitle, 470, 22, bold)
  if (v.units) {
    center(de ? `Umfang: ${v.units} Unterrichtseinheiten à 45 Minuten` : `Scope: ${v.units} teaching units of 45 minutes`, 445, 11, regular, grey)
  }
  center(de ? `am ${v.date} in ${v.city}` : `on ${v.date} in ${v.city}`, 415, 13, regular)
  center(de ? 'teilgenommen hat.' : '', 395, 12, regular, grey)

  page.drawLine({ start: { x: 90, y: 250 }, end: { x: 260, y: 250 }, thickness: 0.7, color: pine })
  page.drawText(safe(de ? `Ort, Datum: ${v.city}, ${v.issued}` : `Place, date: ${v.city}, ${v.issued}`, regular), { x: 90, y: 235, size: 9, font: regular, color: grey })
  page.drawLine({ start: { x: 335, y: 250 }, end: { x: 505, y: 250 }, thickness: 0.7, color: pine })
  page.drawText(safe(de ? 'VITASALVA – Schulungsleitung' : 'VITASALVA – Training management', regular), { x: 335, y: 235, size: 9, font: regular, color: grey })

  const auth = process.env.CERT_AUTHORISATION?.trim()
  if (auth) center(auth, 190, 9, regular, grey)
  center(de ? `Bescheinigungsnummer: ${c.code}` : `Certificate no.: ${c.code}`, 150, 9, regular, grey)
  center(de ? `Echtheit prüfen: ${verifyUrl}` : `Verify authenticity: ${verifyUrl}`, 136, 9, regular, grey)
  if (process.env.CERT_DEMO !== 'false') {
    center(de ? 'DEMO – Platzhalter-Muster, keine gültige Bescheinigung' : 'DEMO – placeholder sample, not a valid certificate', 100, 9, bold, rgb(0.63, 0.17, 0.13))
  }
  return pdf.save()
}

/** Issues certificates for all participants of CONFIRMED bookings of a session. Idempotent. */
export async function issueForSession(sessionId: string) {
  const people = await prisma.participant.findMany({
    where: { booking: { sessionId, status: 'CONFIRMED' }, certificate: null },
    select: { id: true, bookingId: true, firstName: true, lastName: true, dateOfBirth: true },
  })
  for (const p of people) {
    await prisma.certificate.create({
      data: { participantId: p.id, holderFirstName: p.firstName, holderLastName: p.lastName, holderDateOfBirth: p.dateOfBirth },
    })
  }
  return { issued: people.length, bookingIds: [...new Set(people.map((p) => p.bookingId))] }
}
