/** Tiny input readers for admin routes. All throw 400 with a clear message. */
const bad = (m: string) => createError({ statusCode: 400, statusMessage: m })

export function reqStr(v: unknown, name: string, max = 200) {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw bad(`Invalid ${name}`)
  return v.trim()
}
/** undefined = not provided, null/'' = clear, string = value */
export function optStr(v: unknown, name: string, max = 200): string | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  if (typeof v !== 'string' || v.length > max) throw bad(`Invalid ${name}`)
  return v.trim() || null
}
export function optInt(v: unknown, name: string, min: number, max: number): number | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw bad(`Invalid ${name}`)
  return v
}
export function reqInt(v: unknown, name: string, min: number, max: number) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw bad(`Invalid ${name}`)
  return v
}
export function optBool(v: unknown, name: string): boolean | undefined {
  if (v === undefined) return undefined
  if (typeof v !== 'boolean') throw bad(`Invalid ${name}`)
  return v
}
export function reqDate(v: unknown, name: string) {
  if (typeof v !== 'string' || Number.isNaN(Date.parse(v))) throw bad(`Invalid ${name}`)
  return new Date(v)
}
export function optDate(v: unknown, name: string): Date | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  return reqDate(v, name)
}
export function oneOf<T extends string>(v: unknown, list: readonly T[], name: string): T {
  if (typeof v !== 'string' || !list.includes(v as T)) throw bad(`Invalid ${name}`)
  return v as T
}
