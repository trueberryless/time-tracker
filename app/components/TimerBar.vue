<script setup lang="ts">
const { docked = false } = defineProps<{ docked?: boolean }>()
const { loaded, user } = useTracker()
const { lastTask, runningSession, toggle } = useTimer()
const { openSwitcher } = useEditor()
const now = useSecondTicker()

const hasTasks = computed(() => Boolean(user.value && getTrackableTasks(user.value).length > 0))
const shown = computed(() => runningSession.value ?? lastTask.value)
const elapsed = computed(() =>
  runningSession.value ? formatClock(now.value.getTime() - runningSession.value.session.start.getTime()) : '',
)
</script>

<template>
  <ClientOnly>
    <section
      v-if="loaded && hasTasks"
      :aria-label="$t('timer.label')"
      class="timer-bar"
      :class="docked ? 'timer-bar-docked' : 'timer-bar-inline'"
      :data-running="runningSession ? '' : undefined"
    >
      <button type="button" class="timer-task" @click="openSwitcher">
        <span class="min-w-0 truncate">
          <span class="text-highlighted font-medium">{{ shown?.task.name ?? $t('timer.choose') }}</span>
          <span v-if="shown && docked" class="text-muted"> · {{ shown.project.name }}</span>
        </span>
        <UIcon name="i-lucide-chevrons-up-down" class="text-muted size-4 shrink-0" aria-hidden="true" />
        <span class="sr-only">{{ $t('timer.switch') }}</span>
      </button>
      <span
        v-if="runningSession"
        role="timer"
        aria-live="off"
        class="text-highlighted text-sm font-medium tabular-nums"
      >
        {{ elapsed }}
      </span>
      <UButton
        :icon="runningSession ? 'i-lucide-square' : 'i-lucide-play'"
        :size="docked ? 'lg' : 'sm'"
        :variant="runningSession ? 'solid' : 'soft'"
        :aria-label="
          runningSession
            ? $t('timer.stopTask', { name: runningSession.task.name })
            : lastTask
              ? $t('timer.resume', { name: lastTask.task.name })
              : $t('timer.choose')
        "
        @click="toggle"
      />
    </section>
  </ClientOnly>
</template>
