<template>
  <div>
    <div class="bg-pine-900 text-paper">
      <div class="layout-full py-14 lg:py-16">
        <p class="text-xs font-semibold uppercase tracking-[0.22em] text-sage">{{ $t('account.eyebrow') }}</p>
        <h1 class="mt-3 font-display text-3xl font-semibold sm:text-4xl">{{ $t('account.title') }}</h1>
        <p class="mt-3 max-w-2xl text-base text-paper/75">{{ $t('account.lead') }}</p>
      </div>
    </div>

    <section class="bg-paper-deep">
      <div class="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <p v-if="checking" class="text-sm text-ink-soft" role="status">{{ $t('booking.loading') }}</p>

        <!-- Login / register -->
        <form v-else-if="!user" class="space-y-4 border border-line bg-white p-6" novalidate @submit.prevent="submitAuth">
          <div class="flex gap-2" role="group">
            <button v-for="m in (['login', 'register'] as const)" :key="m" type="button" class="rounded-full border px-5 py-2 text-sm font-semibold" :class="mode === m ? 'border-pine-800 bg-pine-800 text-white' : 'border-line bg-white text-pine-900'" :aria-pressed="mode === m" @click="mode = m; error = ''">
              {{ $t(`account.${m}`) }}
            </button>
          </div>
          <div v-if="mode === 'register'" class="grid gap-4 sm:grid-cols-2">
            <Field :label="$t('booking.details.firstName') + ' *'"><input v-model="form.firstName" type="text" autocomplete="given-name" :class="input" /></Field>
            <Field :label="$t('booking.details.lastName') + ' *'"><input v-model="form.lastName" type="text" autocomplete="family-name" :class="input" /></Field>
          </div>
          <Field :label="$t('booking.details.email') + ' *'"><input v-model="form.email" type="email" autocomplete="username" :class="input" /></Field>
          <Field :label="$t('account.password') + ' *'"><input v-model="form.password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" :class="input" /></Field>
          <p v-if="mode === 'register'" class="text-xs text-ink-soft">{{ $t('account.passwordHint') }}</p>
          <p v-if="error" class="text-sm font-semibold text-red-700" role="alert">{{ error }}</p>
          <button type="submit" class="rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy">{{ $t(`account.${mode}`) }}</button>
          <p class="text-xs text-ink-soft">{{ $t('account.guestHint') }}</p>
        </form>

        <!-- Dashboard -->
        <div v-else class="space-y-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-sm">{{ $t('account.hello', { name: user.firstName }) }} · <span class="text-ink-soft">{{ user.email }}</span></p>
            <button type="button" class="text-sm font-semibold text-pine-700 underline underline-offset-4" @click="logout">{{ $t('account.logout') }}</button>
          </div>
          <p v-if="msg" class="border border-line bg-white p-3 text-sm font-semibold" :class="bad ? 'text-red-700' : 'text-pine-800'" role="status">{{ msg }}</p>

          <div>
            <h2 class="font-display text-xl font-semibold text-pine-900">{{ $t('account.bookings') }}</h2>
            <ul class="mt-4 space-y-3">
              <li v-for="b in bookings" :key="b.token" class="border border-line bg-white p-4 text-sm">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="font-semibold text-pine-900">{{ courseTitle(b.courseSlug) }} · {{ b.city }}</p>
                    <p>{{ fmt(b.startsAt) }} · {{ b.reference }}</p>
                    <p class="text-xs text-ink-soft">{{ $t(`booking.manage.status.${b.status}`) }} · {{ money(b.totalCents) }}</p>
                  </div>
                  <NuxtLink :to="localePath(`/buchung/${b.token}`)" class="rounded-full border border-line px-4 py-2 text-xs font-semibold hover:bg-paper-deep">{{ $t('account.manage') }}</NuxtLink>
                </div>
                <ul v-if="b.participants.some((p) => p.certificate)" class="mt-3 space-y-1 border-t border-line pt-3">
                  <li v-for="p in b.participants.filter((x) => x.certificate)" :key="p.certificate!" class="flex flex-wrap justify-between gap-2">
                    <span>{{ p.name }}</span>
                    <a :href="`/api/certificates/${encodeURIComponent(p.certificate!)}/pdf`" target="_blank" rel="noopener" class="font-semibold text-pine-700 underline underline-offset-4">{{ $t('cert.download') }}</a>
                  </li>
                </ul>
              </li>
              <li v-if="!bookings.length" class="text-sm text-ink-soft">{{ $t('account.noBookings') }}</li>
            </ul>
          </div>

          <form class="space-y-3 border border-line bg-white p-5" novalidate @submit.prevent="claim">
            <h2 class="font-display text-lg font-semibold text-pine-900">{{ $t('account.claimTitle') }}</h2>
            <p class="text-sm text-ink-soft">{{ $t('account.claimText') }}</p>
            <input v-model="claimToken" type="text" :class="input" :aria-label="$t('account.claimTitle')" />
            <button type="submit" class="rounded-full border border-pine-700 px-5 py-2.5 text-sm font-semibold text-pine-800 hover:bg-paper-deep disabled:opacity-50" :disabled="!claimToken.trim()">{{ $t('account.claim') }}</button>
          </form>

          <form class="space-y-3 border border-line bg-white p-5" novalidate @submit.prevent="saveProfile">
            <h2 class="font-display text-lg font-semibold text-pine-900">{{ $t('account.profile') }}</h2>
            <div class="grid gap-3 sm:grid-cols-2">
              <Field :label="$t('booking.details.firstName')"><input v-model="profile.firstName" type="text" :class="input" /></Field>
              <Field :label="$t('booking.details.lastName')"><input v-model="profile.lastName" type="text" :class="input" /></Field>
              <Field :label="$t('account.currentPassword')"><input v-model="profile.currentPassword" type="password" autocomplete="current-password" :class="input" /></Field>
              <Field :label="$t('account.newPassword')"><input v-model="profile.newPassword" type="password" autocomplete="new-password" :class="input" /></Field>
            </div>
            <button type="submit" class="rounded-full bg-pine-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pine-900">{{ $t('account.save') }}</button>
          </form>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#i18n'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Field from '~/components/booking/Field.vue'
import { usePageSeo } from '~/composables/usePageSeo'
import { useCourseTitles } from '~/composables/useCourseTitles'

const { title: courseTitle } = useCourseTitles()
interface Me { email: string, firstName: string, lastName: string }
interface AccountBooking { token: string, reference: string | null, status: string, totalCents: number, courseSlug: string, city: string, startsAt: string, participants: Array<{ name: string, certificate: string | null }> }

usePageSeo('meta.titles.konto', 'meta.descriptions.konto')
const { t, locale } = useI18n()
const localePath = useLocalePath()
const input = 'w-full rounded-sm border border-line bg-paper px-4 py-3 text-sm focus:border-signal focus:outline-none'
const headers = { 'x-requested-with': 'vitasalva' }
const intl = computed(() => (locale.value === 'en' ? 'en-GB' : 'de-DE'))
const fmt = (iso: string) => new Intl.DateTimeFormat(intl.value, { dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date(iso))
const money = (c: number) => new Intl.NumberFormat(intl.value, { style: 'currency', currency: 'EUR' }).format(c / 100)

const checking = ref(true)
const user = ref<Me | null>(null)
const bookings = ref<AccountBooking[]>([])
const mode = ref<'login' | 'register'>('login')
const form = reactive({ firstName: '', lastName: '', email: '', password: '' })
const profile = reactive({ firstName: '', lastName: '', currentPassword: '', newPassword: '' })
const claimToken = ref('')
const busy = ref(false)
const error = ref('')
const msg = ref('')
const bad = ref(false)
const say = (m: string, isBad = false) => { msg.value = m; bad.value = isBad }

function errText(e: unknown) {
  const x = e as { statusCode?: number, statusMessage?: string, data?: { statusMessage?: string } }
  const code = x.statusCode
  if (code === 401) return t('account.errors.credentials')
  if (code === 409) return t('account.errors.exists')
  if (code === 429) return t('account.errors.tooMany')
  if (code === 503) return t('account.errors.unavailable')
  return t('account.errors.generic')
}

async function loadAll() {
  user.value = await $fetch<Me>('/api/account/me', { headers })
  profile.firstName = user.value.firstName
  profile.lastName = user.value.lastName
  bookings.value = await $fetch<AccountBooking[]>('/api/account/bookings', { headers })
}

async function submitAuth() {
  error.value = ''
  if (!form.email.trim() || !form.password || (mode.value === 'register' && (!form.firstName.trim() || !form.lastName.trim()))) {
    error.value = t('booking.errors.fixFields')
    return
  }
  busy.value = true
  try {
    await $fetch(`/api/account/${mode.value}`, { method: 'POST', headers, body: { ...form } })
    form.password = ''
    await loadAll()
  } catch (e) {
    error.value = errText(e)
  } finally {
    busy.value = false
  }
}

async function logout() {
  await $fetch('/api/account/logout', { method: 'POST', headers }).catch(() => {})
  user.value = null
  bookings.value = []
}

async function claim() {
  try {
    await $fetch('/api/account/claim', { method: 'POST', headers, body: { token: claimToken.value } })
    claimToken.value = ''
    bookings.value = await $fetch<AccountBooking[]>('/api/account/bookings', { headers })
    say(t('account.claimed'))
  } catch (e) {
    say(errText(e), true)
  }
}

async function saveProfile() {
  try {
    const body: Record<string, string> = { firstName: profile.firstName, lastName: profile.lastName }
    if (profile.newPassword) Object.assign(body, { newPassword: profile.newPassword, currentPassword: profile.currentPassword })
    user.value = await $fetch<Me>('/api/account/me', { method: 'PUT', headers, body })
    profile.currentPassword = ''
    profile.newPassword = ''
    say(t('account.saved'))
  } catch (e) {
    say(errText(e), true)
  }
}

onMounted(async () => {
  try {
    await loadAll()
  } catch {
    user.value = null
  } finally {
    checking.value = false
  }
})
</script>
