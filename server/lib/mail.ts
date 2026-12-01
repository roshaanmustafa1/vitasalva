import nodemailer, { type Transporter } from 'nodemailer'
import { prisma } from './db'

/**
 * Transactional email via SMTP. Env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS,
 * SMTP_FROM, SITE_URL. Without SMTP_HOST the message is only logged (dev mode).
 */
export const TITLES: Record<string, { de: string, en: string }> = {
  'first-aid': { de: 'Erste-Hilfe-Kurs', en: 'First Aid Course' },
  'fire-safety': { de: 'Brandschutzhelfer-Schulung', en: 'Fire Safety Training' },
  'forklift': { de: 'Gabelstapler (FFZ)', en: 'Forklift (FFZ)' },
  'load-securing': { de: 'Ladungssicherung', en: 'Load Securing' },
  'aerial-work-platform': { de: 'Hubarbeitsbühnen', en: 'Aerial Work Platform' },
  'earthmoving-machinery': { de: 'Erdbaumaschinen', en: 'Earthmoving Machinery' },
  'fall-protection': { de: 'PSA gegen Absturz (PSAgA)', en: 'Personal Fall Protection Equipment' },
}

const TZ = 'Europe/Berlin'

/** Course title for emails/PDFs: own DE/EN title (admin-created or edited) wins, then the built-in copy, then the slug. */
export function courseTitleFor(course: { slug: string, titleDe: string | null, titleEn: string | null }, locale: 'de' | 'en') {
  const own = locale === 'en' ? course.titleEn ?? course.titleDe : course.titleDe ?? course.titleEn
  return own ?? TITLES[course.slug]?.[locale] ?? course.slug
}

export function manageUrl(token: string, locale: string) {
  const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
  return `${base}${locale === 'en' ? '/en' : ''}/buchung/${token}`
}

let transport: Transporter | null = null
function getTransport() {
  if (!process.env.SMTP_HOST) return null
  const port = Number(process.env.SMTP_PORT || 587)
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  })
  return transport
}

/** Sends the booking confirmation. Never throws: a mail failure must not fail the booking. */
export async function sendBookingConfirmation(bookingId: string) {
  try {
    const b = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { participants: true, session: { include: { course: true, location: true } } },
    })
    if (!b) return
    const en = b.locale === 'en'
    const loc = en ? 'en-GB' : 'de-DE'
    const title = courseTitleFor(b.session.course, en ? 'en' : 'de')
    const date = new Intl.DateTimeFormat(loc, { dateStyle: 'full', timeZone: TZ }).format(b.session.startsAt)
    const time = new Intl.DateTimeFormat(loc, { timeStyle: 'short', timeZone: TZ })
    const price = new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }).format(b.totalCents / 100)
    const pay = {
      ON_SITE: en ? 'Pay on site (cash / EC card)' : 'Zahlung vor Ort (bar / EC-Karte)',
      INVOICE: en ? 'Invoice' : 'Rechnung',
      ONLINE: 'PayPal',
    }[b.paymentMethod]
    const link = manageUrl(b.token, b.locale)
    const names = b.participants.map((p) => `${p.firstName} ${p.lastName}`).join(', ')
    const place = `${b.session.location.street}, ${b.session.location.postcode} ${b.session.location.city}`
    const when = `${date}, ${time.format(b.session.startsAt)}–${time.format(b.session.endsAt)}`
    const lines = en
      ? [
          'Thank you for your booking with VITASALVA.',
          '',
          `Booking reference: ${b.reference}`,
          `Course: ${title}`,
          `Date: ${when}`,
          `Location: ${place}`,
          `Participants: ${names}`,
          `Total: ${price} (${pay})`,
          '',
          `Reschedule or cancel (no login needed): ${link}`,
        ]
      : [
          'Vielen Dank für Ihre Buchung bei VITASALVA.',
          '',
          `Buchungsnummer: ${b.reference}`,
          `Kurs: ${title}`,
          `Termin: ${when} Uhr`,
          `Ort: ${place}`,
          `Teilnehmende: ${names}`,
          `Gesamt: ${price} (${pay})`,
          '',
          `Umbuchen oder stornieren (ohne Login): ${link}`,
        ]
    const message = {
      from: process.env.SMTP_FROM || 'VITASALVA <no-reply@localhost>',
      to: b.contactEmail,
      subject: en ? `Booking confirmation ${b.reference}` : `Buchungsbestätigung ${b.reference}`,
      text: lines.join('\n'),
    }
    const t = getTransport()
    if (!t) {
      console.info(`[mail] SMTP_HOST not set - would send to ${b.contactEmail}:\n${message.text}`)
      return
    }
    await t.sendMail(message)
  } catch (err) {
    console.error('[mail] sending booking confirmation failed', err)
  }
}

/** Sends the enquiry notification to the office (OFFICE_EMAIL) and an acknowledgement to the sender. Never throws. */
export async function sendEnquiryMails(enquiryId: string) {
  try {
    const q = await prisma.enquiry.findUnique({ where: { id: enquiryId } })
    if (!q) return
    const en = q.locale === 'en'
    const from = process.env.SMTP_FROM || 'VITASALVA <no-reply@localhost>'
    const details = [
      `Type: ${q.kind}${q.institutionType ? ` / ${q.institutionType}` : ''}${q.insurerType ? ` / ${q.insurerType}` : ''}`,
      `Organisation: ${q.organisation}`,
      `Contact: ${q.contactName} <${q.email}>${q.phone ? `, ${q.phone}` : ''}`,
      `Participants: ${q.participants ?? '-'}`,
      `Course: ${q.courseSlug ?? '-'}`,
      `Location: ${q.location ?? '-'}`,
      `Preferred date: ${q.preferredDate ?? '-'}`,
      '',
      q.message,
    ].join('\n')
    const messages = [
      {
        from,
        to: process.env.OFFICE_EMAIL || process.env.SMTP_FROM || 'office@localhost',
        replyTo: q.email,
        subject: `New ${q.kind} enquiry: ${q.organisation}`,
        text: details,
      },
      {
        from,
        to: q.email,
        subject: en ? 'We received your enquiry' : 'Ihre Anfrage ist bei uns eingegangen',
        text: en
          ? `Thank you for your enquiry. We will get back to you shortly with a proposal.\n\nYour message:\n${q.message}`
          : `Vielen Dank für Ihre Anfrage. Wir melden uns in Kürze mit einem Vorschlag bei Ihnen.\n\nIhre Nachricht:\n${q.message}`,
      },
    ]
    const t = getTransport()
    for (const m of messages) {
      if (!t) console.info(`[mail] SMTP_HOST not set - would send to ${m.to}:\n${m.text}`)
      else await t.sendMail(m)
    }
  } catch (err) {
    console.error('[mail] sending enquiry mails failed', err)
  }
}

/** Emails the certificate verification/download links of a booking to its contact address. Never throws. */
export async function sendCertificateLinks(bookingId: string) {
  try {
    const b = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { participants: { include: { certificate: true } }, session: { include: { course: true } } },
    })
    if (!b) return
    const certs = b.participants.filter((p) => p.certificate)
    if (!certs.length) return
    const en = b.locale === 'en'
    const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '') + (en ? '/en' : '')
    const title = courseTitleFor(b.session.course, en ? 'en' : 'de')
    const lines = certs.map((p) => `${p.firstName} ${p.lastName}: ${base}/zertifikat/${p.certificate!.code}`)
    const text = en
      ? [`Your certificate(s) for "${title}" are ready. Open the link to download the PDF or verify it:`, '', ...lines].join('\n')
      : [`Ihre Teilnahmebescheinigung(en) für „${title}“ liegen bereit. Über den Link können Sie das PDF herunterladen oder die Echtheit prüfen:`, '', ...lines].join('\n')
    const message = {
      from: process.env.SMTP_FROM || 'VITASALVA <no-reply@localhost>',
      to: b.contactEmail,
      subject: en ? 'Your certificate is ready' : 'Ihre Teilnahmebescheinigung',
      text,
    }
    const t = getTransport()
    if (!t) console.info(`[mail] SMTP_HOST not set - would send to ${b.contactEmail}:\n${text}`)
    else await t.sendMail(message)
  } catch (err) {
    console.error('[mail] sending certificate links failed', err)
  }
}
