import { prisma } from '../../lib/db'
import { manageUrl } from '../../lib/mail'
import { createOrder, paypalEnabled } from '../../lib/paypal'

/** Creates a PayPal order for a PENDING online booking and returns the approval URL (redirect flow). */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ token?: unknown }>(event)
  const token = typeof body?.token === 'string' ? body.token : ''
  if (!paypalEnabled()) throw createError({ statusCode: 503, statusMessage: 'PayPal is not configured' })
  const b = await prisma.booking.findUnique({ where: { token } })
  if (!b || b.deletedAt) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
  if (b.paymentMethod !== 'ONLINE' || b.status !== 'PENDING' || b.paymentStatus !== 'OPEN')
    throw createError({ statusCode: 409, statusMessage: 'Booking is not awaiting online payment' })
  if (b.totalCents <= 0)
    throw createError({ statusCode: 409, statusMessage: 'Nothing to pay' })

  const url = manageUrl(b.token, b.locale)
  try {
    const order = await createOrder({
      reference: b.reference ?? b.id,
      totalCents: b.totalCents,
      returnUrl: `${url}?paypal=return`,
      cancelUrl: `${url}?paypal=cancel`,
    })
    await prisma.booking.update({ where: { id: b.id }, data: { paypalOrderId: order.id } })
    return { approveUrl: order.approveUrl }
  } catch (err) {
    console.error('[paypal] create order failed', err)
    throw createError({ statusCode: 502, statusMessage: 'PayPal order could not be created' })
  }
})
