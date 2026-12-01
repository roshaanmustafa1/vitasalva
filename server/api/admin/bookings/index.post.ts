import { requireAdmin } from '../../../lib/admin'
import { recordAudit } from '../../../lib/audit'
import { newReference } from '../../../lib/booking'
import { INSURERS, optText, parseEmail, parseParticipant, totalFor } from '../../../lib/bookingInput'
import { sendBookingConfirmation } from '../../../lib/mail'
import { serializable } from '../../../lib/tx'
import { oneOf, optBool, reqStr } from '../../../lib/validate'

/**
 * Admin: create a booking manually. Same rules as the public flow (seat capacity in a serializable
 * transaction, price from session/course, discount, insurer fields). The booking starts CONFIRMED and the
 * customer receives an informational confirmation email (no confirm step, nothing to click to confirm).
 */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const b = await readBody<Record<string, unknown>>(event)
  const bad = (m: string) => createError({ statusCode: 400, statusMessage: m })

  const sessionId = reqStr(b?.sessionId, 'sessionId')
  const type = oneOf(b?.type, ['PRIVATE', 'COMPANY'] as const, 'type')
  const contactEmail = parseEmail(b?.contactEmail)
  const paymentMethod = oneOf(b?.paymentMethod ?? (type === 'COMPANY' ? 'INVOICE' : 'ON_SITE'), ['ON_SITE', 'INVOICE'] as const, 'paymentMethod')
  if (paymentMethod === 'INVOICE' && type !== 'COMPANY') throw bad('Invoice is only available for companies')
  const paymentStatus = oneOf(b?.paymentStatus ?? 'OPEN', ['OPEN', 'PAID'] as const, 'paymentStatus')
  const locale = b?.locale === 'en' ? 'en' : 'de'
  if (!Array.isArray(b?.participants) || !b.participants.length || b.participants.length > 50) throw bad('Invalid participant count')
  if (type === 'PRIVATE' && b.participants.length !== 1) throw bad('Invalid participant count')
  const people = b.participants.map((p) => parseParticipant(p))

  const companyName = optText(b?.companyName, 'companyName') ?? null
  if (type === 'COMPANY' && !companyName) throw bad('Company name required')
  const accidentInsurer = optBool(b?.accidentInsurer, 'accidentInsurer') ?? false
  const insurerType = b?.insurerType == null ? null : oneOf(b.insurerType, INSURERS, 'insurerType')
  const code = optText(b?.discountCode, 'discountCode', 40)

  const booking = await serializable(async (tx) => {
    const session = await tx.courseSession.findFirst({
      where: { id: sessionId, active: true, endsAt: { gte: new Date() } },
      include: { course: true },
    })
    if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
    const unit = session.priceCents ?? session.course.priceCents
    if (unit == null) throw createError({ statusCode: 400, statusMessage: 'Course has no price' })

    const taken = await tx.participant.count({
      where: { booking: { sessionId, status: { not: 'CANCELLED' }, deletedAt: null } },
    })
    if (taken + people.length > session.capacity)
      throw createError({ statusCode: 409, statusMessage: 'Not enough seats left' })

    let discount = null
    if (code) {
      discount = await tx.discountCode.findFirst({
        where: { code, active: true, deletedAt: null, OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }] },
      })
      if (!discount) throw createError({ statusCode: 400, statusMessage: 'Invalid discount code' })
    }

    return tx.booking.create({
      data: {
        sessionId,
        type,
        status: 'CONFIRMED',
        reference: newReference(),
        locale,
        contactEmail,
        contactPhone: optText(b?.contactPhone, 'contactPhone', 60) ?? null,
        contactSalutation: optText(b?.contactSalutation, 'contactSalutation', 20) ?? null,
        contactFirstName: optText(b?.contactFirstName, 'contactFirstName', 100) ?? null,
        contactLastName: optText(b?.contactLastName, 'contactLastName', 100) ?? null,
        companyName,
        billingStreet: optText(b?.billingStreet, 'billingStreet') ?? null,
        billingPostcode: optText(b?.billingPostcode, 'billingPostcode', 20) ?? null,
        billingCity: optText(b?.billingCity, 'billingCity') ?? null,
        accidentInsurer,
        insurerType: accidentInsurer ? insurerType : null,
        insurerMemberNumber: accidentInsurer ? optText(b?.insurerMemberNumber, 'insurerMemberNumber', 60) ?? null : null,
        discountCodeId: discount?.id ?? null,
        totalCents: totalFor(unit, discount?.amountCents ?? 0, people.length, accidentInsurer),
        paymentMethod,
        paymentStatus,
        participants: { create: people.map((p) => ({ salutation: p.salutation, firstName: p.firstName, lastName: p.lastName, dateOfBirth: p.dateOfBirth })) },
      },
      select: { id: true, token: true, reference: true, totalCents: true, status: true },
    })
  }, 'Not enough seats left')

  await recordAudit(adminId, 'BOOKING_CREATED', { bookingId: booking.id, reference: booking.reference, details: `${sessionId} · ${type} · ${paymentMethod}` })
  await sendBookingConfirmation(booking.id)
  return booking
})
