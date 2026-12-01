import { prisma } from '../../lib/db'
import { requireAdmin } from '../../lib/admin'

/** Admin action log, newest first. Optional ?bookingId= filter and ?limit= (max 500, default 200). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { bookingId, limit } = getQuery(event)
  const take = Math.min(500, Math.max(1, Number(limit) || 200))
  return prisma.auditLog.findMany({
    where: typeof bookingId === 'string' && bookingId ? { bookingId } : {},
    orderBy: { at: 'desc' },
    take,
  })
})
