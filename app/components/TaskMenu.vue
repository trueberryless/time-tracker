<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { useI18n } from 'vue-i18n'

const {
  extraItems = [],
  projectId,
  task,
} = defineProps<{
  extraItems?: DropdownMenuItem[]
  projectId: string
  task: Task
}>()
const { t } = useI18n()
const { openSession, openTask } = useEditor()
const { removeTask } = useActions()
const confirming = ref(false)

const items = computed<DropdownMenuItem[][]>(() => [
  ...(extraItems.length ? [extraItems] : []),
  [
    { icon: 'i-lucide-pencil', label: t('common.edit'), onSelect: () => openTask({ task }) },
    { icon: 'i-lucide-calendar-plus', label: t('sessions.new'), onSelect: () => openSession({ taskId: task.id }) },
  ],
  [
    {
      color: 'error',
      icon: 'i-lucide-trash-2',
      label: t('common.delete'),
      onSelect: () => void (confirming.value = true),
    },
  ],
])

async function confirm() {
  confirming.value = false
  await removeTask(task, projectId)
}
</script>

<template>
  <div>
    <UDropdownMenu :items="items" :content="{ align: 'end' }">
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-ellipsis"
        :aria-label="`${$t('common.more')}: ${task.name}`"
      />
    </UDropdownMenu>
    <ConfirmDialog
      v-model:open="confirming"
      :title="$t('tasks.deleteConfirm', { name: task.name })"
      :description="$t('tasks.deleteBody')"
      :confirm-label="$t('common.delete')"
      @confirm="confirm"
    />
  </div>
</template>
