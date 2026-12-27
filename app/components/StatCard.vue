<script setup lang="ts">
const { hint, icon, label } = defineProps<{ hint?: string; icon: string; label: string }>()
</script>

<template>
  <div class="stat">
    <dt class="text-muted flex items-center gap-1.5 text-sm">
      <UIcon :name="icon" class="size-4 shrink-0" aria-hidden="true" />
      {{ label }}
    </dt>
    <dd class="mt-1 min-w-0">
      <div class="text-highlighted truncate text-xl font-semibold tabular-nums"><slot /></div>
      <p v-if="hint" class="text-muted mt-0.5 text-sm text-pretty">{{ hint }}</p>
    </dd>
  </div>
</template>
