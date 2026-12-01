/** Minimal PayPal Orders v2 client (REST via fetch, no SDK). Env: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV=sandbox|live. */
const base = () =>
  process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'

export const paypalEnabled = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET)

async function accessToken() {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`)
  return ((await res.json()) as { access_token: string }).access_token
}

export async function createOrder(opts: { reference: string, totalCents: number, returnUrl: string, cancelUrl: string }) {
  const res = await fetch(`${base()}/v2/checkout/orders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: opts.reference,
          amount: { currency_code: 'EUR', value: (opts.totalCents / 100).toFixed(2) },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            return_url: opts.returnUrl,
            cancel_url: opts.cancelUrl,
            user_action: 'PAY_NOW',
            shipping_preference: 'NO_SHIPPING',
          },
        },
      },
    }),
  })
  if (!res.ok) throw new Error(`PayPal create order failed (${res.status})`)
  const order = (await res.json()) as { id: string, links: Array<{ rel: string, href: string }> }
  const approve = order.links.find((l) => l.rel === 'payer-action' || l.rel === 'approve')
  if (!approve) throw new Error('PayPal order has no approval link')
  return { id: order.id, approveUrl: approve.href }
}

export async function captureOrder(orderId: string) {
  const res = await fetch(`${base()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
  })
  const body = (await res.json().catch(() => ({}))) as {
    status?: string
    purchase_units?: Array<{ payments?: { captures?: Array<{ amount?: { value?: string, currency_code?: string } }> } }>
  }
  if (!res.ok || body.status !== 'COMPLETED') return { ok: false as const }
  const amt = body.purchase_units?.[0]?.payments?.captures?.[0]?.amount
  return { ok: true as const, value: amt?.value, currency: amt?.currency_code }
}
