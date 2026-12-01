<template>
  <section id="buchung" class="border-b border-line bg-paper-deep">
    <div class="layout-full py-12 lg:py-16">
      <!-- Success -->
      <div v-if="done" class="mx-auto max-w-2xl border border-line bg-white p-8 text-center">
        <CheckCircle2 class="mx-auto h-10 w-10 text-pine-700" aria-hidden="true" />
        <h2 class="mt-4 font-display text-2xl font-semibold text-pine-900">{{ $t('booking.done.title') }}</h2>
        <p class="mt-3 text-sm text-ink-soft">{{ $t('booking.done.reference') }}</p>
        <p class="mt-1 font-display text-2xl font-semibold tracking-wider text-pine-900">{{ w.result?.reference }}</p>
        <p class="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft">{{ $t('booking.done.text', { email: w.form.email }) }}</p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <NuxtLink :to="localePath(`/buchung/${w.result?.token}`)" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('booking.done.manage') }}</NuxtLink>
        </div>
      </div>

      <template v-else>
        <ol class="mb-8 flex flex-wrap gap-2" :aria-label="$t('booking.stepsAria')">
          <li v-for="(s, i) in steps" :key="s">
            <button
              type="button"
              class="flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:cursor-not-allowed disabled:opacity-50"
              :class="w.step === i + 1 ? 'border-pine-800 bg-pine-800 text-white' : 'border-line bg-white text-pine-900 hover:bg-white/60'"
              :disabled="i + 1 > w.maxStep"
              :aria-current="w.step === i + 1 ? 'step' : undefined"
              @click="w.goTo(i + 1)"
            >
              <span class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/10 text-xs">{{ i + 1 }}</span>
              {{ $t(`booking.steps.${s}`) }}
            </button>
          </li>
        </ol>

        <div class="border border-line bg-white p-5 sm:p-8">
          <p v-if="w.loadError" class="text-sm font-semibold text-red-700" role="alert">
            {{ $t('booking.loadError') }}
            <button type="button" class="ml-2 underline underline-offset-4" @click="reload">{{ $t('booking.retry') }}</button>
          </p>
          <p v-else-if="w.loading" class="text-sm text-ink-soft" role="status">{{ $t('booking.loading') }}</p>
          <p v-if="w.submitError === 'seats' && w.step === 3" class="mb-4 border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900" role="alert">
            {{ $t('booking.errors.submit.seats') }}
          </p>
          <template v-if="!w.loadError">
            <StepLocation v-if="w.step === 1" :w="w" />
            <StepCourse v-else-if="w.step === 2" :w="w" />
            <StepDate v-else-if="w.step === 3" :w="w" />
            <StepDetails v-else-if="w.step === 4" :w="w" />
            <StepSummary v-else :w="w" />
          </template>
          <button v-if="w.step > 1 && w.step < 4" type="button" class="mt-8 rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:bg-paper-deep" @click="w.goTo(w.step - 1)">
            {{ $t('booking.back') }}
          </button>
        </div>
      </template>

      <!-- Walk-in note -->
      <aside class="mt-8 flex gap-3 border border-line bg-white p-5 text-sm">
        <Info class="mt-0.5 h-5 w-5 shrink-0 text-pine-700" aria-hidden="true" />
        <p><span class="font-semibold text-pine-900">{{ $t('booking.walkIn.title') }}</span> {{ $t('booking.walkIn.text') }}</p>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { CheckCircle2, Info } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import StepCourse from '~/components/booking/StepCourse.vue'
import StepDate from '~/components/booking/StepDate.vue'
import StepDetails from '~/components/booking/StepDetails.vue'
import StepLocation from '~/components/booking/StepLocation.vue'
import StepSummary from '~/components/booking/StepSummary.vue'
import { useBookingWizard } from '~/composables/useBookingWizard'

const steps = ['location', 'course', 'date', 'details', 'summary'] as const
const route = useRoute()
const localePath = useLocalePath()
const w = useBookingWizard()

/** Booked (non-PayPal): success view. PayPal bookings leave the page for PayPal instead. */
const done = computed(() => !!w.result && w.form.paymentMethod !== 'ONLINE')

async function reload() {
  await w.init()
  if (w.sel.locationId) await w.loadSessions()
}

onMounted(async () => {
  await w.init()
  if (!w.loadError) await w.applyDeepLink(route.query.kurs as string | undefined)
})
</script>
