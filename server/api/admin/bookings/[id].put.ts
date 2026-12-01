import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { recordAudit } from '../../../lib/audit'
import { INSURERS, optText, parseEmail, parseParticipant, totalFor } from '../../../lib/bookingInput'
import { sendBookingConfirmation } from '../../../lib/mail'
import { serializable } from '../../../lib/tx'
import { oneOf, optBool, reqStr } from '../../../lib/validate'

/**
 * Edit a booking: status / payment status (as before) plus contact data, company data, participant
 * corrections (name / date of birth of EXISTING participants) and moving the booking to another session.
 * Moving re-checks capacity on the target session (409) and re-prices the booking. Issued certificates keep
 * their original holder (snapshot) and a booking with certificates cannot be moved.
 * A trashed booking can only have its payment status changed (needed to settle a PAID booking before permanent delete).
 * Re-activating a cancelled booking re-checks the seats, so capacity can never be exceeded.
 */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  const bad = (m: string) => createError({ statusCode: 400, statusMessage: m })

  const status = b?.status === undefined ? undefined : oneOf(b.status, ['PENDING', 'CONFIRMED', 'CANCELLED'] as const, 'status')
  const paymentStatus = b?.paymentStatus === undefined ? undefined : oneOf(b.paymentStatus, ['OPEN', 'PAID', 'REFUNDED'] as const, 'paymentStatus')
  const contactEmail = b?.contactEmail === undefined ? undefined : parseEmail(b.contactEmail)
  const contactPhone = optText(b?.contactPhone, 'contactPhone', 60)
  const companyName = optText(b?.companyName, 'companyName')
  const billingStreet = optText(b?.billingStreet, 'billingStreet')
  const billingPostcode = optText(b?.billingPostcode, 'billingPostcode', 20)
  const billingCity = optText(b?.billingCity, 'billingCity')
  const accidentInsurer = optBool(b?.accidentInsurer, 'accidentInsurer')
  const insurerType = b?.insurerType === undefined ? undefined : b.insurerType === null ? null : oneOf(b.insurerType, INSURERS, 'insurerType')
  const insurerMemberNumber = optText(b?.insurerMemberNumber, 'insurerMemberNumber', 60)
  const sessionId = b?.sessionId === undefined ? undefined : reqStr(b.sessionId, 'sessionId')
  const people = b?.participants === undefined
    ? undefined
    : Array.isArray(b.participants) && b.participants.length ? b.participants.map((p) => parseParticipant(p, true)) : (() => { throw bad('Invalid participants') })()

  const provided = [status, paymentStatus, contactEmail, contactPhone, companyName, billingStreet, billingPostcode, billingCity, accidentInsurer, insurerType, insurerMemberNumber, sessionId, people]
  if (provided.every((v) => v === undefined)) throw bad('Nothing to update')

  // A booking in the Trash may only get its payment status settled (e.g. PAID -> REFUNDED before permanent delete).
  const onlyPaymentStatus = paymentStatus !== undefined && provided.every((v, i) => i === 1 || v === undefined)

  const { updated, becameConfirmed, oldStatus, oldPayment, oldSessionId, reference } = await serializable(async (tx) => {
    const cur = await tx.booking.findUnique({
      where: { id },
      include: {
        participants: { select: { id: true, certificate: { select: { id: true } } } },
        session: { include: { course: true } },
        discountCode: true,
      },
    })
    if (!cur || (cur.deletedAt && !onlyPaymentStatus)) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })

    const finalStatus = status ?? cur.status
    const finalInsurer = accidentInsurer ?? cur.accidentInsurer
    const moving = sessionId !== undefined && sessionId !== cur.sessionId
    const reactivating = cur.status === 'CANCELLED' && finalStatus !== 'CANCELLED'
    const hasCertificate = cur.participants.some((p) => p.certificate)

    if (cur.type === 'COMPANY' && companyName === null) throw bad('Company name required')

    // participant corrections: only existing participants of this booking
    if (people) {
      const own = new Set(cur.participants.map((p) => p.id))
      if (people.some((p) => !own.has(p.id!))) throw bad('Unknown participant')
    }

    let targetSession = cur.session
    let totalCents: number | undefined
    if (moving) {
      if (hasCertificate) throw createError({ statusCode: 409, statusMessage: 'Booking has issued certificates and cannot be moved' })
      const target = await tx.courseSession.findFirst({
        where: { id: sessionId, active: true, endsAt: { gte: new Date() } },
        include: { course: true },
      })
      if (!target) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
      targetSession = target
      const unit = target.priceCents ?? target.course.priceCents
      if (unit == null) throw createError({ statusCode: 400, statusMessage: 'Course has no price' })
      totalCents = totalFor(unit, cur.discountCode?.amountCents ?? 0, cur.participants.length, finalInsurer)
    } else if (accidentInsurer !== undefined && accidentInsurer !== cur.accidentInsurer) {
      const unit = cur.session.priceCents ?? cur.session.course.priceCents
      if (unit != null) totalCents = totalFor(unit, cur.discountCode?.amountCents ?? 0, cur.participants.length, finalInsurer)
    }

    if (finalStatus !== 'CANCELLED' && (moving || reactivating)) {
      const taken = await tx.participant.count({
        where: { booking: { id: { not: id }, sessionId: targetSession.id, status: { not: 'CANCELLED' }, deletedAt: null } },
      })
      if (taken + cur.participants.length > targetSession.capacity)
        throw createError({ statusCode: 409, statusMessage: moving ? 'Not enough seats left on the target session' : 'Not enough seats left to re-activate this booking' })
    }

    if (people) {
      for (const p of people) {
        await tx.participant.update({
          where: { id: p.id! },
          data: { salutation: p.salutation, firstName: p.firstName, lastName: p.lastName, dateOfBirth: p.dateOfBirth },
        })
      }
    }

    const updated = await tx.booking.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(contactEmail ? { contactEmail } : {}),
        ...(contactPhone !== undefined ? { contactPhone } : {}),
        ...(companyName !== undefined ? { companyName } : {}),
        ...(billingStreet !== undefined ? { billingStreet } : {}),
        ...(billingPostcode !== undefined ? { billingPostcode } : {}),
        ...(billingCity !== undefined ? { billingCity } : {}),
        ...(accidentInsurer !== undefined ? { accidentInsurer, ...(accidentInsurer ? {} : { insurerType: null, insurerMemberNumber: null }) } : {}),
        ...(finalInsurer && insurerType !== undefined ? { insurerType } : {}),
        ...(finalInsurer && insurerMemberNumber !== undefined ? { insurerMemberNumber } : {}),
        ...(moving ? { sessionId: targetSession.id } : {}),
        ...(totalCents !== undefined ? { totalCents } : {}),
      },
      select: { id: true, status: true, paymentStatus: true, totalCents: true, sessionId: true },
    })
    return { updated, becameConfirmed: updated.status === 'CONFIRMED' && cur.status !== 'CONFIRMED', oldStatus: cur.status, oldPayment: cur.paymentStatus, oldSessionId: cur.sessionId, reference: cur.reference }
  }, 'Conflict, please retry')

  const edited: string[] = []
  if (contactEmail !== undefined) edited.push('contactEmail')
  if (contactPhone !== undefined) edited.push('contactPhone')
  if (companyName !== undefined || billingStreet !== undefined || billingPostcode !== undefined || billingCity !== undefined) edited.push('company')
  if (accidentInsurer !== undefined || insurerType !== undefined || insurerMemberNumber !== undefined) edited.push('insurer')
  if (people) edited.push('participants')
  if (sessionId !== undefined && updated.sessionId !== oldSessionId) edited.push('session')
  if (paymentStatus !== undefined && paymentStatus !== oldPayment) edited.push(`paymentStatus ${oldPayment} -> ${paymentStatus}`)
  if (status !== undefined && status !== oldStatus)
    await recordAudit(adminId, 'BOOKING_STATUS_CHANGED', { bookingId: updated.id, reference, details: `${oldStatus} -> ${status}` })
  if (edited.length) await recordAudit(adminId, 'BOOKING_EDITED', { bookingId: updated.id, reference, details: edited.join(', ') })
  if (becameConfirmed) await sendBookingConfirmation(updated.id)
  return updated
})
