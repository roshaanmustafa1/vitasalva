<template>
  <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" :aria-label="$t('admin.detail.title', { ref: booking.reference ?? '' })" @click.self="$emit('close')" @keydown.esc="$emit('close')">
    <div ref="panel" tabindex="-1" class="my-8 w-full max-w-3xl border border-line bg-white p-6 focus:outline-none">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('admin.detail.title', { ref: booking.reference ?? '–' }) }}</h2>
          <p class="mt-1 inline-block rounded-full bg-sage/40 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-pine-900">{{ $t(`admin.status.${booking.status}`) }}</p>
        </div>
        <button type="button" class="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-paper-deep" @click="$emit('close')">{{ $t('admin.common.close') }}</button>
      </div>

      <dl class="mt-5 divide-y divide-line text-sm">
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.bookings.session') }}</dt>
          <dd>{{ courseTitle(booking.courseSlug) }}<br />{{ booking.city }} · {{ fmtDateTime(booking.startsAt) }}–{{ fmtDateTime(booking.endsAt) }}</dd>
        </div>
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.detail.type') }}</dt>
          <dd>{{ booking.type === 'COMPANY' ? $t('admin.bookings.company') : $t('admin.bookings.private') }}<template v-if="booking.companyName"> · {{ booking.companyName }}</template></dd>
        </div>
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.bookings.contact') }}</dt>
          <dd>
            <template v-if="booking.contactFirstName || booking.contactLastName">{{ booking.contactFirstName }} {{ booking.contactLastName }}<br /></template>
            {{ booking.contactEmail }}<template v-if="booking.contactPhone"> · {{ booking.contactPhone }}</template>
            <template v-if="booking.billingStreet"><br />{{ booking.billingStreet }}, {{ booking.billingPostcode }} {{ booking.billingCity }}</template>
          </dd>
        </div>
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.bookings.payment') }}</dt>
          <dd>
            {{ $t(`booking.summary.pay.${booking.paymentMethod}`) }} · {{ $t(`booking.manage.payStatus.${booking.paymentStatus}`) }} · <span class="font-semibold">{{ eur(booking.totalCents) }}</span>
            <template v-if="booking.discountCode"><br />{{ $t('admin.detail.discount') }}: {{ booking.discountCode }}</template>
            <template v-if="booking.accidentInsurer"><br />{{ $t(`booking.details.insurer.${booking.insurerType ?? 'OTHER'}`) }} · {{ booking.insurerMemberNumber }}</template>
          </dd>
        </div>
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.detail.created') }}</dt>
          <dd>{{ fmtDateTime(booking.createdAt) }} · {{ booking.locale === 'en' ? 'English' : 'Deutsch' }}</dd>
        </div>
        <div class="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]">
          <dt class="font-semibold text-ink-soft">{{ $t('admin.detail.manageLink') }}</dt>
          <dd><NuxtLink :to="localePath(`/buchung/${booking.token}`)" target="_blank" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('account.manage') }}</NuxtLink></dd>
        </div>
      </dl>

      <h3 class="mt-6 font-display text-base font-semibold text-pine-900">{{ $t('admin.bookings.participants') }}</h3>
      <ul class="mt-2 divide-y divide-line border border-line text-sm">
        <li v-for="p in booking.participants" :key="p.id" class="flex flex-wrap items-center justify-between gap-2 p-3">
          <span><span class="font-semibold">{{ p.name }}</span> · {{ $t('booking.details.dob') }}: {{ dateOnly(p.dateOfBirth) }}</span>
          <a v-if="p.certificate" :href="`/api/certificates/${encodeURIComponent(p.certificate)}/pdf`" target="_blank" rel="noopener" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('admin.detail.certificate') }}</a>
          <span v-else class="text-xs text-ink-soft">{{ $t('admin.detail.noCertificate') }}</span>
        </li>
      </ul>

      <h3 class="mt-6 font-display text-base font-semibold text-pine-900">{{ $t('admin.detail.history') }}</h3>
      <ul class="mt-2 space-y-1 text-sm">
        <li v-for="a in log" :key="a.id" class="flex flex-wrap gap-x-3 border-b border-line py-1.5">
          <span class="text-ink-soft">{{ fmtDateTime(a.at) }}</span><span class="font-semibold">{{ $t(`admin.audit.actions.${a.action}`) }}</span><span class="text-ink-soft">{{ a.adminEmail }}</span><span v-if="a.details">{{ a.details }}</span>
        </li>
        <li v-if="!log.length" class="text-ink-soft">{{ $t('admin.audit.none') }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { onMounted, ref } from 'vue'
import { adminFetch, dateInput, useAdminFormat } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

interface Detail {
  id: string, reference: string | null, token: string, type: string, status: string, paymentMethod: string, paymentStatus: string, totalCents: number
  contactEmail: string, contactPhone: string | null, contactFirstName: string | null, contactLastName: string | null, companyName: string | null
  billingStreet: string | null, billingPostcode: string | null, billingCity: string | null, accidentInsurer: boolean, insurerType: string | null, insurerMemberNumber: string | null
  discountCode: string | null, createdAt: string, locale: string, courseSlug: string, city: string, startsAt: string, endsAt: string
  participants: Array<{ id: string, name: string, dateOfBirth: string, certificate: string | null }>
}
interface LogRow { id: string, at: string, adminEmail: string, action: string, details: string | null }

const props = defineProps<{ booking: Detail }>()
defineEmits<{ (e: 'close'): void }>()
const localePath = useLocalePath()
const { title: courseTitle } = useCourseTitles()
const { eur, fmtDateTime } = useAdminFormat()
const log = ref<LogRow[]>([])
const panel = ref<HTMLElement | null>(null)
const dateOnly = (iso: string) => dateInput(iso)

onMounted(async () => {
  panel.value?.focus()
  try {
    log.value = await adminFetch<LogRow[]>('/api/admin/audit', { query: { bookingId: props.booking.id, limit: '20' } })
  } catch { /* history is optional */ }
})
</script>
