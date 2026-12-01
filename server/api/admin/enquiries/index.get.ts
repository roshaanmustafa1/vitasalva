import { prisma } from '../../../lib/db'
import { requireAdmin } from '../../../lib/admin'

/** B2B enquiries. ?trash=1 lists the Trash. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { trash } = getQuery(event)
  return prisma.enquiry.findMany({
    where: { deletedAt: trash === '1' ? { not: null } : null },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
})
