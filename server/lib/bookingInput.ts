/** Shared input validation for admin booking routes (create + edit). Throws 400 with a clear message. */
const bad = (m: string) => createError({ statusCode: 400, statusMessage: m })

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const INSURERS = ['BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER'] as const

export interface ParticipantData {
  id?: string
  salutation: string | null
  firstName: string
  lastName: string
  dateOfBirth: Date
}

export function parseParticipant(p: unknown, withId = false): ParticipantData {
  const x = p as Record<string, unknown> | null
  if (
    !x || typeof x.firstName !== 'string' || !x.firstName.trim() || x.firstName.length > 100 ||
    typeof x.lastName !== 'string' || !x.lastName.trim() || x.lastName.length > 100 ||
    (x.salutation != null && (typeof x.salutation !== 'string' || x.salutation.length > 20)) ||
    typeof x.dateOfBirth !== 'string' || Number.isNaN(Date.parse(x.dateOfBirth)) || new Date(x.dateOfBirth) > new Date()
  ) throw bad('Invalid participant data')
  if (withId && (typeof x.id !== 'string' || !x.id)) throw bad('Invalid participant data')
  return {
    ...(withId ? { id: x.id as string } : {}),
    salutation: (x.salutation as string | null | undefined)?.trim() || null,
    firstName: x.firstName.trim(),
    lastName: x.lastName.trim(),
    dateOfBirth: new Date(x.dateOfBirth),
  }
}

export function optText(v: unknown, name: string, max = 200): string | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  if (typeof v !== 'string' || v.length > max) throw bad(`Invalid ${name}`)
  return v.trim() || null
}

export function parseEmail(v: unknown) {
  if (typeof v !== 'string' || !EMAIL_RE.test(v.trim()) || v.length > 200) throw bad('Invalid email')
  return v.trim()
}

/** Price per booking: per-person unit price minus a fixed discount, never negative; insurer-covered bookings are free. */
export function totalFor(unitCents: number, discountCents: number, count: number, insurerCovered: boolean) {
  return insurerCovered ? 0 : Math.max(0, unitCents - discountCents) * count
}
