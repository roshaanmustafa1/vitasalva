import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optDate, reqInt, reqStr } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const b = await readBody<Record<string, unknown>>(event)
  const code = reqStr(b?.code, 'code', 40)
  if (await prisma.discountCode.findUnique({ where: { code } }))
    throw createError({ statusCode: 409, statusMessage: 'Code already exists' })
  return prisma.discountCode.create({
    data: { code, amountCents: reqInt(b?.amountCents, 'amountCents', 1, 1_000_000), validUntil: optDate(b?.validUntil, 'validUntil') ?? null },
  })
})
