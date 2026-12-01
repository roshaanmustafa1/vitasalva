import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { recordAudit } from '../../../lib/audit'

/**
 * Cancels several bookings at once. Only bookings that are not trashed and not already CANCELLED are touched.
 * Cancelling frees seats, so there is no capacity check. Returns how many were cancelled.
 */
export default defineEventHandler(async (event) => {
  const adminId = requireAdmin(event)
  const b = await readBody<{ ids?: unknown }>(event)
  if (!Array.isArray(b?.ids) || !b.ids.length || b.ids.length > 200 || b.ids.some((x) => typeof x !== 'string'))
    throw createError({ statusCode: 400, statusMessage: 'Invalid ids' })
  const ids = [...new Set(b.ids as string[])]

  const targets = await prisma.booking.findMany({
    where: { id: { in: ids }, status: { not: 'CANCELLED' }, deletedAt: null },
    select: { id: true, reference: true, status: true },
  })
  if (targets.length) {
    await prisma.booking.updateMany({ where: { id: { in: targets.map((t) => t.id) } }, data: { status: 'CANCELLED' } })
    for (const t of targets)
      await recordAudit(adminId, 'BOOKING_BULK_CANCELLED', { bookingId: t.id, reference: t.reference, details: `${t.status} -> CANCELLED` })
  }
  return { cancelled: targets.length, skipped: ids.length - targets.length }
})
