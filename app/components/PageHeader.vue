<script setup lang="ts">
const { back, title } = defineProps<{ back?: { label: string; to: string }; title: string }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
    <div class="flex min-w-0 flex-1 basis-40 items-center gap-2">
      <UButton
        v-if="back"
        :to="back.to"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        size="sm"
        class="-ms-2"
        :aria-label="back.label"
      />
      <h1 class="text-highlighted min-w-0 truncate text-2xl font-bold tracking-tight">{{ title }}</h1>
      <slot name="badges" />
    </div>
    <div class="flex items-center gap-2"><slot /></div>
  </div>
</template>
