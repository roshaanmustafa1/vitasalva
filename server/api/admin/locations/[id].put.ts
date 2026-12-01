import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optBool, optStr, reqStr } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  const exists = await prisma.location.findUnique({ where: { id }, select: { id: true } })
  if (!exists) throw createError({ statusCode: 404, statusMessage: 'Location not found' })
  const phone = optStr(b?.phone, 'phone', 60)
  return prisma.location.update({
    where: { id },
    data: {
      ...(b?.city !== undefined ? { city: reqStr(b.city, 'city') } : {}),
      ...(b?.street !== undefined ? { street: reqStr(b.street, 'street') } : {}),
      ...(b?.postcode !== undefined ? { postcode: reqStr(b.postcode, 'postcode', 20) } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(optBool(b?.active, 'active') !== undefined ? { active: b!.active as boolean } : {}),
    },
  })
})
