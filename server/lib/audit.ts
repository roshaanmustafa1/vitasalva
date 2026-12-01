import { prisma } from './db'

export type AuditAction =
  | 'BOOKING_CREATED'
  | 'BOOKING_EDITED'
  | 'BOOKING_STATUS_CHANGED'
  | 'BOOKING_TRASHED'
  | 'BOOKING_RESTORED'
  | 'BOOKING_DELETED'
  | 'BOOKING_BULK_CANCELLED'

/**
 * Records an admin action on a booking. `adminId` is what requireAdmin() returned (admin user id or 'key').
 * Best effort: a failing log write never breaks the admin action itself.
 */
export async function recordAudit(
  adminId: string,
  action: AuditAction,
  data: { bookingId?: string | null, reference?: string | null, details?: string | null },
) {
  try {
    const admin = adminId === 'key' ? null : await prisma.adminUser.findUnique({ where: { id: adminId }, select: { email: true } })
    await prisma.auditLog.create({
      data: {
        adminEmail: admin?.email ?? 'api-key',
        action,
        bookingId: data.bookingId ?? null,
        reference: data.reference ?? null,
        details: data.details ?? null,
      },
    })
  } catch (err) {
    console.error('[audit] could not write audit log', err)
  }
}
