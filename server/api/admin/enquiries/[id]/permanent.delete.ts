import { prisma } from '../../../../lib/db'
import { requireAdmin } from '../../../../lib/admin'

/** Permanently deletes an enquiry. ONLY from the Trash. */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const q = await prisma.enquiry.findUnique({ where: { id }, select: { deletedAt: true } })
  if (!q) throw createError({ statusCode: 404, statusMessage: 'Enquiry not found' })
  if (!q.deletedAt) throw createError({ statusCode: 409, statusMessage: 'Only items in the trash can be deleted permanently' })
  await prisma.enquiry.delete({ where: { id } })
  return { deleted: true }
})
