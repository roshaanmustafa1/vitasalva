<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>
    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">Code</th><th class="p-3">{{ $t('admin.codes.discount') }}</th><th class="p-3">{{ $t('admin.codes.validUntil') }}</th><th class="p-3">{{ $t('admin.codes.used') }}</th><th class="p-3">{{ $t('admin.common.active') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="c in rows" :key="c.id" class="border-t border-line">
            <td class="p-3 font-semibold">{{ c.code }}</td>
            <td class="p-2"><input v-model.number="c.euro" type="number" min="0.01" step="0.01" :class="cell" /></td>
            <td class="p-2"><input v-model="c.until" type="date" :class="cell" /></td>
            <td class="p-3">{{ c.uses }}</td>
            <td class="p-2"><input v-model="c.active" type="checkbox" class="accent-pine-800" /></td>
            <td class="whitespace-nowrap p-2">
              <button type="button" :class="btn" @click="save(c)">{{ $t('admin.common.save') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="trash(c)">{{ $t('admin.common.delete') }}</button>
            </td>
          </tr>
          <tr class="border-t border-line bg-paper-deep">
            <td class="p-2"><input v-model="neu.code" placeholder="CODE" :class="cell" /></td>
            <td class="p-2"><input v-model.number="neu.euro" type="number" min="0.01" step="0.01" placeholder="€" :class="cell" /></td>
            <td class="p-2"><input v-model="neu.until" type="date" :class="cell" /></td>
            <td colspan="2" />
            <td class="p-2"><button type="button" :class="btn" @click="create">{{ $t('admin.common.create') }}</button></td>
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

interface Api { id: string, code: string, amountCents: number, validUntil: string | null, active: boolean, uses: number }
interface Row extends Api { euro: number | null, until: string }
const { t } = useI18n()
const cell = 'w-full rounded-sm border border-line bg-paper px-2 py-1.5 text-sm'
const btn = 'rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep'
const rows = ref<Row[]>([])
const neu = reactive({ code: '', euro: null as number | null, until: '' })
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }
/** date input (end of that day, UTC) */
const untilIso = (d: string) => (d ? `${d}T23:59:59.000Z` : null)

async function load() {
  const list = await adminFetch<Api[]>('/api/admin/codes')
  rows.value = list.map((c) => ({ ...c, euro: fromCents(c.amountCents), until: c.validUntil ? c.validUntil.slice(0, 10) : '' }))
}
async function create() {
  try {
    await adminFetch('/api/admin/codes', { method: 'POST', body: { code: neu.code, amountCents: toCents(neu.euro), validUntil: untilIso(neu.until) } })
    Object.assign(neu, { code: '', euro: null, until: '' })
    await load()
    say(t('admin.codes.created'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function save(c: Row) {
  try {
    await adminFetch(`/api/admin/codes/${c.id}`, { method: 'PUT', body: { amountCents: toCents(c.euro), validUntil: untilIso(c.until), active: c.active } })
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function trash(c: Row) {
  if (!window.confirm(t('admin.codes.trashConfirm', { code: c.code }))) return
  try {
    await adminFetch(`/api/admin/codes/${c.id}`, { method: 'DELETE' })
    await load()
    say(t('admin.trash.moved'))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
