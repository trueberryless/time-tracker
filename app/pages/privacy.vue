<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const SECTIONS = ['s1', 's2', 's3', 's4', 's5', 's6'] as const

const user = useAuthUser()
const { t } = useI18n()
useHead(() => ({ title: `${t('privacy.title')} · Time Tracker` }))

const recordsUrl = computed(() => (user.value ? `https://pdsls.dev/at/${user.value.did}` : 'https://pdsls.dev'))
</script>

<template>
  <div class="max-w-2xl py-8">
    <h1 class="text-highlighted mb-2 text-3xl font-bold tracking-tight">{{ $t('privacy.title') }}</h1>
    <p class="text-muted text-sm">{{ $t('privacy.updated') }}</p>

    <template v-for="section in SECTIONS" :key="section">
      <h2 class="text-highlighted mt-10 mb-4 text-xl font-semibold tracking-tight">
        {{ $t(`privacy.${section}Title`) }}
      </h2>
      <i18n-t :keypath="`privacy.${section}Body`" tag="p" class="text-toned leading-relaxed">
        <template #link>
          <a
            :href="recordsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="text-accent underline underline-offset-4"
            >pdsls.dev</a
          >
        </template>
      </i18n-t>
    </template>
  </div>
</template>
