import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'
import { optStr, reqStr } from '../../../lib/validate'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const b = await readBody<Record<string, unknown>>(event)
  return prisma.location.create({
    data: {
      city: reqStr(b?.city, 'city'),
      street: reqStr(b?.street, 'street'),
      postcode: reqStr(b?.postcode, 'postcode', 20),
      phone: optStr(b?.phone, 'phone', 60) ?? null,
    },
  })
})
