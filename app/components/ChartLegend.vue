<script setup lang="ts">
const { items } = defineProps<{ items: { color: string; label: string }[] }>()
</script>

<template>
  <ul class="text-muted flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm" aria-hidden="true">
    <li v-for="item in items" :key="item.label" class="flex min-w-0 items-center gap-1.5">
      <span class="size-2.5 shrink-0 rounded-xs" :style="{ background: item.color }" />
      <span class="truncate">{{ item.label }}</span>
    </li>
  </ul>
</template>
