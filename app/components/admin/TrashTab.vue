<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>
    <p class="mb-4 text-sm text-ink-soft">{{ $t('admin.trash.help') }}</p>

    <h2 class="mb-2 font-display text-lg font-semibold text-pine-900">{{ $t('admin.tabs.bookings') }}</h2>
    <div class="mb-8 overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.bookings.ref') }}</th><th class="p-3">{{ $t('admin.bookings.session') }}</th><th class="p-3">{{ $t('admin.bookings.participants') }}</th><th class="p-3">{{ $t('admin.trash.deletedAt') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="b in bookings" :key="b.id" class="border-t border-line align-top">
            <td class="p-3 font-semibold">{{ b.reference ?? '–' }}</td>
            <td class="p-3">{{ courseTitle(b.courseSlug) }}<br />{{ b.city }}, {{ fmtDateTime(b.startsAt) }}</td>
            <td class="p-3"><span v-for="p in b.participants" :key="p.id" class="block">{{ p.name }}</span></td>
            <td class="p-3">{{ b.deletedAt ? fmtDateTime(b.deletedAt) : '' }}</td>
            <td class="whitespace-nowrap p-3">
              <button v-if="b.paymentStatus === 'PAID'" type="button" :class="btn" @click="refund(b)">{{ $t('admin.trash.markRefunded') }}</button>
              <button type="button" :class="btn" @click="act('bookings', b.id, 'restore', b.reference)">{{ $t('admin.trash.restore') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="act('bookings', b.id, 'permanent', b.reference)">{{ $t('admin.trash.permanent') }}</button>
            </td>
          </tr>
          <tr v-if="!bookings.length"><td colspan="5" class="p-4 text-ink-soft">{{ $t('admin.trash.empty') }}</td></tr>
        </tbody>
      </table>
    </div>

    <h2 class="mb-2 font-display text-lg font-semibold text-pine-900">{{ $t('admin.tabs.codes') }}</h2>
    <div class="mb-8 overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[32rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">Code</th><th class="p-3">{{ $t('admin.codes.used') }}</th><th class="p-3">{{ $t('admin.trash.deletedAt') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="c in codes" :key="c.id" class="border-t border-line">
            <td class="p-3 font-semibold">{{ c.code }}</td>
            <td class="p-3">{{ c.uses }}</td>
            <td class="p-3">{{ c.deletedAt ? fmtDateTime(c.deletedAt) : '' }}</td>
            <td class="whitespace-nowrap p-3">
              <button type="button" :class="btn" @click="act('codes', c.id, 'restore', c.code)">{{ $t('admin.trash.restore') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="act('codes', c.id, 'permanent', c.code)">{{ $t('admin.trash.permanent') }}</button>
            </td>
          </tr>
          <tr v-if="!codes.length"><td colspan="4" class="p-4 text-ink-soft">{{ $t('admin.trash.empty') }}</td></tr>
        </tbody>
      </table>
    </div>

    <h2 class="mb-2 font-display text-lg font-semibold text-pine-900">{{ $t('admin.tabs.enquiries') }}</h2>
    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[32rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.trash.enquiry') }}</th><th class="p-3">{{ $t('admin.bookings.contact') }}</th><th class="p-3">{{ $t('admin.trash.deletedAt') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="q in enquiries" :key="q.id" class="border-t border-line align-top">
            <td class="p-3 font-semibold">{{ q.organisation }}</td>
            <td class="p-3">{{ q.contactName }}<br />{{ q.email }}</td>
            <td class="p-3">{{ q.deletedAt ? fmtDateTime(q.deletedAt) : '' }}</td>
            <td class="whitespace-nowrap p-3">
              <button type="button" :class="btn" @click="act('enquiries', q.id, 'restore', q.organisation)">{{ $t('admin.trash.restore') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="act('enquiries', q.id, 'permanent', q.organisation)">{{ $t('admin.trash.permanent') }}</button>
            </td>
          </tr>
          <tr v-if="!enquiries.length"><td colspan="4" class="p-4 text-ink-soft">{{ $t('admin.trash.empty') }}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, useAdminFormat } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

interface TrashedBooking { id: string, reference: string | null, courseSlug: string, city: string, startsAt: string, deletedAt: string | null, paymentStatus: string, participants: Array<{ id: string, name: string }> }
interface TrashedCode { id: string, code: string, uses: number, deletedAt: string | null }
interface TrashedEnquiry { id: string, organisation: string, contactName: string, email: string, deletedAt: string | null }

const { t } = useI18n()
const { title: courseTitle } = useCourseTitles()
const { fmtDateTime } = useAdminFormat()
const btn = 'mr-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep'
const bookings = ref<TrashedBooking[]>([])
const codes = ref<TrashedCode[]>([])
const enquiries = ref<TrashedEnquiry[]>([])
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

async function load() {
  try {
    const [b, c, q] = await Promise.all([
      adminFetch<TrashedBooking[]>('/api/admin/bookings', { query: { trash: '1' } }),
      adminFetch<TrashedCode[]>('/api/admin/codes', { query: { trash: '1' } }),
      adminFetch<TrashedEnquiry[]>('/api/admin/enquiries', { query: { trash: '1' } }),
    ])
    bookings.value = b
    codes.value = c
    enquiries.value = q
  } catch (e) { say(errMsg(e, t), true) }
}

/** Restore (POST …/restore) or delete permanently (DELETE …/permanent) an item of the Trash. */
async function act(kind: 'bookings' | 'codes' | 'enquiries', id: string, action: 'restore' | 'permanent', label: string | null) {
  if (action === 'permanent' && !window.confirm(t('admin.trash.permanentConfirm', { ref: label ?? '' }))) return
  try {
    await adminFetch(`/api/admin/${kind}/${id}/${action}`, { method: action === 'restore' ? 'POST' : 'DELETE' })
    await load()
    say(action === 'restore' ? t('admin.trash.restored') : t('admin.common.deleted'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function refund(b: TrashedBooking) {
  try {
    await adminFetch(`/api/admin/bookings/${b.id}`, { method: 'PUT', body: { paymentStatus: 'REFUNDED' } })
    await load()
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
