<template>
  <div>
    <div class="bg-pine-900 text-paper">
      <div class="layout-full py-16 lg:py-20">
        <p class="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-sage">
          <span class="h-px w-8 bg-sage" aria-hidden="true" /> {{ $t('pages.unternehmen.eyebrow') }}
        </p>
        <h1 class="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
          {{ $t('pages.unternehmen.title') }}
        </h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-paper/75">
          {{ $t('pages.unternehmen.lead') }}
        </p>
      </div>
    </div>

    <section class="border-b border-line bg-paper">
      <div class="layout-full py-16 lg:py-24">
        <SectionHeading
          :eyebrow="$t('pages.unternehmen.offersEyebrow')"
          :title="$t('pages.unternehmen.offersTitle')"
        />
        <div class="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <article v-for="item in offers" :key="item.title" data-reveal class="border border-line bg-white p-6">
            <component :is="item.icon" class="h-7 w-7 text-signal-deep" />
            <h3 class="mt-4 font-display text-xl font-semibold text-pine-900">{{ item.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-soft">{{ item.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="border-b border-line bg-white">
      <div class="layout-full py-16 lg:py-24">
        <SectionHeading
          :eyebrow="$t('pages.unternehmen.processEyebrow')"
          :title="$t('pages.unternehmen.processTitle')"
        />
        <ol class="mt-12 grid gap-6 md:grid-cols-3">
          <li v-for="(step, i) in steps" :key="step.title" data-reveal class="border-t-2 border-pine-900 pt-6">
            <p class="font-display text-4xl font-semibold text-signal/80">{{ String(i + 1).padStart(2, '0') }}</p>
            <h3 class="mt-3 font-display text-xl font-semibold text-pine-900">{{ step.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-ink-soft">{{ step.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="border-b border-line bg-paper-deep">
      <div class="layout-full grid gap-6 py-14 md:grid-cols-2 lg:py-16">
        <div class="border border-line bg-white p-6">
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('b2b.bg.title') }}</h2>
          <p class="mt-3 text-sm leading-relaxed text-ink-soft">{{ $t('b2b.bg.text') }}</p>
          <div class="mt-5 flex flex-wrap gap-3">
            <AppButton :to="localePath('/bg-abrechnung')" size="sm">{{ $t('b2b.bg.cta') }}</AppButton>
            <AppButton :to="localePath('/termine')" size="sm" variant="outline">{{ $t('b2b.bg.book') }}</AppButton>
          </div>
        </div>
        <div class="border border-line bg-white p-6">
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('b2b.voucher.title') }}</h2>
          <p class="mt-3 text-sm leading-relaxed text-ink-soft">{{ $t('b2b.voucher.text') }}</p>
          <p class="mt-4 text-sm font-semibold text-pine-800">{{ $t('b2b.voucher.hint') }}</p>
        </div>
      </div>
    </section>

    <section class="border-b border-line bg-paper">
      <div class="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-20">
        <SectionHeading
          :eyebrow="$t('pages.unternehmen.formEyebrow')"
          :title="$t('pages.unternehmen.formTitle')"
          :lead="$t('pages.unternehmen.formLead')"
        />
        <EnquiryForm class="mt-10" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Building2, CheckCircle2, MapPin, Users } from '@lucide/vue'
import { useLocalePath } from '#i18n'
import { useI18n } from 'vue-i18n'
import { usePageSeo } from '~/composables/usePageSeo'
import { useReveal } from '~/composables/useReveal'
import { resolveTm } from '~/composables/useSiteData'
import EnquiryForm from '~/components/b2b/EnquiryForm.vue'

useReveal()
usePageSeo('meta.titles.unternehmen', 'meta.descriptions.unternehmen')

const { tm, rt } = useI18n()
const localePath = useLocalePath()

const offerIcons = [MapPin, Users, Building2, CheckCircle2]

const offers = computed(() =>
  (resolveTm<{ title: string, text: string }[]>(tm('pages.unternehmen.offers'), rt) || []).map((o, i) => ({
    ...o,
    icon: offerIcons[i],
  })),
)

const steps = computed(() => resolveTm<{ title: string, text: string }[]>(tm('pages.unternehmen.steps'), rt) || [])

</script>
