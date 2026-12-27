<script setup lang="ts">
const { type, value } = defineProps<
  | { type: 'flow'; value: Flow }
  | { type: 'priority'; value: Priority }
  | { type: 'status'; value: ProjectStatus | TaskStatus }
>()

const icon = computed(() => {
  if (type === 'flow') return FLOW_ICONS[value as Flow]
  return type === 'priority' ? PRIORITY_ICONS[value as Priority] : STATUS_ICONS[value as TaskStatus]
})
</script>

<template>
  <span class="inline-flex min-w-0 items-center gap-1.5 align-middle">
    <UIcon :name="icon" class="text-muted size-4 shrink-0" aria-hidden="true" />
    <span class="truncate">{{ $t(`${type}.${value}`) }}</span>
  </span>
</template>
