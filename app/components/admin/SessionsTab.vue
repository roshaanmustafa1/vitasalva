<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>

    <div class="mb-6 grid gap-3 border border-line bg-white p-4 sm:grid-cols-3 lg:grid-cols-7">
      <select v-model="neu.courseId" :class="cell" :aria-label="$t('admin.common.course')"><option value="" disabled>{{ $t('admin.common.course') }}</option><option v-for="c in courses" :key="c.id" :value="c.id">{{ courseTitle(c.slug) }}</option></select>
      <select v-model="neu.locationId" :class="cell" :aria-label="$t('admin.common.location')"><option value="" disabled>{{ $t('admin.common.location') }}</option><option v-for="l in locations" :key="l.id" :value="l.id">{{ l.city }}</option></select>
      <input v-model="neu.startsAt" type="datetime-local" :class="cell" :aria-label="$t('admin.sessions.start')" />
      <input v-model="neu.endsAt" type="datetime-local" :class="cell" :aria-label="$t('admin.sessions.end')" />
      <input v-model.number="neu.capacity" type="number" min="1" :placeholder="$t('admin.sessions.seats')" :class="cell" :aria-label="$t('admin.sessions.seats')" />
      <input v-model.number="neu.euro" type="number" min="0" step="0.01" :placeholder="$t('admin.sessions.pricePh')" :class="cell" :aria-label="$t('admin.sessions.price')" />
      <button type="button" class="rounded-full bg-pine-800 px-4 py-2 text-sm font-semibold text-white hover:bg-pine-900" @click="create">{{ $t('admin.sessions.create') }}</button>
    </div>

    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[56rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.sessions.courseLocation') }}</th><th class="p-3">{{ $t('admin.sessions.start') }}</th><th class="p-3">{{ $t('admin.sessions.end') }}</th><th class="p-3">{{ $t('admin.sessions.seatsBooked') }}</th><th class="p-3">{{ $t('admin.sessions.price') }}</th><th class="p-3">{{ $t('admin.common.active') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="s in rows" :key="s.id" class="border-t border-line" :class="{ 'opacity-60': !s.active }">
            <td class="p-3"><span class="font-semibold">{{ courseTitle(s.courseSlug) }}</span><br />{{ s.city }}</td>
            <td class="p-2"><input v-model="s.startLocal" type="datetime-local" :class="cell" /></td>
            <td class="p-2"><input v-model="s.endLocal" type="datetime-local" :class="cell" /></td>
            <td class="p-2"><div class="flex items-center gap-2"><input v-model.number="s.capacity" type="number" min="1" :class="[cell, 'w-20']" /><span class="whitespace-nowrap text-xs text-ink-soft">{{ $t('admin.sessions.taken', { n: s.taken }) }}</span></div></td>
            <td class="p-2"><input v-model.number="s.euro" type="number" min="0" step="0.01" :class="[cell, 'w-24']" /></td>
            <td class="p-2"><input v-model="s.active" type="checkbox" class="accent-pine-800" /></td>
            <td class="whitespace-nowrap p-2">
              <button type="button" :class="btn" @click="save(s)">{{ $t('admin.common.save') }}</button>
              <button type="button" :class="btn" @click="issue(s)">{{ $t('admin.sessions.certificates') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="remove(s)">{{ $t('admin.common.delete') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, fromBerlinLocal, fromCents, toBerlinLocal, toCents } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
interface Course { id: string, slug: string }
interface Loc { id: string, city: string }
interface ApiSession { id: string, courseSlug: string, city: string, startsAt: string, endsAt: string, capacity: number, priceCents: number | null, active: boolean, taken: number }
interface Row extends ApiSession { startLocal: string, endLocal: string, euro: number | null }

const { t } = useI18n()
const cell = 'w-full rounded-sm border border-line bg-paper px-2 py-1.5 text-sm'
const btn = 'mr-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep'
const rows = ref<Row[]>([])
const courses = ref<Course[]>([])
const locations = ref<Loc[]>([])
const neu = reactive({ courseId: '', locationId: '', startsAt: '', endsAt: '', capacity: 20, euro: null as number | null })
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

async function load() {
  const [s, c, l] = await Promise.all([
    adminFetch<ApiSession[]>('/api/admin/sessions'),
    adminFetch<Course[]>('/api/admin/courses'),
    adminFetch<Loc[]>('/api/admin/locations'),
  ])
  courses.value = c
  locations.value = l
  rows.value = s.map((x) => ({ ...x, startLocal: toBerlinLocal(x.startsAt), endLocal: toBerlinLocal(x.endsAt), euro: fromCents(x.priceCents) }))
}
async function create() {
  if (!neu.courseId || !neu.locationId || !neu.startsAt || !neu.endsAt) return say(t('admin.common.fillAll'), true)
  try {
    await adminFetch('/api/admin/sessions', {
      method: 'POST',
      body: { courseId: neu.courseId, locationId: neu.locationId, startsAt: fromBerlinLocal(neu.startsAt), endsAt: fromBerlinLocal(neu.endsAt), capacity: neu.capacity, priceCents: toCents(neu.euro) },
    })
    await load()
    say(t('admin.sessions.created'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function save(s: Row) {
  try {
    await adminFetch(`/api/admin/sessions/${s.id}`, {
      method: 'PUT',
      body: { startsAt: fromBerlinLocal(s.startLocal), endsAt: fromBerlinLocal(s.endLocal), capacity: s.capacity, priceCents: toCents(s.euro), active: s.active },
    })
    await load()
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function remove(s: Row) {
  if (!window.confirm(t('admin.sessions.deleteConfirm'))) return
  try {
    await adminFetch(`/api/admin/sessions/${s.id}`, { method: 'DELETE' })
    await load()
    say(t('admin.common.deleted'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function issue(s: Row) {
  if (!window.confirm(t('admin.sessions.issueConfirm'))) return
  try {
    const r = await adminFetch<{ issued: number }>('/api/certificates/issue', { method: 'POST', body: { sessionId: s.id } })
    say(t('admin.sessions.issued', { n: r.issued }))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
