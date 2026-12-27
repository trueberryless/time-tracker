<script setup lang="ts">
const { color } = defineProps<{ color: string }>()

const variants = computed(() => accessibleAccents(color))
const samples = computed(() => [
  { mode: 'light' as const, accent: variants.value?.light, contrast: '#ffffff' },
  { mode: 'dark' as const, accent: variants.value?.dark, contrast: '#000000' },
])
</script>

<template>
  <div class="accent-samples" aria-hidden="true">
    <div
      v-for="sample in samples"
      :key="sample.mode"
      class="accent-sample"
      :class="`accent-sample-${sample.mode}`"
      :style="{ '--sample': sample.accent, '--sample-contrast': sample.contrast }"
    >
      <span class="accent-sample-mode">
        <UIcon :name="sample.mode === 'light' ? 'i-lucide-sun' : 'i-lucide-moon'" class="size-3.5" />
        {{ $t(`theme.${sample.mode}`) }}
      </span>
      <span class="accent-sample-row">
        <span class="accent-sample-tick">
          <svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.6" /></svg>
        </span>
        <span class="accent-sample-done">{{ $t('settings.previewTask') }}</span>
      </span>
      <span class="accent-sample-row">
        <span class="accent-sample-box" />
        <span class="accent-sample-line" />
      </span>
      <span class="accent-sample-button">{{ $t('common.save') }}</span>
    </div>
  </div>
</template>
