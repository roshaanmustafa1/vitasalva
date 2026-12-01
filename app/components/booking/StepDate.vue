<template>
  <div>
    <h2 class="font-display text-2xl font-semibold text-pine-900">{{ $t('booking.date.title') }}</h2>
    <p class="mt-2 text-sm text-ink-soft">{{ $t('booking.date.lead') }}</p>

    <div class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <div class="border border-line bg-white p-4">
        <div class="flex items-center justify-between">
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-pine-800 hover:bg-paper-deep disabled:opacity-40"
            :aria-label="$t('booking.date.prev')"
            :disabled="monthIndex <= 0"
            @click="monthIndex--"
          >
            <ChevronLeft class="h-4 w-4" />
          </button>
          <p class="font-display text-base font-semibold capitalize text-pine-900" aria-live="polite">{{ monthLabel }}</p>
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-pine-800 hover:bg-paper-deep disabled:opacity-40"
            :aria-label="$t('booking.date.next')"
            :disabled="monthIndex >= months.length - 1"
            @click="monthIndex++"
          >
            <ChevronRight class="h-4 w-4" />
          </button>
        </div>
        <div class="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase text-ink-soft">
          <span v-for="d in weekdays" :key="d">{{ d }}</span>
        </div>
        <div class="mt-1 grid grid-cols-7 gap-1">
          <template v-for="(cell, i) in cells" :key="i">
            <span v-if="!cell" />
            <button
              v-else
              type="button"
              class="aspect-square rounded-sm text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
              :class="cellClass(cell.key, cell.has)"
              :disabled="!cell.has"
              :aria-label="cell.has ? w.fmtDate(cell.has[0]!.startsAt) : undefined"
              @click="pickedDay = cell.key"
            >
              {{ cell.day }}
            </button>
          </template>
        </div>
      </div>

      <div>
        <p v-if="!pickedDay" class="text-sm text-ink-soft">{{ $t('booking.date.pickDay') }}</p>
        <template v-else>
          <p class="text-sm font-semibold text-pine-900">{{ w.fmtDate(slots[0]!.startsAt) }}</p>
          <ul class="mt-3 space-y-3">
            <li v-for="s in slots" :key="s.id">
              <button
                type="button"
                class="flex w-full flex-wrap items-center justify-between gap-3 border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:cursor-not-allowed disabled:opacity-60"
                :class="w.sel.sessionId === s.id ? 'border-pine-700 bg-paper-deep' : 'border-line bg-white hover:border-pine-600'"
                :disabled="s.spotsLeft < 1"
                @click="w.selectSession(s.id)"
              >
                <span class="font-semibold text-pine-900">{{ w.fmtTime(s.startsAt) }}–{{ w.fmtTime(s.endsAt) }}</span>
                <span class="text-sm" :class="s.spotsLeft < 1 ? 'font-semibold text-red-700' : s.spotsLeft <= 5 ? 'font-semibold text-amber-700' : 'text-ink-soft'">
                  {{ s.spotsLeft < 1 ? $t('booking.date.soldOut') : $t('booking.date.seats', { n: s.spotsLeft }, s.spotsLeft) }}
                </span>
                <span class="text-sm font-semibold text-pine-800">{{ w.money(s.priceCents ?? 0) }}</span>
              </button>
            </li>
          </ul>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import type { ApiSession, BookingWizard } from '~/composables/useBookingWizard'

const props = defineProps<{ w: BookingWizard }>()

/** day key (YYYY-MM-DD, Europe/Berlin) -> sessions on that day */
const byDay = computed(() => {
  const map = new Map<string, ApiSession[]>()
  for (const s of props.w.courseSessions) {
    const k = props.w.dayKey(s.startsAt)
    map.set(k, [...(map.get(k) ?? []), s])
  }
  return map
})
/** sorted unique YYYY-MM keys that have sessions */
const months = computed(() => [...new Set([...byDay.value.keys()].map((k) => k.slice(0, 7)))].sort())
const monthIndex = ref(0)
const pickedDay = ref('')

watch(
  () => props.w.sel.courseSlug,
  () => {
    monthIndex.value = 0
    pickedDay.value = ''
  },
  { immediate: true },
)

const monthKey = computed(() => months.value[monthIndex.value] ?? '')
const monthLabel = computed(() => {
  if (!monthKey.value) return ''
  const [y, m] = monthKey.value.split('-').map(Number) as [number, number]
  return new Intl.DateTimeFormat(props.w.intlLocale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))
})
const weekdays = computed(() => {
  const f = new Intl.DateTimeFormat(props.w.intlLocale, { weekday: 'short', timeZone: 'UTC' })
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 1 + i)))) // Mon..Sun
})
const cells = computed(() => {
  if (!monthKey.value) return []
  const [y, m] = monthKey.value.split('-').map(Number) as [number, number]
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7 // Monday-first
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const out: Array<{ day: number, key: string, has: ApiSession[] | undefined } | null> = Array(lead).fill(null)
  for (let d = 1; d <= days; d++) {
    const key = `${monthKey.value}-${String(d).padStart(2, '0')}`
    out.push({ day: d, key, has: byDay.value.get(key) })
  }
  return out
})
const slots = computed(() => byDay.value.get(pickedDay.value) ?? [])

function cellClass(key: string, has: ApiSession[] | undefined) {
  if (!has) return 'text-ink-soft/50'
  if (key === pickedDay.value) return 'bg-pine-800 font-semibold text-white'
  return has.every((s) => s.spotsLeft < 1)
    ? 'bg-red-50 font-semibold text-red-700'
    : 'bg-sage/40 font-semibold text-pine-900 hover:bg-sage'
}
</script>
