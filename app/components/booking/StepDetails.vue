<template>
  <form novalidate @submit.prevent="onNext">
    <h2 class="font-display text-2xl font-semibold text-pine-900">{{ $t('booking.details.title') }}</h2>

    <fieldset class="mt-6">
      <legend class="mb-2 text-sm font-semibold text-ink">{{ $t('booking.details.type') }}</legend>
      <div class="flex flex-wrap gap-3">
        <label v-for="t in (['PRIVATE', 'COMPANY'] as const)" :key="t" class="flex cursor-pointer items-center gap-2 border px-4 py-3 text-sm" :class="w.form.type === t ? 'border-pine-700 bg-paper-deep' : 'border-line bg-white'">
          <input type="radio" name="booking-type" :value="t" :checked="w.form.type === t" class="accent-pine-800" @change="w.setType(t)" />
          {{ $t(t === 'PRIVATE' ? 'booking.details.private' : 'booking.details.company') }}
        </label>
      </div>
    </fieldset>

    <!-- Company data -->
    <div v-if="w.form.type === 'COMPANY'" class="mt-8 space-y-5">
      <h3 class="font-display text-lg font-semibold text-pine-900">{{ $t('booking.details.companyData') }}</h3>
      <Field :label="$t('booking.details.companyName')" :error="err('company.name')">
        <input v-model="w.form.company.name" type="text" autocomplete="organization" :class="inp('company.name')" />
      </Field>
      <div class="grid gap-5 sm:grid-cols-3">
        <Field :label="$t('booking.details.salutation')">
          <select v-model="w.form.contact.salutation" :class="inp('')">
            <option value="">–</option>
            <option v-for="s in salutations" :key="s" :value="s">{{ $t(`booking.details.sal.${s}`) }}</option>
          </select>
        </Field>
        <Field :label="$t('booking.details.contactFirst')" :error="err('contact.firstName')">
          <input v-model="w.form.contact.firstName" type="text" autocomplete="given-name" :class="inp('contact.firstName')" />
        </Field>
        <Field :label="$t('booking.details.contactLast')" :error="err('contact.lastName')">
          <input v-model="w.form.contact.lastName" type="text" autocomplete="family-name" :class="inp('contact.lastName')" />
        </Field>
      </div>
      <Field :label="$t('booking.details.street')" :error="err('company.street')">
        <input v-model="w.form.company.street" type="text" autocomplete="street-address" :class="inp('company.street')" />
      </Field>
      <div class="grid gap-5 sm:grid-cols-3">
        <Field :label="$t('booking.details.postcode')" :error="err('company.postcode')">
          <input v-model="w.form.company.postcode" type="text" autocomplete="postal-code" :class="inp('company.postcode')" />
        </Field>
        <Field class="sm:col-span-2" :label="$t('booking.details.city')" :error="err('company.city')">
          <input v-model="w.form.company.city" type="text" autocomplete="address-level2" :class="inp('company.city')" />
        </Field>
      </div>
      <label class="flex items-start gap-3 text-sm">
        <input v-model="w.form.accidentInsurer" type="checkbox" class="mt-1 accent-pine-800" />
        <span>
          <span class="font-semibold text-ink">{{ $t('booking.details.accidentInsurer') }}</span>
          <span class="block text-ink-soft">{{ $t('booking.details.accidentInsurerHelp') }}</span>
        </span>
      </label>
      <div v-if="w.form.accidentInsurer" class="space-y-5 border border-line bg-paper-deep p-5">
        <div class="grid gap-5 sm:grid-cols-2">
          <Field :label="$t('booking.details.insurerType')">
            <select v-model="w.form.insurerType" :class="inp('')">
              <option v-for="i in insurers" :key="i" :value="i">{{ $t(`booking.details.insurer.${i}`) }}</option>
            </select>
          </Field>
          <Field :label="$t('booking.details.memberNumber')" :error="err('insurerMemberNumber')">
            <input v-model="w.form.insurerMemberNumber" type="text" :class="inp('insurerMemberNumber')" />
          </Field>
        </div>
        <p class="text-sm text-ink-soft">
          {{ $t('booking.details.insurerForm') }}
          <NuxtLink :to="localePath('/bg-abrechnung')" target="_blank" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('booking.details.insurerFormLink') }}</NuxtLink>
        </p>
      </div>
    </div>

    <!-- Participants -->
    <div class="mt-8 space-y-6">
      <h3 class="font-display text-lg font-semibold text-pine-900">
        {{ $t(w.form.type === 'COMPANY' ? 'booking.details.participants' : 'booking.details.you') }}
      </h3>
      <div v-for="(p, i) in w.form.participants" :key="i" class="space-y-5" :class="w.form.type === 'COMPANY' ? 'border border-line bg-white p-5' : ''">
        <div v-if="w.form.type === 'COMPANY'" class="flex items-center justify-between">
          <p class="text-sm font-semibold text-pine-900">{{ $t('booking.details.participantN', { n: i + 1 }) }}</p>
          <button v-if="w.form.participants.length > 1" type="button" class="text-sm font-semibold text-red-700 underline underline-offset-4" @click="w.removeParticipant(i)">
            {{ $t('booking.details.remove') }}
          </button>
        </div>
        <div class="grid gap-5 sm:grid-cols-3">
          <Field :label="$t('booking.details.salutation') + (w.form.type === 'PRIVATE' ? ' *' : '')" :error="err(`p${i}.salutation`)">
            <select v-model="p.salutation" :class="inp(`p${i}.salutation`)" autocomplete="honorific-prefix">
              <option value="">–</option>
              <option v-for="s in salutations" :key="s" :value="s">{{ $t(`booking.details.sal.${s}`) }}</option>
            </select>
          </Field>
          <Field :label="$t('booking.details.firstName') + ' *'" :error="err(`p${i}.firstName`)">
            <input v-model="p.firstName" type="text" autocomplete="given-name" :class="inp(`p${i}.firstName`)" />
          </Field>
          <Field :label="$t('booking.details.lastName') + ' *'" :error="err(`p${i}.lastName`)">
            <input v-model="p.lastName" type="text" autocomplete="family-name" :class="inp(`p${i}.lastName`)" />
          </Field>
        </div>
        <Field class="sm:max-w-xs" :label="$t('booking.details.dob') + ' *'" :error="err(`p${i}.dateOfBirth`)">
          <input v-model="p.dateOfBirth" type="date" autocomplete="bday" :max="today" :class="inp(`p${i}.dateOfBirth`)" />
        </Field>
      </div>
      <button
        v-if="w.form.type === 'COMPANY'"
        type="button"
        class="inline-flex items-center gap-2 rounded-full border border-pine-700 px-5 py-2.5 text-sm font-semibold text-pine-800 hover:bg-paper-deep disabled:opacity-50"
        :disabled="w.form.participants.length >= w.maxParticipants"
        @click="w.addParticipant()"
      >
        <Plus class="h-4 w-4" aria-hidden="true" /> {{ $t('booking.details.addParticipant') }}
      </button>
      <p v-if="w.form.type === 'COMPANY'" class="text-xs text-ink-soft">{{ $t('booking.details.maxHint', { n: w.maxParticipants }) }}</p>
    </div>

    <!-- Contact -->
    <div class="mt-8 grid gap-5 sm:grid-cols-2">
      <Field :label="$t('booking.details.email') + ' *'" :error="err('email')">
        <input v-model="w.form.email" type="email" autocomplete="email" :class="inp('email')" />
      </Field>
      <Field :label="$t(w.form.type === 'COMPANY' ? 'booking.details.phone' : 'booking.details.mobile') + ' *'" :error="err('phone')">
        <input v-model="w.form.phone" type="tel" autocomplete="tel" :class="inp('phone')" />
      </Field>
    </div>

    <!-- Discount -->
    <div class="mt-8">
      <Field :label="$t('booking.details.discount')">
        <div class="flex flex-wrap gap-3">
          <input
            v-model="w.form.discountCode"
            type="text"
            class="min-w-0 flex-1 rounded-sm border border-line bg-paper px-4 py-3 text-sm uppercase focus:border-signal focus:outline-none"
            @input="w.discount.applied = false; w.discount.error = ''"
          />
          <button type="button" class="rounded-full border border-pine-700 px-5 py-2.5 text-sm font-semibold text-pine-800 hover:bg-paper-deep disabled:opacity-50" :disabled="w.discount.checking || !w.form.discountCode.trim()" @click="w.applyDiscount()">
            {{ $t('booking.details.discountApply') }}
          </button>
        </div>
      </Field>
      <p v-if="w.discount.applied" class="mt-2 text-sm font-semibold text-pine-700" role="status">{{ $t('booking.details.discountOk', { amount: w.money(w.discount.amountCents) }) }}</p>
      <p v-if="w.discount.error" class="mt-2 text-sm font-semibold text-red-700" role="alert">{{ $t('booking.details.discountBad') }}</p>
    </div>

    <!-- Privacy -->
    <div class="mt-8">
      <label class="flex items-start gap-3 text-sm">
        <input v-model="w.form.privacy" type="checkbox" class="mt-1 accent-pine-800" :aria-invalid="!!w.errors.privacy" />
        <span>
          {{ $t('booking.details.privacyPre') }}
          <NuxtLink :to="localePath('/datenschutz')" target="_blank" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('booking.details.privacyLink') }}</NuxtLink>
          {{ $t('booking.details.privacyPost') }} *
        </span>
      </label>
      <p v-if="w.errors.privacy" class="mt-1 text-xs font-semibold text-red-700" role="alert">{{ $t('booking.errors.privacy') }}</p>
    </div>

    <p v-if="Object.keys(w.errors).length" class="mt-6 text-sm font-semibold text-red-700" role="alert">{{ $t('booking.errors.fixFields') }}</p>

    <div class="mt-8 flex flex-wrap gap-3">
      <button type="button" class="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink hover:bg-paper-deep" @click="w.goTo(3)">{{ $t('booking.back') }}</button>
      <button type="submit" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('booking.details.next') }}</button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import Field from '~/components/booking/Field.vue'
import type { BookingWizard } from '~/composables/useBookingWizard'

const props = defineProps<{ w: BookingWizard }>()
const { t } = useI18n()
const localePath = useLocalePath()

const salutations = ['mr', 'ms', 'diverse'] as const
const insurers = ['BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER'] as const
const today = new Date().toISOString().slice(0, 10)

const err = (key: string) => (props.w.errors[key] ? t(`booking.errors.${props.w.errors[key]}`) : '')
const inp = (key: string) => [
  'w-full rounded-sm border bg-paper px-4 py-3 text-sm focus:border-signal focus:outline-none',
  key && props.w.errors[key] ? 'border-red-600' : 'border-line',
]

function onNext() {
  props.w.continueToSummary()
}
</script>
