import { prisma } from '../../lib/db'

/** Checks a discount code without creating anything. Returns the fixed per-person amount off, in cents. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ code?: unknown }>(event)
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  if (!code) throw createError({ statusCode: 400, statusMessage: 'Invalid discount code' })
  const discount = await prisma.discountCode.findFirst({
    where: { code, active: true, deletedAt: null, OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }] },
    select: { amountCents: true },
  })
  if (!discount) throw createError({ statusCode: 400, statusMessage: 'Invalid discount code' })
  return { amountCents: discount.amountCents }
})
