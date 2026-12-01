<template>
  <div>
    <div v-if="!sent">
      <div class="flex flex-wrap gap-3" role="group" :aria-label="$t('b2b.form.kindAria')">
        <button
          v-for="k in kinds"
          :key="k"
          type="button"
          class="rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
          :class="form.kind === k ? 'border-pine-800 bg-pine-800 text-white' : 'border-line bg-white text-pine-900 hover:bg-paper-deep'"
          :aria-pressed="form.kind === k"
          @click="form.kind = k"
        >
          {{ $t(`b2b.form.kind.${k}`) }}
        </button>
      </div>

      <form class="mt-6 space-y-5" novalidate @submit.prevent="submit">
        <div class="grid gap-5 sm:grid-cols-2">
          <Field :label="$t(form.kind === 'VOUCHER' ? 'b2b.form.institution' : 'b2b.form.company')" :error="err('organisation')">
            <input v-model="form.organisation" type="text" autocomplete="organization" :class="inp('organisation')" />
          </Field>
          <Field :label="$t('b2b.form.contactName')" :error="err('contactName')">
            <input v-model="form.contactName" type="text" autocomplete="name" :class="inp('contactName')" />
          </Field>
        </div>
        <div v-if="form.kind === 'VOUCHER'" class="max-w-xs">
          <Field :label="$t('b2b.form.institutionType')">
            <select v-model="form.institutionType" :class="inp('')">
              <option v-for="i in institutions" :key="i" :value="i">{{ $t(`b2b.form.institutionTypes.${i}`) }}</option>
            </select>
          </Field>
        </div>
        <div class="grid gap-5 sm:grid-cols-2">
          <Field :label="$t('b2b.form.email')" :error="err('email')">
            <input v-model="form.email" type="email" autocomplete="email" :class="inp('email')" />
          </Field>
          <Field :label="$t('b2b.form.phone')">
            <input v-model="form.phone" type="tel" autocomplete="tel" :class="inp('')" />
          </Field>
        </div>
        <div class="grid gap-5 sm:grid-cols-3">
          <Field :label="$t('b2b.form.participants')" :error="err('participants')">
            <input v-model.number="form.participants" type="number" min="1" max="5000" :class="inp('participants')" />
          </Field>
          <Field :label="$t('b2b.form.course')">
            <select v-model="form.courseSlug" :class="inp('')">
              <option value="">–</option>
              <option v-for="c in courses" :key="c" :value="c">{{ courseTitle(c) }}</option>
            </select>
          </Field>
          <Field :label="$t('b2b.form.preferredDate')">
            <input v-model="form.preferredDate" type="text" :placeholder="$t('b2b.form.preferredDatePh')" :class="inp('')" />
          </Field>
        </div>
        <Field :label="$t('b2b.form.location')">
          <input v-model="form.location" type="text" :placeholder="$t('b2b.form.locationPh')" :class="inp('')" />
        </Field>
        <Field :label="$t('b2b.form.message')" :error="err('message')">
          <textarea v-model="form.message" rows="4" :class="inp('message')" />
        </Field>
        <div>
          <label class="flex items-start gap-3 text-sm">
            <input v-model="form.privacy" type="checkbox" class="mt-1 accent-pine-800" />
            <span>
              {{ $t('booking.details.privacyPre') }}
              <NuxtLink :to="localePath('/datenschutz')" target="_blank" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('booking.details.privacyLink') }}</NuxtLink>
              {{ $t('b2b.form.privacyPost') }} *
            </span>
          </label>
          <p v-if="errors.privacy" class="mt-1 text-xs font-semibold text-red-700" role="alert">{{ $t('booking.errors.privacy') }}</p>
        </div>
        <p v-if="failed" class="text-sm font-semibold text-red-700" role="alert">{{ $t('b2b.form.failed') }}</p>
        <button type="submit" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy">
          {{ busy ? $t('booking.summary.processing') : $t('b2b.form.submit') }}
        </button>
      </form>
    </div>

    <div v-else class="border border-line bg-white p-8 text-center" role="status">
      <CheckCircle2 class="mx-auto h-10 w-10 text-pine-700" aria-hidden="true" />
      <h2 class="mt-4 font-display text-2xl font-semibold text-pine-900">{{ $t('b2b.form.thanksTitle') }}</h2>
      <p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{{ $t('b2b.form.thanksText') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { CheckCircle2 } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Field from '~/components/booking/Field.vue'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle, catalog } = useCourseTitles()
const { t, locale } = useI18n()
const localePath = useLocalePath()
const kinds = ['INHOUSE', 'VOUCHER'] as const
const institutions = ['SCHOOL', 'DAYCARE', 'OTHER'] as const
const courses = computed(() => catalog.value.map((c) => c.slug))

const form = reactive({
  kind: 'INHOUSE' as 'INHOUSE' | 'VOUCHER',
  organisation: '',
  institutionType: 'SCHOOL' as 'SCHOOL' | 'DAYCARE' | 'OTHER',
  contactName: '',
  email: '',
  phone: '',
  participants: null as number | null,
  courseSlug: '',
  preferredDate: '',
  location: '',
  message: '',
  privacy: false,
})
const errors = reactive<Record<string, string>>({})
const busy = ref(false)
const failed = ref(false)
const sent = ref(false)

const err = (k: string) => (errors[k] ? t(`booking.errors.${errors[k]}`) : '')
const inp = (k: string) => [
  'w-full rounded-sm border bg-paper px-4 py-3 text-sm focus:border-signal focus:outline-none',
  k && errors[k] ? 'border-red-600' : 'border-line',
]

function validate() {
  for (const k of Object.keys(errors)) delete errors[k]
  if (!form.organisation.trim()) errors.organisation = 'required'
  if (!form.contactName.trim()) errors.contactName = 'required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'email'
  if (!form.message.trim()) errors.message = 'required'
  if (form.participants != null && (!Number.isInteger(form.participants) || form.participants < 1)) errors.participants = 'required'
  if (!form.privacy) errors.privacy = 'required'
  return Object.keys(errors).length === 0
}

async function submit() {
  failed.value = false
  if (!validate()) return
  busy.value = true
  try {
    await $fetch('/api/enquiries', {
      method: 'POST',
      body: {
        kind: form.kind,
        organisation: form.organisation,
        institutionType: form.kind === 'VOUCHER' ? form.institutionType : undefined,
        insurerType: form.kind === 'VOUCHER' ? 'UNFALLKASSE' : undefined,
        contactName: form.contactName,
        email: form.email,
        phone: form.phone || undefined,
        participants: form.participants ?? undefined,
        courseSlug: form.courseSlug || undefined,
        preferredDate: form.preferredDate || undefined,
        location: form.location || undefined,
        message: form.message,
        locale: locale.value === 'en' ? 'en' : 'de',
      },
    })
    sent.value = true
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
