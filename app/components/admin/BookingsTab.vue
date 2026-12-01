<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>

    <BookingForm v-if="form" :key="form.id ?? 'new'" :mode="form.mode" :booking="form.booking" @saved="onSaved" @close="form = null" />
    <BookingDetail v-if="detail" :booking="detail" @close="detail = null" />

    <form class="mb-4 flex flex-wrap gap-3" @submit.prevent="load">
      <input v-model="q" type="search" :placeholder="$t('admin.bookings.searchPh')" class="min-w-0 flex-1 rounded-sm border border-line bg-white px-3 py-2 text-sm" :aria-label="$t('admin.bookings.search')" />
      <select v-model="status" class="rounded-sm border border-line bg-white px-3 py-2 text-sm" :aria-label="$t('admin.common.status')">
        <option value="">{{ $t('admin.bookings.allStatus') }}</option>
        <option v-for="s in statuses" :key="s" :value="s">{{ $t(`admin.status.${s}`) }}</option>
      </select>
      <button type="submit" class="rounded-full bg-pine-800 px-5 py-2 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('admin.bookings.searchBtn') }}</button>
      <button type="button" class="rounded-full border border-pine-700 px-5 py-2 text-sm font-semibold text-pine-800 hover:bg-paper-deep" @click="form = { mode: 'create' }">{{ $t('admin.bookings.new') }}</button>
      <a :href="exportUrl" class="rounded-full border border-line px-5 py-2 text-sm font-semibold hover:bg-paper-deep" download>{{ $t('admin.bookings.export') }}</a>
    </form>

    <div v-if="selected.length" class="mb-4 flex flex-wrap items-center gap-3 border border-line bg-white p-3 text-sm">
      <span class="font-semibold">{{ $t('admin.bookings.selected', { n: selected.length }) }}</span>
      <button type="button" class="rounded-full border border-red-600 px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50" @click="bulkCancel">{{ $t('admin.bookings.bulkCancel') }}</button>
      <button type="button" class="text-xs font-semibold underline underline-offset-4" @click="selected = []">{{ $t('admin.bookings.clearSelection') }}</button>
    </div>

    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[60rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr>
            <th class="p-3"><input type="checkbox" class="accent-pine-800" :checked="allSelected" :aria-label="$t('admin.bookings.selectAll')" @change="toggleAll(($event.target as HTMLInputElement).checked)" /></th>
            <th class="p-3">{{ $t('admin.bookings.ref') }}</th><th class="p-3">{{ $t('admin.bookings.session') }}</th><th class="p-3">{{ $t('admin.bookings.participants') }}</th><th class="p-3">{{ $t('admin.bookings.contact') }}</th><th class="p-3">{{ $t('admin.common.status') }}</th><th class="p-3">{{ $t('admin.bookings.payment') }}</th><th class="p-3" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in rows" :key="b.id" class="border-t border-line align-top">
            <td class="p-3"><input v-model="selected" type="checkbox" :value="b.id" class="accent-pine-800" :disabled="b.status === 'CANCELLED'" :aria-label="b.reference ?? ''" /></td>
            <td class="p-3 font-semibold">{{ b.reference ?? '–' }}<br /><span class="text-xs font-normal text-ink-soft">{{ b.type === 'COMPANY' ? $t('admin.bookings.company') : $t('admin.bookings.private') }}</span></td>
            <td class="p-3">{{ courseTitle(b.courseSlug) }}<br />{{ b.city }}, {{ fmtDateTime(b.startsAt) }}</td>
            <td class="p-3"><span v-for="p in b.participants" :key="p.id" class="block">{{ p.name }}</span><span v-if="b.companyName" class="block text-xs text-ink-soft">{{ b.companyName }}</span></td>
            <td class="p-3">{{ b.contactEmail }}<br />{{ b.contactPhone }}<span v-if="b.accidentInsurer" class="block text-xs text-ink-soft">{{ b.insurerType }} {{ b.insurerMemberNumber }}</span></td>
            <td class="p-3">{{ $t(`admin.status.${b.status}`) }}</td>
            <td class="p-3">{{ $t(`booking.summary.pay.${b.paymentMethod}`) }} · {{ $t(`booking.manage.payStatus.${b.paymentStatus}`) }}<br />{{ eur(b.totalCents) }}</td>
            <td class="whitespace-nowrap p-3">
              <button type="button" :class="btn" @click="detail = b">{{ $t('admin.bookings.details') }}</button>
              <button type="button" :class="btn" @click="form = { mode: 'edit', id: b.id, booking: b }">{{ $t('admin.bookings.editBtn') }}</button>
              <button v-if="b.status !== 'CONFIRMED'" type="button" :class="btn" @click="update(b, { status: 'CONFIRMED' })">{{ $t('admin.bookings.confirm') }}</button>
              <button v-if="b.status !== 'CANCELLED'" type="button" :class="[btn, 'text-red-700']" @click="cancel(b)">{{ $t('admin.bookings.cancel') }}</button>
              <button v-if="b.paymentStatus !== 'PAID'" type="button" :class="btn" @click="update(b, { paymentStatus: 'PAID' })">{{ $t('admin.bookings.paid') }}</button>
              <button v-if="b.paymentStatus === 'PAID'" type="button" :class="btn" @click="update(b, { paymentStatus: 'REFUNDED' })">{{ $t('admin.bookings.refunded') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="trash(b)">{{ $t('admin.common.delete') }}</button>
            </td>
          </tr>
          <tr v-if="!rows.length"><td colspan="8" class="p-4 text-ink-soft">{{ $t('admin.bookings.none') }}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BookingDetail from '~/components/admin/BookingDetail.vue'
import BookingForm from '~/components/admin/BookingForm.vue'
import { adminFetch, errMsg, useAdminFormat } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

interface Booking {
  id: string, reference: string | null, token: string, type: string, status: string, paymentMethod: string, paymentStatus: string, totalCents: number
  contactEmail: string, contactPhone: string | null, contactFirstName: string | null, contactLastName: string | null, companyName: string | null
  accidentInsurer: boolean, insurerType: string | null, insurerMemberNumber: string | null, discountCode: string | null
  billingStreet: string | null, billingPostcode: string | null, billingCity: string | null, sessionId: string, createdAt: string, locale: string
  courseSlug: string, city: string, startsAt: string, endsAt: string
  participants: Array<{ id: string, name: string, salutation: string | null, firstName: string, lastName: string, dateOfBirth: string, certificate: string | null }>
}
type FormState = { mode: 'create' } | { mode: 'edit', id: string, booking: Booking }

const { t, locale } = useI18n()
const { title: courseTitle } = useCourseTitles()
const { eur, fmtDateTime } = useAdminFormat()
const statuses = ['PENDING', 'CONFIRMED', 'CANCELLED'] as const
const btn = 'mr-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep'
const rows = ref<Booking[]>([])
const form = ref<(FormState & { id?: string, booking?: Booking }) | null>(null)
const detail = ref<Booking | null>(null)
const selected = ref<string[]>([])
const q = ref('')
const status = ref('')
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

/** Export uses the same filters as the list; the session cookie authenticates the download. */
const exportUrl = computed(() => {
  const p = new URLSearchParams({ lang: locale.value === 'en' ? 'en' : 'de' })
  if (q.value.trim()) p.set('q', q.value.trim())
  if (status.value) p.set('status', status.value)
  return `/api/admin/bookings/export?${p.toString()}`
})
const selectable = computed(() => rows.value.filter((b) => b.status !== 'CANCELLED').map((b) => b.id))
const allSelected = computed(() => selectable.value.length > 0 && selectable.value.every((id) => selected.value.includes(id)))
const toggleAll = (on: boolean) => { selected.value = on ? [...selectable.value] : [] }

async function load() {
  try {
    rows.value = await adminFetch<Booking[]>('/api/admin/bookings', { query: { q: q.value, status: status.value } })
    selected.value = selected.value.filter((id) => selectable.value.includes(id))
  } catch (e) { say(errMsg(e, t), true) }
}
async function update(b: Booking, body: Record<string, string>) {
  try {
    await adminFetch(`/api/admin/bookings/${b.id}`, { method: 'PUT', body })
    await load()
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
function cancel(b: Booking) {
  if (window.confirm(t('admin.bookings.cancelConfirm', { ref: b.reference ?? '' }))) update(b, { status: 'CANCELLED' })
}
async function bulkCancel() {
  if (!window.confirm(t('admin.bookings.bulkConfirm', { n: selected.value.length }))) return
  try {
    const r = await adminFetch<{ cancelled: number }>('/api/admin/bookings/bulk-cancel', { method: 'POST', body: { ids: selected.value } })
    selected.value = []
    await load()
    say(t('admin.bookings.bulkDone', { n: r.cancelled }))
  } catch (e) { say(errMsg(e, t), true) }
}
async function trash(b: Booking) {
  if (!window.confirm(t('admin.bookings.trashConfirm', { ref: b.reference ?? '' }))) return
  try {
    await adminFetch(`/api/admin/bookings/${b.id}`, { method: 'DELETE' })
    await load()
    say(t('admin.trash.moved'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function onSaved(m: string) {
  form.value = null
  await load()
  say(m)
}
onMounted(load)
</script>
