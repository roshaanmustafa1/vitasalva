import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** Discount codes. ?trash=1 lists the Trash. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { trash } = getQuery(event)
  const rows = await prisma.discountCode.findMany({
    where: { deletedAt: trash === '1' ? { not: null } : null },
    orderBy: { code: 'asc' },
    include: { _count: { select: { bookings: true } } },
  })
  return rows.map(({ _count, ...c }) => ({ ...c, uses: _count.bookings }))
})
