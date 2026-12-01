<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>
    <ul class="space-y-3">
      <li v-for="q in rows" :key="q.id" class="border border-line bg-white p-4 text-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="font-semibold text-pine-900">{{ q.organisation }} <span class="text-xs font-normal text-ink-soft">({{ $t(`b2b.form.kind.${q.kind}`) }}<template v-if="q.institutionType"> / {{ $t(`b2b.form.institutionTypes.${q.institutionType}`) }}</template>)</span></p>
            <p>{{ q.contactName }} · <a :href="`mailto:${q.email}`" class="underline">{{ q.email }}</a><template v-if="q.phone"> · {{ q.phone }}</template></p>
            <p class="text-xs text-ink-soft">{{ fmtDateTime(q.createdAt) }}<template v-if="q.participants"> · {{ $t('admin.enquiries.participants', { n: q.participants }) }}</template><template v-if="q.courseSlug"> · {{ courseTitle(q.courseSlug) }}</template><template v-if="q.location"> · {{ q.location }}</template><template v-if="q.preferredDate"> · {{ q.preferredDate }}</template></p>
          </div>
          <div class="flex items-center gap-2">
          <button type="button" class="rounded-full border border-line px-3 py-2 text-xs font-semibold text-red-700 hover:bg-paper-deep" @click="trash(q)">{{ $t('admin.common.delete') }}</button>
          <select :value="q.status" class="rounded-sm border border-line bg-white px-3 py-2 text-sm" :aria-label="$t('admin.common.status')" @change="setStatus(q, ($event.target as HTMLSelectElement).value)">
            <option value="NEW">{{ $t('admin.enquiries.new') }}</option>
            <option value="IN_PROGRESS">{{ $t('admin.enquiries.inProgress') }}</option>
            <option value="DONE">{{ $t('admin.enquiries.done') }}</option>
          </select>
          </div>
        </div>
        <p class="mt-3 whitespace-pre-line">{{ q.message }}</p>
      </li>
      <li v-if="!rows.length" class="text-ink-soft">{{ $t('admin.enquiries.none') }}</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, useAdminFormat } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

interface Enquiry { id: string, kind: string, organisation: string, institutionType: string | null, contactName: string, email: string, phone: string | null, participants: number | null, courseSlug: string | null, location: string | null, preferredDate: string | null, message: string, status: string, createdAt: string }
const { t } = useI18n()
const { title: courseTitle } = useCourseTitles()
const { fmtDateTime } = useAdminFormat()
const rows = ref<Enquiry[]>([])
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

async function load() {
  try { rows.value = await adminFetch<Enquiry[]>('/api/admin/enquiries') } catch (e) { say(errMsg(e, t), true) }
}
async function setStatus(q: Enquiry, status: string) {
  try {
    await adminFetch(`/api/admin/enquiries/${q.id}`, { method: 'PUT', body: { status } })
    q.status = status
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function trash(q: Enquiry) {
  if (!window.confirm(t('admin.enquiries.trashConfirm', { name: q.organisation }))) return
  try {
    await adminFetch(`/api/admin/enquiries/${q.id}`, { method: 'DELETE' })
    await load()
    say(t('admin.trash.moved'))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
