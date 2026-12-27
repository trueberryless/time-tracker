<script setup lang="ts">
const { showLabel = false, task } = defineProps<{ showLabel?: boolean; task: Pick<Task, 'id' | 'name'> }>()
const { runningSession, start } = useTimer()
const isRunning = computed(() => runningSession.value?.task.id === task.id)
</script>

<template>
  <UButton
    :icon="isRunning ? 'i-lucide-square' : 'i-lucide-play'"
    :variant="isRunning ? 'solid' : 'soft'"
    :label="showLabel ? (isRunning ? $t('timer.stop') : $t('timer.start')) : undefined"
    :aria-label="$t(isRunning ? 'timer.stopTask' : 'timer.startTask', { name: task.name })"
    @click="isRunning ? stopTimer() : start(task.id)"
  />
</template>
