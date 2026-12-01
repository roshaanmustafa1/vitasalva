import { prisma } from '../../../../lib/db'
import { requireAdmin } from '../../../../lib/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const c = await prisma.discountCode.findUnique({ where: { id }, select: { deletedAt: true } })
  if (!c || !c.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Code not found in trash' })
  await prisma.discountCode.update({ where: { id }, data: { deletedAt: null } })
  return { restored: true }
})
