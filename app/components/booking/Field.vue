<template>
  <label class="block">
    <span class="mb-1.5 block text-sm font-semibold text-ink">{{ label }}</span>
    <slot />
    <span v-if="error" class="mt-1 block text-xs font-semibold text-red-700" role="alert">{{ error }}</span>
  </label>
</template>

<script setup lang="ts">
defineProps<{ label: string, error?: string }>()
</script>
