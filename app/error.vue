<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { NuxtError } from '#app'

const { error } = defineProps<{ error: NuxtError }>()
const { t } = useI18n()
const isNotFound = computed(() => error.statusCode === 404)

useHead(() => ({ title: `${isNotFound.value ? t('errors.notFoundTitle') : t('errors.title')} · Time Tracker` }))
</script>

<template>
  <main class="bg-default grid min-h-dvh place-items-center p-6">
    <div class="max-w-sm space-y-4 text-center">
      <Logo :size="48" class="mx-auto" decorative />
      <h1 class="text-2xl font-bold tracking-tight">
        {{ isNotFound ? $t('errors.notFoundTitle') : $t('errors.title') }}
      </h1>
      <p class="text-muted">{{ isNotFound ? $t('errors.notFoundBody') : error.message }}</p>
      <UButton :label="$t('errors.home')" @click="clearError({ redirect: '/' })" />
    </div>
  </main>
</template>
