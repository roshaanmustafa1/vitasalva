<template>
  <div>
    <div class="bg-pine-900 text-paper">
      <div class="layout-full py-14 lg:py-16">
        <p class="text-xs font-semibold uppercase tracking-[0.22em] text-sage">{{ $t('cert.eyebrow') }}</p>
        <h1 class="mt-3 font-display text-3xl font-semibold sm:text-4xl">{{ $t('cert.resultTitle') }}</h1>
      </div>
    </div>

    <section class="bg-paper-deep">
      <div class="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <p v-if="loading" class="text-sm text-ink-soft" role="status">{{ $t('booking.loading') }}</p>
        <div v-else-if="!cert" class="border border-line bg-white p-6" role="alert">
          <p class="text-sm font-semibold text-red-700">{{ $t('cert.notFound') }}</p>
          <NuxtLink :to="localePath('/zertifikat')" class="mt-3 inline-block text-sm font-semibold text-pine-700 underline underline-offset-4">{{ $t('cert.tryAgain') }}</NuxtLink>
        </div>
        <div v-else class="border border-line bg-white p-6">
          <p class="inline-flex items-center gap-2 rounded-full bg-sage/40 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-pine-900">
            <CheckCircle2 class="h-4 w-4" aria-hidden="true" /> {{ $t('cert.valid') }}
          </p>
          <dl class="mt-5 divide-y divide-line text-sm">
            <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('cert.name') }}</dt><dd class="font-semibold text-pine-900">{{ cert.name }}</dd></div>
            <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.course') }}</dt><dd>{{ courseTitle(cert.courseSlug) }}</dd></div>
            <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('booking.summary.date') }}</dt><dd>{{ fmt(cert.date) }}, {{ cert.city }}</dd></div>
            <div class="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"><dt class="font-semibold text-ink-soft">{{ $t('cert.issued') }}</dt><dd>{{ fmt(cert.issuedAt) }}</dd></div>
          </dl>
          <a :href="`/api/certificates/${encodeURIComponent(code)}/pdf`" target="_blank" rel="noopener" class="mt-6 inline-flex rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('cert.download') }}</a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { CheckCircle2 } from '@lucide/vue'
import { useLocalePath } from '#i18n'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
interface PublicCert { valid: boolean, name: string, courseSlug: string, date: string, city: string, issuedAt: string }

const { t, locale } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const code = String(route.params.code)
const cert = ref<PublicCert | null>(null)
const loading = ref(true)
const intl = computed(() => (locale.value === 'en' ? 'en-GB' : 'de-DE'))
const fmt = (iso: string) => new Intl.DateTimeFormat(intl.value, { dateStyle: 'long', timeZone: 'Europe/Berlin' }).format(new Date(iso))

useHead(() => ({ title: t('cert.resultTitle'), htmlAttrs: { lang: locale.value }, meta: [{ name: 'robots', content: 'noindex, nofollow' }] }))

onMounted(async () => {
  try {
    cert.value = await $fetch<PublicCert>(`/api/certificates/${encodeURIComponent(code)}`)
  } catch {
    cert.value = null
  } finally {
    loading.value = false
  }
})
</script>
