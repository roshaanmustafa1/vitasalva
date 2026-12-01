import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return prisma.course.findMany({ orderBy: { sortOrder: 'asc' } })
})
