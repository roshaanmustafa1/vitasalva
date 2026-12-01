<template>
  <div>
    <h2 class="font-display text-2xl font-semibold text-pine-900">{{ $t('booking.loc.title') }}</h2>
    <p class="mt-2 text-sm text-ink-soft">{{ $t('booking.loc.lead') }}</p>
    <p v-if="!w.locations.length && !w.loading" class="mt-6 text-sm text-ink-soft">{{ $t('booking.loc.none') }}</p>
    <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="l in w.locations"
        :key="l.id"
        type="button"
        class="flex flex-col items-start gap-1 border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
        :class="w.sel.locationId === l.id ? 'border-pine-700 bg-paper-deep' : 'border-line bg-white hover:border-pine-600'"
        :disabled="!l.upcoming"
        @click="w.selectLocation(l.id)"
      >
        <span class="flex items-center gap-2 font-display text-lg font-semibold text-pine-900">
          <MapPin class="h-4 w-4 text-pine-600" aria-hidden="true" /> {{ l.city }}
        </span>
        <span class="text-sm text-ink-soft">{{ l.street }}, {{ l.postcode }} {{ l.city }}</span>
        <span class="mt-2 text-xs font-semibold uppercase tracking-wider" :class="l.upcoming ? 'text-pine-700' : 'text-ink-soft'">
          {{ l.upcoming ? $t('booking.loc.upcoming', { n: l.upcoming }) : $t('booking.loc.noDates') }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MapPin } from '@lucide/vue'
import type { BookingWizard } from '~/composables/useBookingWizard'

defineProps<{ w: BookingWizard }>()
</script>
