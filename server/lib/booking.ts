import { randomBytes } from 'node:crypto'
import { prisma } from './db'

/** Unpaid online (PayPal) bookings release their seats after this many minutes. */
export const ONLINE_HOLD_MINUTES = 30
/**
 * PLACEHOLDER POLICY (owner to confirm): customers may cancel / reschedule via
 * the token link until this many hours before the course starts.
 */
export const CHANGE_DEADLINE_HOURS = 24

const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function newReference() {
  const bytes = randomBytes(8)
  let out = ''
  for (const b of bytes) out += REF_CHARS[b % REF_CHARS.length]
  return `VS-${out}`
}

/** Cancels abandoned online bookings so they stop holding seats. */
export async function expireUnpaidOnline(client: Pick<typeof prisma, 'booking'> = prisma) {
  await client.booking.updateMany({
    where: {
      status: 'PENDING',
      paymentMethod: 'ONLINE',
      paymentStatus: 'OPEN',
      createdAt: { lt: new Date(Date.now() - ONLINE_HOLD_MINUTES * 60_000) },
    },
    data: { status: 'CANCELLED' },
  })
}

export function canChange(startsAt: Date) {
  return startsAt.getTime() - Date.now() > CHANGE_DEADLINE_HOURS * 3_600_000
}

export async function seatsLeft(sessionId: string, capacity: number) {
  const taken = await prisma.participant.count({
    where: { booking: { sessionId, status: { not: 'CANCELLED' }, deletedAt: null } },
  })
  return Math.max(0, capacity - taken)
}
