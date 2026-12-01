import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

/** Helpers for the admin UI (DE/EN via i18n). Import explicitly: `~/composables/useAdminApi`. */
export function adminFetch<T>(url: string, opts: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE', body?: unknown, query?: Record<string, string> } = {}) {
  return $fetch<T>(url, {
    method: opts.method ?? 'GET',
    body: opts.body as Record<string, unknown> | undefined,
    query: opts.query,
    headers: { 'x-requested-with': 'vitasalva-admin' },
  })
}

type T = (key: string, named?: Record<string, unknown>) => string

/** Translates an API error into the current language (falls back to the server message). */
export function errMsg(e: unknown, t: T) {
  const x = e as { statusCode?: number, statusMessage?: string, data?: { statusMessage?: string } }
  const m = x?.statusMessage || x?.data?.statusMessage || ''
  const cap = /Capacity cannot be below booked seats \((\d+)\)/.exec(m)
  if (cap) return t('admin.errors.capacity', { n: cap[1] })
  if (/Session has bookings/.test(m)) return t('admin.errors.sessionHasBookings')
  if (/Not enough seats left to re-activate/.test(m)) return t('admin.errors.reactivateSeats')
  if (/Course slug already exists/.test(m)) return t('admin.errors.slugExists')
  if (/Code was used in bookings/.test(m)) return t('admin.errors.codeUsed')
  if (/Code already exists/.test(m)) return t('admin.errors.codeExists')
  if (/Course has not started/.test(m)) return t('admin.errors.notStarted')
  if (/Conflict, please retry/.test(m)) return t('admin.errors.conflict')
  if (/issued certificates/.test(m)) return t('admin.errors.certificatesExist')
  if (/was paid/.test(m)) return t('admin.errors.paidBooking')
  if (/Not enough seats/.test(m)) return t('admin.errors.seats')
  if (/Only (bookings|items) in the trash/.test(m)) return t('admin.errors.trashOnly')
  if (/has no price/.test(m)) return t('admin.errors.noPrice')
  if (/Company name required/.test(m)) return t('admin.errors.companyRequired')
  if (/Invalid discount code/.test(m)) return t('admin.errors.discountInvalid')
  if (/not configured/i.test(m) || x?.statusCode === 503) return t('admin.errors.notConfigured')
  switch (x?.statusCode) {
    case 400: return t('admin.errors.invalid')
    case 401: return /Invalid credentials/.test(m) ? t('admin.errors.credentials') : t('admin.errors.unauthorized')
    case 403: return t('admin.errors.forbidden')
    case 404: return t('admin.errors.notFound')
    case 429: return t('admin.errors.tooMany')
  }
  return m ? `${t('admin.errors.generic')}: ${m}` : t('admin.errors.generic')
}

/** Locale-aware formatters for the admin UI (call inside setup). */
export function useAdminFormat() {
  const { locale } = useI18n()
  const loc = computed(() => (locale.value === 'en' ? 'en-GB' : 'de-DE'))
  const eur = (cents: number | null | undefined) =>
    cents == null ? '–' : new Intl.NumberFormat(loc.value, { style: 'currency', currency: 'EUR' }).format(cents / 100)
  const fmtDateTime = (iso: string) =>
    new Intl.DateTimeFormat(loc.value, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date(iso))
  return { eur, fmtDateTime }
}

/** ISO timestamp (date of birth stored at UTC midnight) -> value for <input type="date">. */
export const dateInput = (iso: string) => iso.slice(0, 10)
export const toCents = (euro: number | null | string) => (euro === null || euro === '' ? null : Math.round(Number(euro) * 100))
export const fromCents = (c: number | null) => (c == null ? null : c / 100)

const TZ = 'Europe/Berlin'

function berlinParts(ms: number) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { y: +p.year!, m: +p.month!, d: +p.day!, h: +p.hour!, mi: +p.minute! }
}
/** ISO instant -> value for <input type="datetime-local"> in Europe/Berlin wall time. */
export function toBerlinLocal(iso: string) {
  const { y, m, d, h, mi } = berlinParts(new Date(iso).getTime())
  const z = (n: number) => String(n).padStart(2, '0')
  return `${y}-${z(m)}-${z(d)}T${z(h)}:${z(mi)}`
}
/** datetime-local value (Europe/Berlin wall time) -> ISO string. */
export function fromBerlinLocal(value: string) {
  const [date, time] = value.split('T') as [string, string]
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const [h, mi] = time.split(':').map(Number) as [number, number]
  const guess = Date.UTC(y, m - 1, d, h, mi)
  const b = berlinParts(guess)
  const offsetMin = (Date.UTC(b.y, b.m - 1, b.d, b.h, b.mi) - guess) / 60000
  return new Date(guess - offsetMin * 60000).toISOString()
}
