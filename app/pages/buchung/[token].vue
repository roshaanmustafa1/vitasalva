<template>
  <div>
    <div class="bg-pine-900 text-paper">
      <div class="layout-full py-14 lg:py-16">
        <p class="text-xs font-semibold uppercase tracking-[0.22em] text-sage">{{ $t('booking.manage.eyebrow') }}</p>
        <h1 class="mt-3 font-display text-3xl font-semibold sm:text-4xl">{{ $t('booking.manage.title') }}</h1>
      </div>
    </div>

    <section class="bg-paper-deep">
      <div class="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <p v-if="loading" class="text-sm text-ink-soft" role="status">{{ $t('booking.loading') }}</p>
        <p v-else-if="notFound" class="border border-line bg-white p-6 text-sm font-semibold text-red-700" role="alert">{{ $t('booking.manage.notFound') }}</p>

        <div v-else-if="booking" class="space-y-6">
          <p v-if="notice" class="border p-4 text-sm font-semibold" :class="noticeBad ? 'border-red-300 bg-red-50 text-red-800' : 'border-pine-600 bg-white text-pine-900'" :role="noticeBad ? 'alert' : 'status'">{{ notice }}</p>

          <div class="border border-line bg-white p-6">
            <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('booking.done.reference') }}</p>
            <p class="font-display text-2xl font-semibold tracking-wider text-pine-900">{{ booking.reference }}</p>
            <p class="mt-2 inline-block rounded-full bg-sage/40 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-pine-900">{{ $t(`booking.manage.status.${booking.status}`) }}</p>
            <dl class="mt-5 divide-y divide-line text-sm">
              <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.course') }}</dt><dd class="font-semibold text-pine-900">{{ courseTitle(booking.session.courseSlug) }}</dd></div>
              <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.date') }}</dt><dd>{{ fmtDate(booking.session.startsAt) }}, {{ fmtTime(booking.session.startsAt) }}–{{ fmtTime(booking.session.endsAt) }}</dd></div>
              <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.place') }}</dt><dd>{{ booking.session.street }}, {{ booking.session.postcode }} {{ booking.session.city }}</dd></div>
              <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.participants') }}</dt><dd><span v-for="(p, i) in booking.participants" :key="i" class="block">{{ p.firstName }} {{ p.lastName }}</span></dd></div>
              <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.total') }}</dt><dd>{{ money(booking.totalCents) }} · {{ $t(`booking.summary.pay.${booking.paymentMethod}`) }} ({{ $t(`booking.manage.payStatus.${booking.paymentStatus}`) }})</dd></div>
            </dl>
          </div>

          <!-- Certificates (available after the course) -->
          <div v-if="certs.some((c) => c.code)" class="border border-line bg-white p-6">
            <h2 class="font-display text-lg font-semibold text-pine-900">{{ $t('cert.manageTitle') }}</h2>
            <ul class="mt-3 space-y-2 text-sm">
              <li v-for="c in certs.filter((x) => x.code)" :key="c.code!" class="flex flex-wrap items-center justify-between gap-2 border border-line p-3">
                <span class="font-semibold text-pine-900">{{ c.name }}</span>
                <a :href="`/api/certificates/${encodeURIComponent(c.code!)}/pdf`" target="_blank" rel="noopener" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('cert.download') }}</a>
              </li>
            </ul>
          </div>

          <!-- PayPal retry -->
          <div v-if="booking.status === 'PENDING' && booking.paymentMethod === 'ONLINE' && booking.paymentStatus === 'OPEN'" class="border border-line bg-white p-6">
            <p class="text-sm text-ink-soft">{{ $t('booking.manage.payPending') }}</p>
            <button type="button" class="mt-3 rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy" @click="retryPayment">{{ $t('booking.manage.payNow') }}</button>
          </div>

          <!-- Change / cancel -->
          <div v-if="booking.status !== 'CANCELLED'" class="border border-line bg-white p-6">
            <p v-if="!booking.canChange" class="text-sm text-ink-soft">{{ $t('booking.manage.deadline') }}</p>
            <template v-else>
              <h2 class="font-display text-lg font-semibold text-pine-900">{{ $t('booking.manage.rescheduleTitle') }}</h2>
              <p v-if="!alternatives.length" class="mt-2 text-sm text-ink-soft">{{ $t('booking.manage.noAlternatives') }}</p>
              <ul v-else class="mt-3 space-y-2">
                <li v-for="s in alternatives" :key="s.id">
                  <button type="button" class="flex w-full flex-wrap items-center justify-between gap-2 border border-line p-3 text-left text-sm hover:border-pine-600 disabled:opacity-60" :disabled="busy" @click="reschedule(s.id)">
                    <span class="font-semibold text-pine-900">{{ fmtDate(s.startsAt) }}, {{ fmtTime(s.startsAt) }}–{{ fmtTime(s.endsAt) }}</span>
                    <span class="text-ink-soft">{{ s.city }} · {{ $t('booking.date.seats', { n: s.spotsLeft }, s.spotsLeft) }}</span>
                  </button>
                </li>
              </ul>

              <h2 class="mt-8 font-display text-lg font-semibold text-pine-900">{{ $t('booking.manage.cancelTitle') }}</h2>
              <p class="mt-2 text-sm text-ink-soft">{{ $t('booking.manage.cancelText') }}</p>
              <template v-if="!confirmCancel">
                <button type="button" class="mt-3 rounded-full border border-red-600 px-6 py-3 text-sm font-semibold text-red-700 hover:bg-red-50" @click="confirmCancel = true">{{ $t('booking.manage.cancel') }}</button>
              </template>
              <div v-else class="mt-3 flex flex-wrap items-center gap-3">
                <span class="text-sm font-semibold text-red-700">{{ $t('booking.manage.cancelConfirm') }}</span>
                <button type="button" class="rounded-full bg-red-700 px-6 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60" :disabled="busy" @click="cancel">{{ $t('booking.manage.cancelYes') }}</button>
                <button type="button" class="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:bg-paper-deep" @click="confirmCancel = false">{{ $t('booking.manage.cancelNo') }}</button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApiSession } from '~/composables/useBookingWizard'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
interface ManagedBooking {
  reference: string
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  paymentMethod: 'ON_SITE' | 'INVOICE' | 'ONLINE'
  paymentStatus: 'OPEN' | 'PAID' | 'REFUNDED'
  totalCents: number
  participants: Array<{ firstName: string, lastName: string }>
  session: { id: string, courseSlug: string, city: string, street: string, postcode: string, startsAt: string, endsAt: string }
  canChange: boolean
}

const { t, locale } = useI18n()
const route = useRoute()
const token = String(route.params.token)
const intl = computed(() => (locale.value === 'en' ? 'en-GB' : 'de-DE'))
const TZ = 'Europe/Berlin'
const money = (c: number) => new Intl.NumberFormat(intl.value, { style: 'currency', currency: 'EUR' }).format(c / 100)
const fmtDate = (iso: string) => new Intl.DateTimeFormat(intl.value, { dateStyle: 'full', timeZone: TZ }).format(new Date(iso))
const fmtTime = (iso: string) => new Intl.DateTimeFormat(intl.value, { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso))

useHead(() => ({ title: t('booking.manage.title'), htmlAttrs: { lang: locale.value }, meta: [{ name: 'robots', content: 'noindex, nofollow' }] }))

const booking = ref<ManagedBooking | null>(null)
const alternatives = ref<ApiSession[]>([])
const certs = ref<Array<{ name: string, code: string | null }>>([])
const loading = ref(true)
const notFound = ref(false)
const busy = ref(false)
const notice = ref('')
const noticeBad = ref(false)
const confirmCancel = ref(false)

function say(key: string, bad = false) {
  notice.value = t(key)
  noticeBad.value = bad
}

async function load() {
  try {
    booking.value = await $fetch<ManagedBooking>(`/api/bookings/${encodeURIComponent(token)}`)
    certs.value = await $fetch<Array<{ name: string, code: string | null }>>(`/api/bookings/${encodeURIComponent(token)}/certificates`).catch(() => [])
    if (booking.value.status !== 'CANCELLED' && booking.value.canChange) {
      const all = await $fetch<ApiSession[]>('/api/courses', { query: { course: booking.value.session.courseSlug } })
      const need = booking.value.participants.length
      alternatives.value = all.filter((s) => s.id !== booking.value!.session.id && s.spotsLeft >= need)
    } else {
      alternatives.value = []
    }
  } catch {
    notFound.value = true
  }
}

async function capturePaypal(orderId: string) {
  try {
    await $fetch('/api/paypal/capture', { method: 'POST', body: { token, orderId } })
    say('booking.manage.paid')
  } catch {
    say('booking.manage.payFailed', true)
  }
}

async function retryPayment() {
  busy.value = true
  try {
    const r = await $fetch<{ approveUrl: string }>('/api/paypal/create-order', { method: 'POST', body: { token } })
    window.location.href = r.approveUrl
  } catch {
    say('booking.errors.submit.paypal', true)
    busy.value = false
  }
}

async function reschedule(sessionId: string) {
  busy.value = true
  try {
    await $fetch(`/api/bookings/${encodeURIComponent(token)}/reschedule`, { method: 'POST', body: { sessionId } })
    await load()
    say('booking.manage.rescheduled')
  } catch {
    say('booking.manage.changeFailed', true)
    await load()
  } finally {
    busy.value = false
  }
}

async function cancel() {
  busy.value = true
  try {
    await $fetch(`/api/bookings/${encodeURIComponent(token)}/cancel`, { method: 'POST' })
    confirmCancel.value = false
    await load()
    say('booking.manage.cancelled')
  } catch {
    say('booking.manage.changeFailed', true)
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  // PayPal redirect flow: PayPal appends ?token=<orderId> (the booking token is the path param).
  if (route.query.paypal === 'return' && typeof route.query.token === 'string') await capturePaypal(route.query.token)
  else if (route.query.paypal === 'cancel') say('booking.manage.payCancelled', true)
  await load()
  loading.value = false
})
</script>
