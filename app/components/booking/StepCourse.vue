<template>
  <div>
    <h2 class="font-display text-2xl font-semibold text-pine-900">{{ $t('booking.course.title') }}</h2>
    <p class="mt-2 text-sm text-ink-soft">{{ $t('booking.course.lead', { city: w.selectedLocation?.city ?? '' }) }}</p>
    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <template v-for="c in w.catalog" :key="c.slug">
        <button
          v-if="c.bookable"
          type="button"
          class="flex flex-col items-start gap-2 border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:cursor-not-allowed disabled:opacity-60"
          :class="w.sel.courseSlug === c.slug ? 'border-pine-700 bg-paper-deep' : 'border-line bg-white hover:border-pine-600'"
          :disabled="!sessionsFor(c.slug).length"
          @click="w.selectCourse(c.slug)"
        >
          <span class="font-display text-lg font-semibold text-pine-900">{{ courseTitle(c.slug) }}</span>
          <span class="text-sm text-ink-soft">{{ courseBlurb(c.slug) }}</span>
          <span v-if="sessionsFor(c.slug).length" class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-pine-800">
            <span>{{ $t('booking.course.from', { price: w.money(minPrice(c.slug)) }) }}</span>
            <span class="inline-flex items-center gap-1.5">
              <Clock class="h-4 w-4" aria-hidden="true" />
              {{ w.fmtTime(sessionsFor(c.slug)[0]!.startsAt) }}–{{ w.fmtTime(sessionsFor(c.slug)[0]!.endsAt) }}
            </span>
            <span v-if="c.durationUnits">{{ $t('booking.course.units', { n: c.durationUnits }) }}</span>
          </span>
          <span v-else class="text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('booking.course.noSessions') }}</span>
        </button>
        <div v-else class="flex flex-col items-start gap-2 border border-line bg-paper-deep p-5">
          <span class="font-display text-lg font-semibold text-pine-900">{{ courseTitle(c.slug) }}</span>
          <span class="text-sm text-ink-soft">{{ courseBlurb(c.slug) }}</span>
          <span class="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-soft">{{ $t('booking.course.onRequest') }}</span>
          <NuxtLink :to="localePath('/kontakt')" class="text-sm font-semibold text-pine-700 underline underline-offset-4">
            {{ $t('booking.course.contact') }}
          </NuxtLink>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { Clock } from '@lucide/vue'
import type { BookingWizard } from '~/composables/useBookingWizard'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle, blurb: courseBlurb } = useCourseTitles()
const props = defineProps<{ w: BookingWizard }>()
const localePath = useLocalePath()

const sessionsFor = (slug: string) => props.w.sessions.filter((s) => s.courseSlug === slug)
const minPrice = (slug: string) => Math.min(...sessionsFor(slug).map((s) => s.priceCents ?? Infinity))
</script>
