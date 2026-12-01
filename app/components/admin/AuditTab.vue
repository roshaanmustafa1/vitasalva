<template>
  <div>
    <p v-if="msg" class="mb-4 border border-line bg-white p-3 text-sm font-semibold text-red-700" role="alert">{{ msg }}</p>
    <p class="mb-3 text-sm text-ink-soft">{{ $t('admin.audit.help') }}</p>
    <div class="overflow-x-auto border border-line bg-white">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <thead class="bg-paper-deep text-xs uppercase tracking-wider text-ink-soft">
          <tr><th class="p-3">{{ $t('admin.audit.time') }}</th><th class="p-3">{{ $t('admin.audit.admin') }}</th><th class="p-3">{{ $t('admin.audit.action') }}</th><th class="p-3">{{ $t('admin.bookings.ref') }}</th><th class="p-3">{{ $t('admin.audit.details') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="a in rows" :key="a.id" class="border-t border-line align-top">
            <td class="whitespace-nowrap p-3">{{ fmtDateTime(a.at) }}</td>
            <td class="p-3">{{ a.adminEmail }}</td>
            <td class="p-3 font-semibold">{{ $t(`admin.audit.actions.${a.action}`) }}</td>
            <td class="p-3">{{ a.reference ?? '–' }}</td>
            <td class="p-3">{{ a.details }}</td>
          </tr>
          <tr v-if="!rows.length"><td colspan="5" class="p-4 text-ink-soft">{{ $t('admin.audit.none') }}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, errMsg, useAdminFormat } from '~/composables/useAdminApi'

interface LogRow { id: string, at: string, adminEmail: string, action: string, reference: string | null, details: string | null }
const { t } = useI18n()
const { fmtDateTime } = useAdminFormat()
const rows = ref<LogRow[]>([])
const msg = ref('')

onMounted(async () => {
  try { rows.value = await adminFetch<LogRow[]>('/api/admin/audit') } catch (e) { msg.value = errMsg(e, t) }
})
</script>
