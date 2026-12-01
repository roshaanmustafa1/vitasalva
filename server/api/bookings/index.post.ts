import { prisma } from '../../lib/db'
import { expireUnpaidOnline, newReference } from '../../lib/booking'
import { sendBookingConfirmation } from '../../lib/mail'
import { getUserId } from '../../lib/userAuth'

interface ParticipantInput {
  salutation?: string
  firstName: string
  lastName: string
  dateOfBirth: string
}
interface BookingInput {
  sessionId: string
  type: 'PRIVATE' | 'COMPANY'
  contactEmail: string
  contactPhone?: string
  companyName?: string
  billingStreet?: string
  billingPostcode?: string
  billingCity?: string
  accidentInsurer?: boolean
  discountCode?: string
  /** Phase 2 (optional): chosen payment method. Omitted = legacy behaviour. */
  paymentMethod?: 'ON_SITE' | 'INVOICE' | 'ONLINE'
  locale?: 'de' | 'en'
  /** Phase 3 (optional): insurer billing for company bookings paid by BG / BGW / BGN / Unfallkasse. */
  insurerType?: 'BG' | 'BGW' | 'BGN' | 'UNFALLKASSE' | 'OTHER'
  insurerMemberNumber?: string
  contactSalutation?: string
  contactFirstName?: string
  contactLastName?: string
  participants: ParticipantInput[]
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Creates a guest booking. Seat check + insert run in one serializable transaction (no overbooking). */
export default defineEventHandler(async (event) => {
  const body = await readBody<BookingInput>(event)

  if (!body?.sessionId || !['PRIVATE', 'COMPANY'].includes(body.type))
    throw createError({ statusCode: 400, statusMessage: 'Invalid booking type or session' })
  if (typeof body.sessionId !== 'string' || typeof body.contactEmail !== 'string' || !EMAIL_RE.test(body.contactEmail))
    throw createError({ statusCode: 400, statusMessage: 'Invalid email' })
  const people = Array.isArray(body.participants) ? body.participants : []
  if (!people.length || (body.type === 'PRIVATE' && people.length !== 1) || people.length > 50)
    throw createError({ statusCode: 400, statusMessage: 'Invalid participant count' })
  for (const p of people) {
    if (
      typeof p?.firstName !== 'string' || !p.firstName.trim() ||
      typeof p.lastName !== 'string' || !p.lastName.trim() ||
      (p.salutation != null && typeof p.salutation !== 'string') ||
      typeof p.dateOfBirth !== 'string' || Number.isNaN(Date.parse(p.dateOfBirth))
    )
      throw createError({ statusCode: 400, statusMessage: 'Invalid participant data' })
  }
  for (const f of ['contactPhone', 'companyName', 'billingStreet', 'billingPostcode', 'billingCity', 'discountCode', 'insurerMemberNumber', 'contactSalutation', 'contactFirstName', 'contactLastName'] as const) {
    if (body[f] != null && typeof body[f] !== 'string')
      throw createError({ statusCode: 400, statusMessage: `Invalid ${f}` })
  }
  if (body.insurerType != null && !['BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER'].includes(body.insurerType))
    throw createError({ statusCode: 400, statusMessage: 'Invalid insurer type' })
  if (body.paymentMethod != null && !['ON_SITE', 'INVOICE', 'ONLINE'].includes(body.paymentMethod))
    throw createError({ statusCode: 400, statusMessage: 'Invalid payment method' })
  if (body.paymentMethod === 'INVOICE' && body.type !== 'COMPANY')
    throw createError({ statusCode: 400, statusMessage: 'Invoice is only available for companies' })
  if (body.type === 'COMPANY' && !body.companyName?.trim())
    throw createError({ statusCode: 400, statusMessage: 'Company name required' })

  // Phase 6: attach the booking to the logged-in customer account (guest booking still works).
  const uid = getUserId(event)
  const userId = uid ? (await prisma.user.findUnique({ where: { id: uid }, select: { id: true } }))?.id ?? null : null

  const run = () => prisma.$transaction(
    async (tx) => {
      await expireUnpaidOnline(tx)
      const session = await tx.courseSession.findFirst({
        where: { id: body.sessionId, active: true, startsAt: { gte: new Date() } },
        include: { course: true },
      })
      if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })

      const unit = session.priceCents ?? session.course.priceCents
      if (unit == null)
        throw createError({ statusCode: 400, statusMessage: 'Course is not bookable online' })

      const taken = await tx.participant.count({
        where: { booking: { sessionId: session.id, status: { not: 'CANCELLED' }, deletedAt: null } },
      })
      if (taken + people.length > session.capacity)
        throw createError({ statusCode: 409, statusMessage: 'Not enough seats left' })

      let discount = null
      if (body.discountCode?.trim()) {
        discount = await tx.discountCode.findFirst({
          where: {
            code: body.discountCode.trim(),
            active: true,
            deletedAt: null,
            OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
          },
        })
        if (!discount) throw createError({ statusCode: 400, statusMessage: 'Invalid discount code' })
      }

      const perPerson = Math.max(0, unit - (discount?.amountCents ?? 0))
      return tx.booking.create({
        data: {
          sessionId: session.id,
          type: body.type,
          contactEmail: body.contactEmail.trim(),
          contactPhone: body.contactPhone?.trim() || null,
          companyName: body.companyName?.trim() || null,
          billingStreet: body.billingStreet?.trim() || null,
          billingPostcode: body.billingPostcode?.trim() || null,
          billingCity: body.billingCity?.trim() || null,
          accidentInsurer: !!body.accidentInsurer,
          insurerType: body.accidentInsurer ? (body.insurerType ?? null) : null,
          insurerMemberNumber: body.accidentInsurer ? body.insurerMemberNumber?.trim() || null : null,
          discountCodeId: discount?.id ?? null,
          totalCents: body.accidentInsurer ? 0 : perPerson * people.length,
          userId,
          reference: newReference(),
          locale: body.locale === 'en' ? 'en' : 'de',
          contactSalutation: body.contactSalutation?.trim() || null,
          contactFirstName: body.contactFirstName?.trim() || null,
          contactLastName: body.contactLastName?.trim() || null,
          paymentMethod: body.paymentMethod ?? (body.type === 'COMPANY' ? 'INVOICE' : 'ON_SITE'),
          // Explicit non-online payment choices are confirmed immediately; PayPal bookings wait for capture.
          status: body.paymentMethod && body.paymentMethod !== 'ONLINE' ? 'CONFIRMED' : 'PENDING',
          participants: {
            create: people.map((p) => ({
              salutation: p.salutation ?? null,
              firstName: p.firstName.trim(),
              lastName: p.lastName.trim(),
              dateOfBirth: new Date(p.dateOfBirth),
            })),
          },
        },
        select: { id: true, token: true, reference: true, totalCents: true, status: true },
      })
    },
    { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 },
  )

  // A parallel booking for the last seat makes Postgres abort one serializable
  // transaction (P2034); a transaction that cannot start in time is P2028. Retry once (the pre-check then returns 409 if seats are gone).
  const isConflict = (e: unknown) => ['P2034', 'P2028'].includes((e as { code?: string })?.code ?? '')
  const attempt = async () => {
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
  }
  const booking = await attempt()
  // Confirmation email as soon as the booking is confirmed (PayPal bookings: after capture).
  if (booking.status === 'CONFIRMED') await sendBookingConfirmation(booking.id)
  return booking
})
