import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { DEMO_COURSES } from '~/config/courses'

/**
 * State + API wiring for the 5-step booking wizard on /termine.
 * Prices always come from the API (never hardcoded here).
 * MUST be imported explicitly (`~/composables/useBookingWizard`) - see usePageSeo note.
 */
export interface ApiLocation { id: string, city: string, street: string, postcode: string, phone: string | null, upcoming: number }
export interface ApiSession {
  id: string
  courseSlug: string
  locationId: string
  city: string
  street: string
  startsAt: string
  endsAt: string
  priceCents: number | null
  capacity: number
  spotsLeft: number
}
export interface CatalogCourse { slug: string, bookable: boolean, durationUnits: number | null, priceCents: number | null }
export interface PersonForm { salutation: string, firstName: string, lastName: string, dateOfBirth: string }
export type PaymentMethod = 'ON_SITE' | 'INVOICE' | 'ONLINE'

export const TZ = 'Europe/Berlin'
const emptyPerson = (): PersonForm => ({ salutation: '', firstName: '', lastName: '', dateOfBirth: '' })

export function useBookingWizard() {
  const { locale } = useI18n()
  const intlLocale = computed(() => (locale.value === 'en' ? 'en-GB' : 'de-DE'))

  const step = ref(1)
  const maxStep = ref(1)
  const loading = ref(false)
  const loadError = ref(false)
  const submitting = ref(false)
  const submitError = ref('')
  const locations = ref<ApiLocation[]>([])
  const catalog = ref<CatalogCourse[]>([])
  const sessions = ref<ApiSession[]>([])
  const paypalEnabled = ref(false)

  const sel = reactive({ locationId: '', courseSlug: '', sessionId: '' })
  const form = reactive({
    type: 'PRIVATE' as 'PRIVATE' | 'COMPANY',
    participants: [emptyPerson()] as PersonForm[],
    email: '',
    phone: '',
    contact: { salutation: '', firstName: '', lastName: '' },
    company: { name: '', street: '', postcode: '', city: '' },
    accidentInsurer: false,
    insurerType: 'BG' as 'BG' | 'BGW' | 'BGN' | 'UNFALLKASSE' | 'OTHER',
    insurerMemberNumber: '',
    discountCode: '',
    privacy: false,
    paymentMethod: '' as PaymentMethod | '',
  })
  const discount = reactive({ amountCents: 0, applied: false, error: '', checking: false })
  const errors = reactive<Record<string, string>>({})
  const result = ref<{ reference: string, token: string, status: string, totalCents: number } | null>(null)

  /* ---------- formatting ---------- */
  const money = (cents: number) =>
    new Intl.NumberFormat(intlLocale.value, { style: 'currency', currency: 'EUR' }).format(cents / 100)
  const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))
  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale.value, { dateStyle: 'full', timeZone: TZ }).format(new Date(iso))
  const fmtTime = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale.value, { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso))

  /* ---------- derived ---------- */
  const selectedLocation = computed(() => locations.value.find((l) => l.id === sel.locationId))
  const selectedSession = computed(() => sessions.value.find((s) => s.id === sel.sessionId))
  const courseSessions = computed(() => sessions.value.filter((s) => s.courseSlug === sel.courseSlug))
  const unitCents = computed(() => selectedSession.value?.priceCents ?? 0)
  const perPersonCents = computed(() => Math.max(0, unitCents.value - (discount.applied ? discount.amountCents : 0)))
  const participantCount = computed(() => form.participants.length)
  const subtotalCents = computed(() => unitCents.value * participantCount.value)
  const discountTotalCents = computed(() => (unitCents.value - perPersonCents.value) * participantCount.value)
  const totalCents = computed(() => (form.type === 'COMPANY' && form.accidentInsurer ? 0 : perPersonCents.value * participantCount.value))
  const maxParticipants = computed(() => Math.min(50, selectedSession.value?.spotsLeft ?? 1))

  /* ---------- loading ---------- */
  async function init() {
    loading.value = true
    loadError.value = false
    try {
      const [locs, cat, cfg] = await Promise.all([
        $fetch<ApiLocation[]>('/api/locations'),
        $fetch<CatalogCourse[]>('/api/courses/catalog'),
        $fetch<{ paypal: boolean }>('/api/config'),
      ])
      locations.value = locs
      catalog.value = cat
      paypalEnabled.value = cfg.paypal
    } catch {
      loadError.value = true
    } finally {
      loading.value = false
    }
  }

  async function loadSessions() {
    loading.value = true
    loadError.value = false
    try {
      sessions.value = await $fetch<ApiSession[]>('/api/courses', { query: { locationId: sel.locationId } })
    } catch {
      loadError.value = true
    } finally {
      loading.value = false
    }
  }

  /** Existing deep link /termine?kurs=<id>: demo course id -> preselect its city. */
  async function applyDeepLink(kurs: string | undefined) {
    if (!kurs) return
    const demo = DEMO_COURSES.find((c) => c.id === kurs)
    const loc = demo && locations.value.find((l) => l.city === demo.city)
    if (loc) await selectLocation(loc.id)
  }

  /* ---------- navigation ---------- */
  function goTo(n: number) {
    if (n < 1 || n > maxStep.value) return
    submitError.value = ''
    step.value = n
  }
  function advance(n: number) {
    step.value = n
    maxStep.value = Math.max(maxStep.value, n)
    submitError.value = ''
  }
  async function selectLocation(id: string) {
    if (sel.locationId !== id) {
      sel.courseSlug = ''
      sel.sessionId = ''
      maxStep.value = 1
    }
    sel.locationId = id
    await loadSessions()
    advance(2)
  }
  function selectCourse(slug: string) {
    if (sel.courseSlug !== slug) {
      sel.sessionId = ''
      maxStep.value = 2
    }
    sel.courseSlug = slug
    advance(3)
  }
  function selectSession(id: string) {
    sel.sessionId = id
    const max = maxParticipants.value
    if (form.participants.length > max) form.participants.splice(max)
    advance(4)
  }

  /* ---------- participants ---------- */
  function setType(t: 'PRIVATE' | 'COMPANY') {
    form.type = t
    if (t === 'PRIVATE') {
      form.participants.splice(1)
      form.accidentInsurer = false
      if (form.paymentMethod === 'INVOICE') form.paymentMethod = ''
    }
    discount.error = ''
  }
  function addParticipant() {
    if (form.participants.length < maxParticipants.value) form.participants.push(emptyPerson())
  }
  function removeParticipant(i: number) {
    if (form.participants.length > 1) form.participants.splice(i, 1)
  }

  /* ---------- discount ---------- */
  async function applyDiscount() {
    discount.error = ''
    const code = form.discountCode.trim()
    if (!code) {
      discount.applied = false
      discount.amountCents = 0
      return
    }
    discount.checking = true
    try {
      const r = await $fetch<{ amountCents: number }>('/api/discount/validate', { method: 'POST', body: { code } })
      discount.amountCents = r.amountCents
      discount.applied = true
    } catch {
      discount.applied = false
      discount.amountCents = 0
      discount.error = 'invalid'
    } finally {
      discount.checking = false
    }
  }

  /* ---------- validation (step 4) ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  function validateDetails(): boolean {
    for (const k of Object.keys(errors)) delete errors[k]
    const req = (key: string, v: string) => { if (!v.trim()) errors[key] = 'required' }
    form.participants.forEach((p, i) => {
      req(`p${i}.firstName`, p.firstName)
      req(`p${i}.lastName`, p.lastName)
      if (!p.dateOfBirth || Number.isNaN(Date.parse(p.dateOfBirth)) || new Date(p.dateOfBirth) > new Date()) errors[`p${i}.dateOfBirth`] = 'dob'
      if (form.type === 'PRIVATE') req(`p${i}.salutation`, p.salutation)
    })
    if (!EMAIL_RE.test(form.email.trim())) errors.email = 'email'
    if (form.type === 'PRIVATE') req('phone', form.phone)
    if (form.type === 'COMPANY') {
      req('company.name', form.company.name)
      req('contact.firstName', form.contact.firstName)
      req('contact.lastName', form.contact.lastName)
      req('company.street', form.company.street)
      req('company.postcode', form.company.postcode)
      req('company.city', form.company.city)
      req('phone', form.phone)
      if (form.accidentInsurer) req('insurerMemberNumber', form.insurerMemberNumber)
    }
    if (!form.privacy) errors.privacy = 'required'
    return Object.keys(errors).length === 0
  }
  function continueToSummary() {
    if (!validateDetails()) return false
    if (!form.paymentMethod) form.paymentMethod = form.type === 'COMPANY' ? 'INVOICE' : 'ON_SITE'
    if (form.paymentMethod === 'ONLINE' && totalCents.value === 0) form.paymentMethod = form.type === 'COMPANY' ? 'INVOICE' : 'ON_SITE'
    advance(5)
    return true
  }

  /* ---------- submit ---------- */
  async function submit() {
    if (submitting.value || !selectedSession.value || !form.paymentMethod) return
    submitting.value = true
    submitError.value = ''
    try {
      const company = form.type === 'COMPANY'
      const first = form.participants[0]!
      // A PayPal retry reuses the already created booking instead of booking twice.
      const booking = result.value && form.paymentMethod === 'ONLINE' ? result.value : await $fetch<{ id: string, token: string, reference: string, status: string, totalCents: number }>('/api/bookings', {
        method: 'POST',
        body: {
          sessionId: selectedSession.value.id,
          type: form.type,
          locale: locale.value === 'en' ? 'en' : 'de',
          contactEmail: form.email.trim(),
          contactPhone: form.phone.trim(),
          contactSalutation: company ? form.contact.salutation : first.salutation,
          contactFirstName: company ? form.contact.firstName : first.firstName,
          contactLastName: company ? form.contact.lastName : first.lastName,
          companyName: company ? form.company.name : undefined,
          billingStreet: company ? form.company.street : undefined,
          billingPostcode: company ? form.company.postcode : undefined,
          billingCity: company ? form.company.city : undefined,
          accidentInsurer: company ? form.accidentInsurer : false,
          insurerType: company && form.accidentInsurer ? form.insurerType : undefined,
          insurerMemberNumber: company && form.accidentInsurer ? form.insurerMemberNumber : undefined,
          discountCode: discount.applied ? form.discountCode.trim() : undefined,
          paymentMethod: form.paymentMethod,
          participants: form.participants.map((p) => ({
            salutation: p.salutation || undefined,
            firstName: p.firstName,
            lastName: p.lastName,
            dateOfBirth: p.dateOfBirth,
          })),
        },
      })
      result.value = booking
      if (form.paymentMethod === 'ONLINE') {
        const pp = await $fetch<{ approveUrl: string }>('/api/paypal/create-order', { method: 'POST', body: { token: booking.token } })
        window.location.href = pp.approveUrl
      }
    } catch (e) {
      const err = e as { statusCode?: number, statusMessage?: string, data?: { statusMessage?: string } }
      const msg = err.statusMessage || err.data?.statusMessage || ''
      if (result.value) submitError.value = 'paypal'
      else if (err.statusCode === 409) {
        submitError.value = 'seats'
        await loadSessions()
        sel.sessionId = ''
        maxStep.value = 3
        step.value = 3
      } else if (/discount/i.test(msg)) submitError.value = 'discount'
      else submitError.value = 'generic'
    } finally {
      submitting.value = false
    }
  }

  // reactive() unwraps the refs so components can pass this object around as a prop.
  return reactive({
    step, maxStep, loading, loadError, submitting, submitError, locations, catalog, sessions, paypalEnabled,
    sel, form, discount, errors, result,
    money, dayKey, fmtDate, fmtTime, intlLocale,
    selectedLocation, selectedSession, courseSessions, unitCents, perPersonCents, participantCount,
    subtotalCents, discountTotalCents, totalCents, maxParticipants,
    init, loadSessions, applyDeepLink, goTo, selectLocation, selectCourse, selectSession,
    setType, addParticipant, removeParticipant, applyDiscount, validateDetails, continueToSummary, submit,
  })
}

export type BookingWizard = ReturnType<typeof useBookingWizard>
