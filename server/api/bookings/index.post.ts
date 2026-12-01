import { prisma } from '../../lib/db'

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
  for (const f of ['contactPhone', 'companyName', 'billingStreet', 'billingPostcode', 'billingCity', 'discountCode'] as const) {
    if (body[f] != null && typeof body[f] !== 'string')
      throw createError({ statusCode: 400, statusMessage: `Invalid ${f}` })
  }
  if (body.type === 'COMPANY' && !body.companyName?.trim())
    throw createError({ statusCode: 400, statusMessage: 'Company name required' })

  const run = () => prisma.$transaction(
    async (tx) => {
      const session = await tx.courseSession.findFirst({
        where: { id: body.sessionId, active: true, startsAt: { gte: new Date() } },
        include: { course: true },
      })
      if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })

      const unit = session.priceCents ?? session.course.priceCents
      if (unit == null)
        throw createError({ statusCode: 400, statusMessage: 'Course is not bookable online' })

      const taken = await tx.participant.count({
        where: { booking: { sessionId: session.id, status: { not: 'CANCELLED' } } },
      })
      if (taken + people.length > session.capacity)
        throw createError({ statusCode: 409, statusMessage: 'Not enough seats left' })

      let discount = null
      if (body.discountCode?.trim()) {
        discount = await tx.discountCode.findFirst({
          where: {
            code: body.discountCode.trim(),
            active: true,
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
          discountCodeId: discount?.id ?? null,
          totalCents: body.accidentInsurer ? 0 : perPerson * people.length,
          paymentMethod: body.type === 'COMPANY' ? 'INVOICE' : 'ON_SITE',
          participants: {
            create: people.map((p) => ({
              salutation: p.salutation ?? null,
              firstName: p.firstName.trim(),
              lastName: p.lastName.trim(),
              dateOfBirth: new Date(p.dateOfBirth),
            })),
          },
        },
        select: { id: true, token: true, totalCents: true, status: true },
      })
    },
    { isolationLevel: 'Serializable' },
  )

  // A parallel booking for the last seat makes Postgres abort one serializable
  // transaction (P2034). Retry once (the pre-check then returns 409 if seats are gone).
  const isConflict = (e: unknown) => (e as { code?: string })?.code === 'P2034'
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
