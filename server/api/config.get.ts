import { paypalEnabled } from '../lib/paypal'

/** Public feature flags for the booking wizard. */
export default defineEventHandler(() => ({ paypal: paypalEnabled() }))
