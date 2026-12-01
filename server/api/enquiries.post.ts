import { prisma } from '../lib/db'
import { sendEnquiryMails } from '../lib/mail'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const KINDS = ['INHOUSE', 'VOUCHER'] as const
const INSURERS = ['BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER'] as const
const INSTITUTIONS = ['SCHOOL', 'DAYCARE', 'OTHER'] as const

/** B2B enquiry (in-house training or school/daycare voucher). Guest endpoint, validated server-side. */
export default defineEventHandler(async (event) => {
  const b = await readBody<Record<string, unknown>>(event)
  const bad = (m: string) => createError({ statusCode: 400, statusMessage: m })
  const str = (k: string, max: number, required = false) => {
    const v = b?.[k]
    if (v == null || v === '') {
      if (required) throw bad(`Missing ${k}`)
      return null
    }
    if (typeof v !== 'string' || v.length > max) throw bad(`Invalid ${k}`)
    const t = v.trim()
    if (required && !t) throw bad(`Missing ${k}`)
    return t || null
  }

  const kind = b?.kind as (typeof KINDS)[number]
  if (!KINDS.includes(kind)) throw bad('Invalid kind')
  const email = str('email', 200, true)!
  if (!EMAIL_RE.test(email)) throw bad('Invalid email')

  let participants: number | null = null
  if (b?.participants != null && b.participants !== '') {
    participants = Number(b.participants)
    if (!Number.isInteger(participants) || participants < 1 || participants > 5000) throw bad('Invalid participants')
  }
  const institutionType = str('institutionType', 20)
  if (institutionType && !INSTITUTIONS.includes(institutionType as (typeof INSTITUTIONS)[number])) throw bad('Invalid institutionType')
  const insurerType = str('insurerType', 20)
  if (insurerType && !INSURERS.includes(insurerType as (typeof INSURERS)[number])) throw bad('Invalid insurerType')

  const created = await prisma.enquiry.create({
    data: {
      kind,
      organisation: str('organisation', 200, true)!,
      institutionType,
      insurerType: insurerType as (typeof INSURERS)[number] | null,
      contactName: str('contactName', 200, true)!,
      email,
      phone: str('phone', 60),
      participants,
      courseSlug: str('courseSlug', 80),
      location: str('location', 200),
      preferredDate: str('preferredDate', 100),
      message: str('message', 4000, true)!,
      locale: b?.locale === 'en' ? 'en' : 'de',
    },
    select: { id: true },
  })
  await sendEnquiryMails(created.id)
  return { ok: true }
})
