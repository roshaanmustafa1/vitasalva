<template>
  <form class="mb-6 space-y-5 border border-line bg-white p-5" novalidate @submit.prevent="submit">
    <h2 class="font-display text-lg font-semibold text-pine-900">{{ mode === 'create' ? $t('admin.bookings.new') : $t('admin.bookings.edit', { ref: booking?.reference ?? '' }) }}</h2>

    <div class="grid gap-4 sm:grid-cols-2">
      <label class="block text-sm font-semibold">{{ $t('admin.bookings.session') }}
        <select v-model="f.sessionId" :class="inp">
          <option value="" disabled>–</option>
          <option v-for="s in sessionOptions" :key="s.id" :value="s.id">{{ sessionLabel(s) }}</option>
        </select>
      </label>
      <fieldset v-if="mode === 'create'" class="text-sm">
        <legend class="mb-1 font-semibold">{{ $t('booking.details.type') }}</legend>
        <label v-for="t in (['PRIVATE', 'COMPANY'] as const)" :key="t" class="mr-4 inline-flex items-center gap-2">
          <input v-model="f.type" type="radio" :value="t" class="accent-pine-800" /> {{ $t(t === 'PRIVATE' ? 'booking.details.private' : 'booking.details.company') }}
        </label>
      </fieldset>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <label class="block text-sm font-semibold">{{ $t('booking.details.email') }} *<input v-model="f.contactEmail" type="email" :class="inp" /></label>
      <label class="block text-sm font-semibold">{{ $t('booking.details.phone') }}<input v-model="f.contactPhone" type="tel" :class="inp" /></label>
    </div>

    <div v-if="f.type === 'COMPANY'" class="space-y-4 border border-line bg-paper-deep p-4">
      <label class="block text-sm font-semibold">{{ $t('booking.details.companyName') }}<input v-model="f.companyName" type="text" :class="inp" /></label>
      <div class="grid gap-4 sm:grid-cols-3">
        <label class="block text-sm font-semibold sm:col-span-3">{{ $t('booking.details.street') }}<input v-model="f.billingStreet" type="text" :class="inp" /></label>
        <label class="block text-sm font-semibold">{{ $t('booking.details.postcode') }}<input v-model="f.billingPostcode" type="text" :class="inp" /></label>
        <label class="block text-sm font-semibold sm:col-span-2">{{ $t('booking.details.city') }}<input v-model="f.billingCity" type="text" :class="inp" /></label>
      </div>
      <label class="flex items-center gap-2 text-sm"><input v-model="f.accidentInsurer" type="checkbox" class="accent-pine-800" /> {{ $t('booking.details.accidentInsurer') }}</label>
      <div v-if="f.accidentInsurer" class="grid gap-4 sm:grid-cols-2">
        <label class="block text-sm font-semibold">{{ $t('booking.details.insurerType') }}
          <select v-model="f.insurerType" :class="inp"><option v-for="i in insurers" :key="i" :value="i">{{ $t(`booking.details.insurer.${i}`) }}</option></select>
        </label>
        <label class="block text-sm font-semibold">{{ $t('booking.details.memberNumber') }}<input v-model="f.insurerMemberNumber" type="text" :class="inp" /></label>
      </div>
    </div>

    <div class="space-y-3">
      <p class="text-sm font-semibold">{{ $t('admin.bookings.participants') }}</p>
      <div v-for="(p, i) in f.participants" :key="p.id ?? i" class="grid gap-3 border border-line p-3 sm:grid-cols-5">
        <select v-model="p.salutation" :class="inp" :aria-label="$t('booking.details.salutation')">
          <option value="">–</option>
          <option v-for="s in salutations" :key="s" :value="s">{{ $t(`booking.details.sal.${s}`) }}</option>
        </select>
        <input v-model="p.firstName" type="text" :placeholder="$t('booking.details.firstName')" :class="inp" :aria-label="$t('booking.details.firstName')" />
        <input v-model="p.lastName" type="text" :placeholder="$t('booking.details.lastName')" :class="inp" :aria-label="$t('booking.details.lastName')" />
        <input v-model="p.dateOfBirth" type="date" :class="inp" :aria-label="$t('booking.details.dob')" />
        <button v-if="mode === 'create' && f.type === 'COMPANY' && f.participants.length > 1" type="button" class="text-sm font-semibold text-red-700" @click="f.participants.splice(i, 1)">{{ $t('booking.details.remove') }}</button>
      </div>
      <button v-if="mode === 'create' && f.type === 'COMPANY'" type="button" class="rounded-full border border-pine-700 px-4 py-2 text-sm font-semibold text-pine-800 hover:bg-paper-deep" @click="f.participants.push(blank())">{{ $t('booking.details.addParticipant') }}</button>
      <p v-if="mode === 'edit'" class="text-xs text-ink-soft">{{ $t('admin.bookings.certNote') }}</p>
    </div>

    <div v-if="mode === 'create'" class="grid gap-4 sm:grid-cols-4">
      <label class="block text-sm font-semibold">{{ $t('booking.summary.payment') }}
        <select v-model="f.paymentMethod" :class="inp">
          <option value="ON_SITE">{{ $t('booking.summary.pay.ON_SITE') }}</option>
          <option v-if="f.type === 'COMPANY'" value="INVOICE">{{ $t('booking.summary.pay.INVOICE') }}</option>
        </select>
      </label>
      <label class="block text-sm font-semibold">{{ $t('admin.bookings.paymentStatus') }}
        <select v-model="f.paymentStatus" :class="inp"><option value="OPEN">{{ $t('booking.manage.payStatus.OPEN') }}</option><option value="PAID">{{ $t('booking.manage.payStatus.PAID') }}</option></select>
      </label>
      <label class="block text-sm font-semibold">{{ $t('booking.details.discount') }}<input v-model="f.discountCode" type="text" :class="[inp, 'uppercase']" /></label>
      <label class="block text-sm font-semibold">{{ $t('admin.bookings.emailLanguage') }}
        <select v-model="f.locale" :class="inp"><option value="de">Deutsch</option><option value="en">English</option></select>
      </label>
    </div>
    <p v-if="mode === 'create'" class="text-xs text-ink-soft">{{ $t('admin.bookings.createNote') }}</p>

    <p v-if="error" class="text-sm font-semibold text-red-700" role="alert">{{ error }}</p>
    <div class="flex flex-wrap gap-3">
      <button type="submit" class="rounded-full bg-pine-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy">{{ mode === 'create' ? $t('admin.common.create') : $t('admin.common.save') }}</button>
      <button type="button" class="rounded-full border border-line px-6 py-2.5 text-sm font-semibold hover:bg-paper-deep" @click="$emit('close')">{{ $t('admin.common.close') }}</button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, dateInput, useAdminFormat } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
interface Person { id?: string, salutation: string, firstName: string, lastName: string, dateOfBirth: string }
interface BookingRow {
  id: string, reference: string | null, type: string, contactEmail: string, contactPhone: string | null, companyName: string | null
  billingStreet: string | null, billingPostcode: string | null, billingCity: string | null, accidentInsurer: boolean
  insurerType: string | null, insurerMemberNumber: string | null, sessionId: string
  participants: Array<{ id: string, salutation: string | null, firstName: string, lastName: string, dateOfBirth: string }>
}
interface SessionOpt { id: string, courseSlug: string, city: string, startsAt: string, spotsLeft: number, active: boolean }

const props = defineProps<{ mode: 'create' | 'edit', booking?: BookingRow }>()
const emit = defineEmits<{ (e: 'saved', msg: string): void, (e: 'close'): void }>()
const { t } = useI18n()
const { fmtDateTime } = useAdminFormat()

const inp = 'mt-1 w-full rounded-sm border border-line bg-paper px-3 py-2 text-sm font-normal'
const salutations = ['mr', 'ms', 'diverse'] as const
const insurers = ['BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER'] as const
const blank = (): Person => ({ salutation: '', firstName: '', lastName: '', dateOfBirth: '' })

const b = props.booking
const f = reactive({
  sessionId: b?.sessionId ?? '',
  type: (b?.type ?? 'PRIVATE') as 'PRIVATE' | 'COMPANY',
  contactEmail: b?.contactEmail ?? '',
  contactPhone: b?.contactPhone ?? '',
  companyName: b?.companyName ?? '',
  billingStreet: b?.billingStreet ?? '',
  billingPostcode: b?.billingPostcode ?? '',
  billingCity: b?.billingCity ?? '',
  accidentInsurer: b?.accidentInsurer ?? false,
  insurerType: (b?.insurerType ?? 'BG') as string,
  insurerMemberNumber: b?.insurerMemberNumber ?? '',
  paymentMethod: 'ON_SITE' as 'ON_SITE' | 'INVOICE',
  paymentStatus: 'OPEN' as 'OPEN' | 'PAID',
  discountCode: '',
  locale: 'de' as 'de' | 'en',
  participants: (b?.participants.map((p) => ({ id: p.id, salutation: p.salutation ?? '', firstName: p.firstName, lastName: p.lastName, dateOfBirth: dateInput(p.dateOfBirth) })) ?? [blank()]) as Person[],
})
const sessions = ref<SessionOpt[]>([])
const busy = ref(false)
const error = ref('')

/** Only active sessions with free seats (the booking's own session stays selectable when editing). */
const sessionOptions = computed(() =>
  sessions.value.filter((s) => s.id === props.booking?.sessionId || (s.active && s.spotsLeft > 0)),
)
const sessionLabel = (s: SessionOpt) =>
  `${courseTitle(s.courseSlug)} · ${s.city} · ${fmtDateTime(s.startsAt)} · ${t('booking.date.seats', { n: s.spotsLeft }, s.spotsLeft)}`

onMounted(async () => {
  sessions.value = await adminFetch<SessionOpt[]>('/api/admin/sessions', { query: { upcoming: '1' } })
})

async function submit() {
  error.value = ''
  if (!f.sessionId || !f.contactEmail.trim() || f.participants.some((p) => !p.firstName.trim() || !p.lastName.trim() || !p.dateOfBirth)) {
    error.value = t('admin.common.fillAll')
    return
  }
  const people = f.participants.map((p) => ({ ...(p.id ? { id: p.id } : {}), salutation: p.salutation || null, firstName: p.firstName, lastName: p.lastName, dateOfBirth: p.dateOfBirth }))
  busy.value = true
  try {
    const company = f.type === 'COMPANY'
    const shared = {
      contactEmail: f.contactEmail,
      contactPhone: f.contactPhone || null,
      companyName: company ? f.companyName : undefined,
      billingStreet: company ? f.billingStreet || null : undefined,
      billingPostcode: company ? f.billingPostcode || null : undefined,
      billingCity: company ? f.billingCity || null : undefined,
      accidentInsurer: company ? f.accidentInsurer : undefined,
      insurerType: company && f.accidentInsurer ? f.insurerType : undefined,
      insurerMemberNumber: company && f.accidentInsurer ? f.insurerMemberNumber || null : undefined,
      sessionId: f.sessionId,
      participants: people,
    }
    if (props.mode === 'create') {
      await adminFetch('/api/admin/bookings', { method: 'POST', body: { ...shared, type: f.type, paymentMethod: f.paymentMethod, paymentStatus: f.paymentStatus, discountCode: f.discountCode || undefined, locale: f.locale } })
      emit('saved', t('admin.bookings.created'))
    } else {
      await adminFetch(`/api/admin/bookings/${props.booking!.id}`, { method: 'PUT', body: shared })
      emit('saved', t('admin.common.saved'))
    }
  } catch (e) {
    error.value = errMsg(e, t)
  } finally {
    busy.value = false
  }
}
</script>
