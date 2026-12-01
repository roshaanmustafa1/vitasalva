<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>

    <form class="mb-6 space-y-4 border border-line bg-white p-5" novalidate @submit.prevent="create">
      <h2 class="font-display text-lg font-semibold text-pine-900">{{ $t('admin.courses.new') }}</h2>
      <div class="grid gap-4 sm:grid-cols-3">
        <label class="block text-sm font-semibold">{{ $t('admin.courses.slug') }} *<input v-model="neu.slug" type="text" placeholder="first-aid-refresher" :class="inp" /></label>
        <label class="block text-sm font-semibold">{{ $t('admin.courses.titleDe') }} *<input v-model="neu.titleDe" type="text" :class="inp" /></label>
        <label class="block text-sm font-semibold">{{ $t('admin.courses.titleEn') }} *<input v-model="neu.titleEn" type="text" :class="inp" /></label>
        <label class="block text-sm font-semibold">{{ $t('admin.courses.blurbDe') }}<input v-model="neu.blurbDe" type="text" :class="inp" /></label>
        <label class="block text-sm font-semibold">{{ $t('admin.courses.blurbEn') }}<input v-model="neu.blurbEn" type="text" :class="inp" /></label>
        <div class="grid grid-cols-2 gap-4">
          <label class="block text-sm font-semibold">{{ $t('admin.courses.price') }}<input v-model.number="neu.euro" type="number" min="0" step="0.01" :class="inp" /></label>
          <label class="block text-sm font-semibold">{{ $t('admin.courses.units') }}<input v-model.number="neu.durationUnits" type="number" min="1" :class="inp" /></label>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-6 text-sm">
        <label class="inline-flex items-center gap-2"><input v-model="neu.bookable" type="checkbox" class="accent-pine-800" /> {{ $t('admin.courses.bookable') }}</label>
        <label class="inline-flex items-center gap-2"><input v-model="neu.active" type="checkbox" class="accent-pine-800" /> {{ $t('admin.common.active') }}</label>
        <button type="submit" class="rounded-full bg-pine-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('admin.common.create') }}</button>
      </div>
    </form>

    <p class="mb-3 text-sm text-ink-soft">{{ $t('admin.courses.help') }}</p>
    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[56rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.common.course') }}</th><th class="p-3">{{ $t('admin.courses.titleDe') }}</th><th class="p-3">{{ $t('admin.courses.titleEn') }}</th><th class="p-3">{{ $t('admin.courses.price') }}</th><th class="p-3">{{ $t('admin.courses.units') }}</th><th class="p-3">{{ $t('admin.courses.bookable') }}</th><th class="p-3">{{ $t('admin.common.active') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="c in rows" :key="c.id" class="border-t border-line">
            <td class="p-3 font-semibold">{{ c.slug }}</td>
            <td class="p-2"><input v-model="c.titleDe" type="text" :placeholder="fallback(c.slug)" :class="cell" /></td>
            <td class="p-2"><input v-model="c.titleEn" type="text" :placeholder="fallback(c.slug)" :class="cell" /></td>
            <td class="p-2"><input v-model.number="c.euro" type="number" min="0" step="0.01" :class="cell" /></td>
            <td class="p-2"><input v-model.number="c.durationUnits" type="number" min="1" :class="cell" /></td>
            <td class="p-2"><input v-model="c.bookable" type="checkbox" class="accent-pine-800" /></td>
            <td class="p-2"><input v-model="c.active" type="checkbox" class="accent-pine-800" /></td>
            <td class="p-2"><button type="button" class="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep" @click="save(c)">{{ $t('admin.common.save') }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, fromCents, toCents } from '~/composables/useAdminApi'
import { useCourseTitles } from '~/composables/useCourseTitles'

interface Row {
  id: string, slug: string, priceCents: number | null, euro: number | null, durationUnits: number | null, bookable: boolean, active: boolean
  titleDe: string | null, titleEn: string | null
}
const { t, te } = useI18n()
const { load: reloadTitles } = useCourseTitles()
const cell = 'w-full rounded-sm border border-line bg-paper px-2 py-1.5 text-sm'
const inp = 'mt-1 w-full rounded-sm border border-line bg-paper px-3 py-2 text-sm font-normal'
const rows = ref<Row[]>([])
const neu = reactive({ slug: '', titleDe: '', titleEn: '', blurbDe: '', blurbEn: '', euro: null as number | null, durationUnits: null as number | null, bookable: true, active: true })
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

/** Built-in title (from the language files) shown as placeholder for seeded courses. */
const fallback = (slug: string) => {
  return te(`booking.courses.${slug}.title`) ? t(`booking.courses.${slug}.title`) : ''
}

async function load() {
  const list = await adminFetch<Array<Omit<Row, 'euro'>>>('/api/admin/courses')
  rows.value = list.map((c) => ({ ...c, euro: fromCents(c.priceCents) }))
}
async function create() {
  if (!neu.slug.trim() || !neu.titleDe.trim() || !neu.titleEn.trim()) return say(t('admin.common.fillAll'), true)
  try {
    await adminFetch('/api/admin/courses', {
      method: 'POST',
      body: {
        slug: neu.slug, titleDe: neu.titleDe, titleEn: neu.titleEn, blurbDe: neu.blurbDe || null, blurbEn: neu.blurbEn || null,
        priceCents: toCents(neu.euro), durationUnits: neu.durationUnits || null, bookable: neu.bookable, active: neu.active,
      },
    })
    Object.assign(neu, { slug: '', titleDe: '', titleEn: '', blurbDe: '', blurbEn: '', euro: null, durationUnits: null, bookable: true, active: true })
    await load()
    await reloadTitles(true)
    say(t('admin.courses.created'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function save(c: Row) {
  try {
    await adminFetch(`/api/admin/courses/${c.id}`, {
      method: 'PUT',
      body: { priceCents: toCents(c.euro), durationUnits: c.durationUnits || null, bookable: c.bookable, active: c.active, titleDe: c.titleDe || null, titleEn: c.titleEn || null },
    })
    await reloadTitles(true)
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
