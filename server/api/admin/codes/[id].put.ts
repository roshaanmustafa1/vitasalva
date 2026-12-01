import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optBool, optDate, optInt } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const b = await readBody<Record<string, unknown>>(event)
  if (!(await prisma.discountCode.findFirst({ where: { id, deletedAt: null }, select: { id: true } })))
    throw createError({ statusCode: 404, statusMessage: 'Code not found' })
  const amount = optInt(b?.amountCents, 'amountCents', 1, 1_000_000)
  const validUntil = optDate(b?.validUntil, 'validUntil')
  const active = optBool(b?.active, 'active')
  return prisma.discountCode.update({
    where: { id },
    data: {
      ...(amount != null ? { amountCents: amount } : {}),
      ...(validUntil !== undefined ? { validUntil } : {}),
      ...(active !== undefined ? { active } : {}),
    },
  })
})
