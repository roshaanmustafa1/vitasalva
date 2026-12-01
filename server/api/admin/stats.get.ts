import { prisma } from '../../lib/db'
import { requireAdmin } from '../../lib/admin'

/**
 * Small dashboard: bookings and revenue per month (last 12 months), revenue total, upcoming sessions.
 * Revenue = sum of totals of CONFIRMED, not cancelled, not trashed, not refunded bookings.
 * Bookings are counted when not cancelled and not trashed. Aggregate queries only.
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const since = new Date()
  since.setMonth(since.getMonth() - 11, 1)
  since.setHours(0, 0, 0, 0)

  const [perMonth, revenue, upcomingSessions, openEnquiries] = await Promise.all([
    prisma.$queryRaw<Array<{ month: string, bookings: number, revenue: number }>>`
      SELECT to_char(date_trunc('month', "createdAt" AT TIME ZONE 'Europe/Berlin'), 'YYYY-MM') AS month,
             count(*)::int AS bookings,
             COALESCE(sum("totalCents") FILTER (WHERE status = 'CONFIRMED' AND "paymentStatus" <> 'REFUNDED'), 0)::int AS revenue
      FROM "Booking"
      WHERE "deletedAt" IS NULL AND status <> 'CANCELLED' AND "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.booking.aggregate({
      _sum: { totalCents: true },
      where: { deletedAt: null, status: 'CONFIRMED', paymentStatus: { not: 'REFUNDED' } },
    }),
    prisma.courseSession.count({ where: { active: true, startsAt: { gte: new Date() } } }),
    prisma.enquiry.count({ where: { deletedAt: null, status: 'NEW' } }),
  ])
  return { perMonth, revenueCents: revenue._sum.totalCents ?? 0, upcomingSessions, openEnquiries }
})
