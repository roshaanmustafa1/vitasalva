<template>
  <div>
    <div class="bg-pine-900 text-paper">
      <div class="layout-full py-14 lg:py-16">
        <p class="text-xs font-semibold uppercase tracking-[0.22em] text-sage">{{ $t('cert.eyebrow') }}</p>
        <h1 class="mt-3 max-w-3xl font-display text-3xl font-semibold sm:text-4xl">{{ $t('cert.title') }}</h1>
        <p class="mt-3 max-w-2xl text-base text-paper/75">{{ $t('cert.lead') }}</p>
      </div>
    </div>

    <section class="bg-paper-deep">
      <div class="layout-full grid gap-6 py-12 md:grid-cols-2">
        <form class="space-y-4 border border-line bg-white p-6" novalidate @submit.prevent="verify">
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('cert.verifyTitle') }}</h2>
          <Field :label="$t('cert.code')">
            <input v-model="code" type="text" autocomplete="off" :class="input" />
          </Field>
          <button type="submit" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="!code.trim()">{{ $t('cert.verify') }}</button>
        </form>

        <form class="space-y-4 border border-line bg-white p-6" novalidate @submit.prevent="lost">
          <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('cert.lostTitle') }}</h2>
          <p class="text-sm text-ink-soft">{{ $t('cert.lostText') }}</p>
          <Field :label="$t('cert.reference')">
            <input v-model="reference" type="text" autocomplete="off" :class="input" />
          </Field>
          <Field :label="$t('booking.details.email')">
            <input v-model="email" type="email" autocomplete="email" :class="input" />
          </Field>
          <p v-if="sent" class="text-sm font-semibold text-pine-700" role="status">{{ $t('cert.lostSent') }}</p>
          <p v-if="failed" class="text-sm font-semibold text-red-700" role="alert">{{ $t('cert.lostFailed') }}</p>
          <button type="submit" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy || !reference.trim() || !email.trim()">{{ $t('cert.lostSubmit') }}</button>
        </form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { ref } from 'vue'
import Field from '~/components/booking/Field.vue'
import { usePageSeo } from '~/composables/usePageSeo'

usePageSeo('meta.titles.zertifikat', 'meta.descriptions.zertifikat')

const localePath = useLocalePath()
const input = 'w-full rounded-sm border border-line bg-paper px-4 py-3 text-sm focus:border-signal focus:outline-none'
const code = ref('')
const reference = ref('')
const email = ref('')
const busy = ref(false)
const sent = ref(false)
const failed = ref(false)

function verify() {
  const c = code.value.trim()
  if (c) navigateTo(localePath(`/zertifikat/${encodeURIComponent(c)}`))
}

async function lost() {
  busy.value = true
  sent.value = false
  failed.value = false
  try {
    await $fetch('/api/certificates/lost', { method: 'POST', body: { reference: reference.value, email: email.value } })
    sent.value = true
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
