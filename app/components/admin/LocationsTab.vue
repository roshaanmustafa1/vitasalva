<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>
    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.common.city') }}</th><th class="p-3">{{ $t('admin.common.street') }}</th><th class="p-3">{{ $t('admin.common.postcode') }}</th><th class="p-3">{{ $t('admin.common.phone') }}</th><th class="p-3">{{ $t('admin.common.active') }}</th><th class="p-3" /></tr>
        </thead>
        <tbody>
          <tr v-for="l in rows" :key="l.id" class="border-t border-line">
            <td class="p-2"><input v-model="l.city" :class="cell" /></td>
            <td class="p-2"><input v-model="l.street" :class="cell" /></td>
            <td class="p-2"><input v-model="l.postcode" :class="cell" /></td>
            <td class="p-2"><input v-model="l.phone" :class="cell" /></td>
            <td class="p-2"><input v-model="l.active" type="checkbox" class="accent-pine-800" /></td>
            <td class="whitespace-nowrap p-2">
              <button type="button" :class="btn" @click="save(l)">{{ $t('admin.common.save') }}</button>
              <button type="button" :class="[btn, 'text-red-700']" @click="remove(l)">{{ $t('admin.common.delete') }}</button>
            </td>
          </tr>
          <tr class="border-t border-line bg-paper-deep">
            <td class="p-2"><input v-model="neu.city" :placeholder="$t('admin.common.city')" :class="cell" /></td>
            <td class="p-2"><input v-model="neu.street" :placeholder="$t('admin.common.street')" :class="cell" /></td>
            <td class="p-2"><input v-model="neu.postcode" :placeholder="$t('admin.common.postcode')" :class="cell" /></td>
            <td class="p-2"><input v-model="neu.phone" :placeholder="$t('admin.common.phone')" :class="cell" /></td>
            <td />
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
import { adminFetch, errMsg } from '~/composables/useAdminApi'

interface Loc { id: string, city: string, street: string, postcode: string, phone: string | null, active: boolean, sessionCount: number }
const { t } = useI18n()
const cell = 'w-full rounded-sm border border-line bg-paper px-2 py-1.5 text-sm'
const btn = 'rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper-deep'
const rows = ref<Loc[]>([])
const neu = reactive({ city: '', street: '', postcode: '', phone: '' })
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

async function load() { rows.value = await adminFetch<Loc[]>('/api/admin/locations') }
async function save(l: Loc) {
  try {
    await adminFetch(`/api/admin/locations/${l.id}`, { method: 'PUT', body: { city: l.city, street: l.street, postcode: l.postcode, phone: l.phone || null, active: l.active } })
    say(t('admin.common.saved'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function create() {
  try {
    await adminFetch('/api/admin/locations', { method: 'POST', body: { ...neu } })
    Object.assign(neu, { city: '', street: '', postcode: '', phone: '' })
    await load()
    say(t('admin.locations.created'))
  } catch (e) { say(errMsg(e, t), true) }
}
async function remove(l: Loc) {
  if (!window.confirm(t('admin.locations.deleteConfirm', { city: l.city }))) return
  try {
    const r = await adminFetch<{ deleted: boolean }>(`/api/admin/locations/${l.id}`, { method: 'DELETE' })
    await load()
    say(r.deleted ? t('admin.common.deleted') : t('admin.locations.deactivated'))
  } catch (e) { say(errMsg(e, t), true) }
}
onMounted(load)
</script>
