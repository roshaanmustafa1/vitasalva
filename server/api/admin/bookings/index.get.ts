import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Bookings overview (?trash=1 lists the Trash). Filters: ?sessionId=, ?status=, ?q= (reference / email / company / participant name). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { sessionId, status, q, trash } = getQuery(event)
  const term = typeof q === 'string' ? q.trim() : ''
  const rows = await prisma.booking.findMany({
    where: {
      deletedAt: trash === '1' ? { not: null } : null,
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
    take: 200,
    include: {
      participants: { select: { id: true, salutation: true, firstName: true, lastName: true, dateOfBirth: true, certificate: { select: { code: true } } } },
      discountCode: { select: { code: true } },
      session: { select: { startsAt: true, endsAt: true, course: { select: { slug: true } }, location: { select: { city: true } } } },
    },
  })
  return rows.map((b) => ({
    id: b.id,
    reference: b.reference,
    type: b.type,
    status: b.status,
    paymentMethod: b.paymentMethod,
    paymentStatus: b.paymentStatus,
    totalCents: b.totalCents,
    contactEmail: b.contactEmail,
    contactPhone: b.contactPhone,
    companyName: b.companyName,
    accidentInsurer: b.accidentInsurer,
    insurerType: b.insurerType,
    insurerMemberNumber: b.insurerMemberNumber,
    createdAt: b.createdAt,
    deletedAt: b.deletedAt,
    billingStreet: b.billingStreet,
    billingPostcode: b.billingPostcode,
    billingCity: b.billingCity,
    locale: b.locale,
    token: b.token,
    discountCode: b.discountCode?.code ?? null,
    contactSalutation: b.contactSalutation,
    contactFirstName: b.contactFirstName,
    contactLastName: b.contactLastName,
    endsAt: b.session.endsAt,
    courseSlug: b.session.course.slug,
    city: b.session.location.city,
    startsAt: b.session.startsAt,
    sessionId: b.sessionId,
    participants: b.participants.map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, salutation: p.salutation, firstName: p.firstName, lastName: p.lastName, dateOfBirth: p.dateOfBirth, certificate: p.certificate?.code ?? null })),
  }))
})
