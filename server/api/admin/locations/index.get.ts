import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const rows = await prisma.location.findMany({ orderBy: { city: 'asc' }, include: { _count: { select: { sessions: true } } } })
  return rows.map(({ _count, ...l }) => ({ ...l, sessionCount: _count.sessions }))
})
