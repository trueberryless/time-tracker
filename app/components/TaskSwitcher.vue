<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const RECENT_COUNT = 5

const open = useSwitcherOpen()
const { user } = useTracker()
const { runningSession, start } = useTimer()
const { openTask } = useEditor()
const { t } = useI18n()

const groups = computed(() => {
  const tasks = user.value ? getTrackableTasks(user.value) : []
  const items = tasks.map(({ project, task }) => ({
    id: task.id,
    label: task.name,
    suffix: project.name,
    icon: task.id === runningSession.value?.task.id ? 'i-lucide-timer' : 'i-lucide-play',
    disabled: task.id === runningSession.value?.task.id,
    onSelect: () => {
      open.value = false
      void start(task.id)
    },
    worked: getLastWork(task) > 0,
  }))
  const recent = items.filter((item) => item.worked).slice(0, RECENT_COUNT)
  const rest = items.filter((item) => !recent.includes(item))

  return [
    { id: 'recent', items: recent, label: t('timer.recent') },
    { id: 'all', items: rest, label: t('timer.all') },
    {
      id: 'actions',
      items: [
        {
          icon: 'i-lucide-plus',
          label: t('tasks.new'),
          onSelect: () => {
            open.value = false
            openTask()
          },
        },
      ],
    },
  ].filter((group) => group.items.length > 0)
})
</script>

<template>
  <UModal v-model:open="open" :title="$t('timer.switch')" :description="$t('timer.switchHint')">
    <template #content>
      <UCommandPalette
        :groups="groups"
        :placeholder="$t('tasks.search')"
        :empty="{ description: $t('timer.noTasks') }"
        close
        class="h-96"
        @update:open="open = $event"
      >
        <template #empty>{{ $t('timer.noTasks') }}</template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
