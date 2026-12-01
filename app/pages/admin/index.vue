<template>
  <div class="min-h-[60vh] bg-paper-deep">
    <div class="layout-full py-10">
      <p v-if="checking" class="text-sm text-ink-soft" role="status">{{ $t('booking.loading') }}</p>

      <form v-else-if="!email" class="mx-auto max-w-sm space-y-4 border border-line bg-white p-6" @submit.prevent="login">
        <h1 class="font-display text-2xl font-semibold text-pine-900">{{ $t('admin.loginTitle') }}</h1>
        <label class="block text-sm font-semibold">{{ $t('booking.details.email') }}
          <input v-model="form.email" type="email" autocomplete="username" class="mt-1 w-full rounded-sm border border-line bg-paper px-4 py-3 text-sm font-normal" />
        </label>
        <label class="block text-sm font-semibold" for="admin-password">{{ $t('admin.password') }}</label>
        <div class="relative">
          <input id="admin-password" v-model="form.password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" class="w-full rounded-sm border border-line bg-paper py-3 pl-4 pr-12 text-sm font-normal" />
          <button
            type="button"
            class="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-soft hover:text-pine-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
            :aria-label="showPassword ? $t('admin.hidePassword') : $t('admin.showPassword')"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="showPassword" class="h-5 w-5" aria-hidden="true" />
            <Eye v-else class="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p v-if="error" class="text-sm font-semibold text-red-700" role="alert">{{ error }}</p>
        <button type="submit" class="w-full rounded-full bg-pine-800 px-6 py-3 text-sm font-semibold text-white hover:bg-pine-900 disabled:opacity-60" :disabled="busy">{{ $t('account.login') }}</button>
      </form>

      <template v-else>
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 class="font-display text-2xl font-semibold text-pine-900">{{ $t('admin.title') }}</h1>
          <p class="text-sm text-ink-soft">{{ email }} · <button type="button" class="font-semibold text-pine-700 underline underline-offset-4" @click="logout">{{ $t('account.logout') }}</button></p>
        </div>
        <StatsCards />
        <div class="mb-6 flex flex-wrap gap-2" role="tablist">
          <button
            v-for="id in tabIds"
            :key="id"
            type="button"
            role="tab"
            :aria-selected="tab === id"
            class="rounded-full border px-4 py-2 text-sm font-semibold"
            :class="tab === id ? 'border-pine-800 bg-pine-800 text-white' : 'border-line bg-white text-pine-900 hover:bg-paper'"
            @click="tab = id"
          >
            {{ $t(`admin.tabs.${id}`) }}
          </button>
        </div>
        <BookingsTab v-if="tab === 'bookings'" />
        <SessionsTab v-else-if="tab === 'sessions'" />
        <LocationsTab v-else-if="tab === 'locations'" />
        <CoursesTab v-else-if="tab === 'courses'" />
        <CodesTab v-else-if="tab === 'codes'" />
        <EnquiriesTab v-else-if="tab === 'enquiries'" />
        <AuditTab v-else-if="tab === 'audit'" />
        <TrashTab v-else />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AuditTab from '~/components/admin/AuditTab.vue'
import BookingsTab from '~/components/admin/BookingsTab.vue'
import CodesTab from '~/components/admin/CodesTab.vue'
import CoursesTab from '~/components/admin/CoursesTab.vue'
import EnquiriesTab from '~/components/admin/EnquiriesTab.vue'
import LocationsTab from '~/components/admin/LocationsTab.vue'
import SessionsTab from '~/components/admin/SessionsTab.vue'
import StatsCards from '~/components/admin/StatsCards.vue'
import TrashTab from '~/components/admin/TrashTab.vue'
import { adminFetch, errMsg } from '~/composables/useAdminApi'

const { t, locale } = useI18n()
/** Internal admin area (DE/EN, not indexed). */
useHead(() => ({
  title: t('admin.metaTitle'),
  htmlAttrs: { lang: locale.value },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
}))

const tabIds = ['bookings', 'sessions', 'locations', 'courses', 'codes', 'enquiries', 'audit', 'trash'] as const
const tab = ref<(typeof tabIds)[number]>('bookings')
const checking = ref(true)
const email = ref('')
const busy = ref(false)
const showPassword = ref(false)
const error = ref('')
const form = reactive({ email: '', password: '' })

async function check() {
  try {
    email.value = (await adminFetch<{ email: string }>('/api/admin/me')).email
  } catch {
    email.value = ''
  } finally {
    checking.value = false
  }
}
async function login() {
  busy.value = true
  error.value = ''
  try {
    email.value = (await adminFetch<{ email: string }>('/api/admin/login', { method: 'POST', body: { ...form } })).email
    form.password = ''
  } catch (e) {
    error.value = errMsg(e, t)
  } finally {
    busy.value = false
  }
}
async function logout() {
  await adminFetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
  email.value = ''
}
onMounted(check)
</script>
