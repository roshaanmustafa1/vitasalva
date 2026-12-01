import type { H3Event } from 'h3'

const buckets = new Map<string, { n: number, until: number }>()

/** In-memory limiter (per process, resets on restart). Throws 429 when `max` hits in `windowMs` are exceeded. */
export function rateLimit(event: H3Event, scope: string, max: number, windowMs: number) {
  // Off during local development; enforced when NODE_ENV=production.
  if (process.env.NODE_ENV !== 'production') return
  const key = `${scope}:${getRequestIP(event, { xForwardedFor: false }) ?? 'unknown'}`
  const now = Date.now()
  const rec = buckets.get(key)
  const fresh = !rec || rec.until <= now
  const n = fresh ? 1 : rec.n + 1
  buckets.set(key, { n, until: fresh ? now + windowMs : rec.until })
  if (n > max) throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Try again later.' })
}
