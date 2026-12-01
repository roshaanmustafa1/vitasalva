import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { oneOf } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  const status = oneOf(b?.status, ['NEW', 'IN_PROGRESS', 'DONE'] as const, 'status')
  if (!(await prisma.enquiry.findFirst({ where: { id, deletedAt: null }, select: { id: true } })))
    throw createError({ statusCode: 404, statusMessage: 'Enquiry not found' })
  return prisma.enquiry.update({ where: { id }, data: { status }, select: { id: true, status: true } })
})
