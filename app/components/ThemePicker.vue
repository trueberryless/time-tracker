<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const colorMode = useColorMode()
const { t } = useI18n()
const items = computed(() => [
  { icon: 'i-lucide-monitor', label: t('theme.system'), value: 'system' },
  { icon: 'i-lucide-sun', label: t('theme.light'), value: 'light' },
  { icon: 'i-lucide-moon', label: t('theme.dark'), value: 'dark' },
])
</script>

<template>
  <UTabs v-model="colorMode.preference" :items="items" :content="false" color="neutral" class="w-full sm:max-w-sm" />
</template>
