<template>
  <div>
    <h2 class="font-display text-2xl font-semibold text-pine-900">{{ $t('booking.summary.title') }}</h2>

    <dl class="mt-6 divide-y divide-line border border-line bg-white text-sm">
      <div class="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
        <dt class="font-semibold text-ink-soft">{{ $t('booking.summary.course') }}</dt>
        <dd class="font-semibold text-pine-900">{{ courseTitle(w.sel.courseSlug) }}</dd>
      </div>
      <div class="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
        <dt class="font-semibold text-ink-soft">{{ $t('booking.summary.place') }}</dt>
        <dd>{{ w.selectedLocation?.street }}, {{ w.selectedLocation?.postcode }} {{ w.selectedLocation?.city }}</dd>
      </div>
      <div v-if="w.selectedSession" class="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
        <dt class="font-semibold text-ink-soft">{{ $t('booking.summary.date') }}</dt>
        <dd>{{ w.fmtDate(w.selectedSession.startsAt) }}, {{ w.fmtTime(w.selectedSession.startsAt) }}–{{ w.fmtTime(w.selectedSession.endsAt) }}</dd>
      </div>
      <div class="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
        <dt class="font-semibold text-ink-soft">{{ $t('booking.summary.participants') }}</dt>
        <dd>
          <span v-for="(p, i) in w.form.participants" :key="i" class="block">{{ p.firstName }} {{ p.lastName }}</span>
          <span v-if="w.form.type === 'COMPANY'" class="mt-1 block text-ink-soft">{{ w.form.company.name }}</span>
        </dd>
      </div>
      <div class="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
        <dt class="font-semibold text-ink-soft">{{ $t('booking.summary.contact') }}</dt>
        <dd>{{ w.form.email }} · {{ w.form.phone }}</dd>
      </div>
    </dl>

    <!-- Price breakdown -->
    <div class="mt-6 border border-line bg-paper-deep p-4 text-sm">
      <div class="flex justify-between"><span>{{ $t('booking.summary.unit', { n: w.participantCount }) }}</span><span>{{ w.money(w.subtotalCents) }}</span></div>
      <div v-if="w.discountTotalCents > 0" class="mt-1 flex justify-between text-pine-700"><span>{{ $t('booking.summary.discount') }}</span><span>− {{ w.money(w.discountTotalCents) }}</span></div>
      <div v-if="w.form.type === 'COMPANY' && w.form.accidentInsurer" class="mt-1 flex justify-between text-pine-700"><span>{{ $t('booking.summary.insurer') }}</span><span>− {{ w.money(w.perPersonCents * w.participantCount) }}</span></div>
      <div class="mt-3 flex justify-between border-t border-line pt-3 font-display text-lg font-semibold text-pine-900"><span>{{ $t('booking.summary.total') }}</span><span>{{ w.money(w.totalCents) }}</span></div>
    </div>

    <!-- Payment -->
    <fieldset class="mt-8">
      <legend class="mb-2 text-sm font-semibold text-ink">{{ $t('booking.summary.payment') }}</legend>
      <div class="space-y-3">
        <label v-for="o in options" :key="o.value" class="flex items-start gap-3 border p-4 text-sm" :class="[w.form.paymentMethod === o.value ? 'border-pine-700 bg-paper-deep' : 'border-line bg-white', o.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer']">
          <input v-model="w.form.paymentMethod" type="radio" name="payment" :value="o.value" :disabled="o.disabled" class="mt-1 accent-pine-800" />
          <span>
            <span class="font-semibold text-ink">{{ $t(`booking.summary.pay.${o.value}`) }}</span>
            <span class="block text-ink-soft">{{ o.disabled ? $t('booking.summary.payOff.' + o.value) : $t(`booking.summary.payHelp.${o.value}`) }}</span>
          </span>
        </label>
      </div>
    </fieldset>

    <p v-if="w.submitError" class="mt-6 border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-800" role="alert">
      {{ $t(`booking.errors.submit.${w.submitError}`) }}
    </p>

    <div class="mt-8 flex flex-wrap gap-3">
      <button type="button" class="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:bg-paper-deep" :disabled="w.submitting" @click="w.goTo(4)">{{ $t('booking.back') }}</button>
      <button type="button" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="w.submitting || !w.form.paymentMethod" @click="w.submit()">
        {{ w.submitting ? $t('booking.summary.processing') : $t('booking.summary.confirm') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { BookingWizard, PaymentMethod } from '~/composables/useBookingWizard'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
const props = defineProps<{ w: BookingWizard }>()

const options = computed(() => {
  const list: Array<{ value: PaymentMethod, disabled: boolean }> = [
    { value: 'ONLINE', disabled: !props.w.paypalEnabled || props.w.totalCents === 0 },
    { value: 'ON_SITE', disabled: false },
  ]
  if (props.w.form.type === 'COMPANY') list.push({ value: 'INVOICE', disabled: false })
  return list
})
</script>
