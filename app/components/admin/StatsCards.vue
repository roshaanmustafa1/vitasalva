<template>
  <section class="mb-6" :aria-label="$t('admin.stats.title')">
    <div v-if="stats" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="border border-line bg-white p-4">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('admin.stats.revenue') }}</p>
        <p class="mt-1 font-display text-2xl font-semibold text-pine-900">{{ eur(stats.revenueCents) }}</p>
        <p class="text-xs text-ink-soft">{{ $t('admin.stats.revenueNote') }}</p>
      </div>
      <div class="border border-line bg-white p-4">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('admin.stats.thisMonth') }}</p>
        <p class="mt-1 font-display text-2xl font-semibold text-pine-900">{{ current?.bookings ?? 0 }}</p>
        <p class="text-xs text-ink-soft">{{ eur(current?.revenue ?? 0) }}</p>
      </div>
      <div class="border border-line bg-white p-4">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('admin.stats.upcoming') }}</p>
        <p class="mt-1 font-display text-2xl font-semibold text-pine-900">{{ stats.upcomingSessions }}</p>
      </div>
      <div class="border border-line bg-white p-4">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('admin.stats.openEnquiries') }}</p>
        <p class="mt-1 font-display text-2xl font-semibold text-pine-900">{{ stats.openEnquiries }}</p>
      </div>
    </div>
    <div v-if="stats && stats.perMonth.length" class="mt-4 border border-line bg-white p-4">
      <p class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('admin.stats.perMonth') }}</p>
      <ul class="mt-3 space-y-1.5 text-sm">
        <li v-for="m in stats.perMonth" :key="m.month" class="grid grid-cols-[5rem_1fr_9rem] items-center gap-3">
          <span class="text-ink-soft">{{ monthLabel(m.month) }}</span>
          <span class="h-3 bg-paper-deep"><span class="block h-3 bg-pine-700" :style="{ width: `${Math.max(3, (m.bookings / maxBookings) * 100)}%` }" /></span>
          <span class="text-right">{{ $t('admin.stats.bookings', { n: m.bookings }, m.bookings) }} · {{ eur(m.revenue) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminFetch, useAdminFormat } from '~/composables/useAdminApi'

interface Stats { perMonth: Array<{ month: string, bookings: number, revenue: number }>, revenueCents: number, upcomingSessions: number, openEnquiries: number }
const { locale } = useI18n()
const { eur } = useAdminFormat()
const stats = ref<Stats | null>(null)
const nowKey = new Date().toISOString().slice(0, 7)
const current = computed(() => stats.value?.perMonth.find((m) => m.month === nowKey))
const maxBookings = computed(() => Math.max(1, ...(stats.value?.perMonth.map((m) => m.bookings) ?? [1])))
const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number) as [number, number]
  return new Intl.DateTimeFormat(locale.value === 'en' ? 'en-GB' : 'de-DE', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))
}

onMounted(async () => {
  try { stats.value = await adminFetch<Stats>('/api/admin/stats') } catch { /* stats are optional */ }
})
</script>
