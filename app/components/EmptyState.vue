<script setup lang="ts">
const { description, icon, title } = defineProps<{ description: string; icon: string; title: string }>()
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col items-center gap-3 py-16 text-center">
    <UIcon :name="icon" class="text-muted size-8" aria-hidden="true" />
    <h2 class="text-highlighted text-lg font-semibold">{{ title }}</h2>
    <p class="text-muted text-balance">{{ description }}</p>
    <div class="mt-2 flex flex-wrap justify-center gap-2"><slot /></div>
  </div>
</template>
