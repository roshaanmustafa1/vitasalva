import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Deletes an unused location; one that has sessions is only deactivated (history stays intact). */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const loc = await prisma.location.findUnique({ where: { id }, include: { _count: { select: { sessions: true } } } })
  if (!loc) throw createError({ statusCode: 404, statusMessage: 'Location not found' })
  if (loc._count.sessions > 0) {
    await prisma.location.update({ where: { id }, data: { active: false } })
    return { deleted: false, deactivated: true }
  }
  await prisma.location.delete({ where: { id } })
  return { deleted: true, deactivated: false }
})
