<template>
  <div>
    <div class="no-print bg-pine-900 text-paper">
      <div class="layout-full py-14 lg:py-16">
        <p class="text-xs font-semibold uppercase tracking-[0.22em] text-sage">{{ $t('b2b.bgForm.eyebrow') }}</p>
        <h1 class="mt-3 max-w-3xl font-display text-3xl font-semibold sm:text-4xl">{{ $t('b2b.bgForm.title') }}</h1>
        <p class="mt-3 max-w-2xl text-base text-paper/75">{{ $t('b2b.bgForm.lead') }}</p>
      </div>
    </div>

    <section class="bg-paper-deep">
      <div class="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <div class="no-print mb-8 border border-line bg-white p-5">
          <ol class="list-decimal space-y-1 pl-5 text-sm text-ink-soft">
            <li v-for="n in 4" :key="n">{{ $t(`b2b.bgForm.steps.${n - 1}`) }}</li>
          </ol>
          <p class="mt-3 text-xs text-ink-soft">{{ $t('b2b.bgForm.disclaimer') }}</p>
        </div>

        <div class="no-print mb-6 grid gap-4 sm:grid-cols-2">
          <Field :label="$t('booking.details.insurerType')">
            <select v-model="f.insurer" :class="input">
              <option v-for="i in insurers" :key="i" :value="i">{{ $t(`booking.details.insurer.${i}`) }}</option>
            </select>
          </Field>
          <Field :label="$t('booking.details.memberNumber')">
            <input v-model="f.member" type="text" :class="input" />
          </Field>
          <Field :label="$t('booking.details.companyName').replace(' *', '')">
            <input v-model="f.company" type="text" :class="input" />
          </Field>
          <Field :label="$t('b2b.bgForm.contact')">
            <input v-model="f.contact" type="text" :class="input" />
          </Field>
          <Field :label="$t('booking.details.street').replace(' *', '')">
            <input v-model="f.street" type="text" :class="input" />
          </Field>
          <Field :label="$t('b2b.bgForm.postcodeCity')">
            <input v-model="f.postcodeCity" type="text" :class="input" />
          </Field>
          <Field :label="$t('b2b.bgForm.reference')">
            <input v-model="f.reference" type="text" :class="input" />
          </Field>
          <Field :label="$t('b2b.bgForm.participants')">
            <textarea v-model="f.participants" rows="3" :class="input" />
          </Field>
        </div>
        <button type="button" class="no-print mb-8 rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900" @click="print">
          {{ $t('b2b.bgForm.print') }}
        </button>

        <!-- Printable sheet -->
        <article class="print-sheet border border-line bg-white p-8 text-sm leading-relaxed text-ink">
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('b2b.bgForm.sheetTitle', { insurer: $t(`booking.details.insurer.${f.insurer}`) }) }}</h2>
          <p class="mt-1 text-ink-soft">VITASALVA</p>
          <dl class="mt-6 space-y-3">
            <div v-for="row in rows" :key="row.label" class="grid gap-1 sm:grid-cols-[12rem_1fr]">
              <dt class="font-semibold">{{ row.label }}</dt>
              <dd class="min-h-6 border-b border-line">{{ row.value }}</dd>
            </div>
          </dl>
          <p class="mt-6">{{ $t('b2b.bgForm.confirmation') }}</p>
          <div class="mt-12 grid gap-8 sm:grid-cols-2">
            <div><div class="h-px bg-ink" /><p class="mt-1 text-xs text-ink-soft">{{ $t('b2b.bgForm.signature') }}</p></div>
            <div><div class="h-px bg-ink" /><p class="mt-1 text-xs text-ink-soft">{{ $t('b2b.bgForm.stamp') }}</p></div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import Field from '~/components/booking/Field.vue'
import { usePageSeo } from '~/composables/usePageSeo'

usePageSeo('meta.titles.bgForm', 'meta.descriptions.bgForm')

const { t } = useI18n()
const insurers = ['BG', 'BGW', 'BGN'] as const
const f = reactive({
  insurer: 'BG' as (typeof insurers)[number],
  member: '',
  company: '',
  contact: '',
  street: '',
  postcodeCity: '',
  reference: '',
  participants: '',
})
const input = 'w-full rounded-sm border border-line bg-paper px-4 py-3 text-sm focus:border-signal focus:outline-none'

const rows = computed(() => [
  { label: t('booking.details.insurerType'), value: t(`booking.details.insurer.${f.insurer}`) },
  { label: t('booking.details.memberNumber'), value: f.member },
  { label: t('booking.details.companyName').replace(' *', ''), value: f.company },
  { label: t('b2b.bgForm.contact'), value: f.contact },
  { label: t('booking.details.street').replace(' *', ''), value: f.street },
  { label: t('b2b.bgForm.postcodeCity'), value: f.postcodeCity },
  { label: t('b2b.bgForm.reference'), value: f.reference },
  { label: t('b2b.bgForm.participants'), value: f.participants },
])

function print() {
  window.print()
}
</script>

<style>
@media print {
  .no-print,
  .site-header,
  footer {
    display: none !important;
  }
  .print-sheet {
    border: none;
    padding: 0;
  }
}
</style>
