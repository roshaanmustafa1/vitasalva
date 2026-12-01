import { prisma } from '../../lib/db'
import { sendBookingConfirmation } from '../../lib/mail'
import { captureOrder, paypalEnabled } from '../../lib/paypal'

/** Captures the approved PayPal order and confirms the booking. Idempotent for already paid bookings. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ token?: unknown, orderId?: unknown }>(event)
  const token = typeof body?.token === 'string' ? body.token : ''
  const orderId = typeof body?.orderId === 'string' ? body.orderId : ''
  if (!paypalEnabled()) throw createError({ statusCode: 503, statusMessage: 'PayPal is not configured' })
  const b = await prisma.booking.findUnique({ where: { token } })
  if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (b.paymentStatus === 'PAID') return { status: b.status, paymentStatus: b.paymentStatus }
  if (!orderId || b.paypalOrderId !== orderId || b.paymentMethod !== 'ONLINE')
    throw createError({ statusCode: 400, statusMessage: 'Order does not match booking' })
  if (b.status === 'CANCELLED')
    throw createError({ statusCode: 409, statusMessage: 'Booking expired or cancelled' })

  const result = await captureOrder(orderId).catch(() => ({ ok: false as const }))
  if (!result.ok || result.currency !== 'EUR' || Math.round(Number(result.value) * 100) !== b.totalCents)
    throw createError({ statusCode: 402, statusMessage: 'Payment was not completed' })

  await prisma.booking.update({ where: { id: b.id }, data: { status: 'CONFIRMED', paymentStatus: 'PAID' } })
  await sendBookingConfirmation(b.id)
  return { status: 'CONFIRMED', paymentStatus: 'PAID' }
})
