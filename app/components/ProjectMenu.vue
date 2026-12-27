<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { useI18n } from 'vue-i18n'

const { extraItems = [], project } = defineProps<{
  extraItems?: DropdownMenuItem[]
  project: Project
}>()
const { t } = useI18n()
const { openProject } = useEditor()
const { archive, removeProject } = useActions()
const confirming = ref<'archive' | 'delete' | null>(null)

const items = computed<DropdownMenuItem[][]>(() => [
  ...(extraItems.length ? [extraItems] : []),
  project.archivedAt
    ? [
        {
          icon: 'i-lucide-archive-restore',
          label: t('projects.unarchive'),
          onSelect: () => void unarchiveProject(project.id),
        },
      ]
    : [
        { icon: 'i-lucide-pencil', label: t('common.edit'), onSelect: () => openProject(project) },
        { icon: 'i-lucide-archive', label: t('projects.archive'), onSelect: () => void (confirming.value = 'archive') },
      ],
  [
    {
      color: 'error',
      icon: 'i-lucide-trash-2',
      label: t('common.delete'),
      onSelect: () => void (confirming.value = 'delete'),
    },
  ],
])

async function confirm() {
  const action = confirming.value
  confirming.value = null
  await (action === 'archive' ? archive(project) : removeProject(project))
}
</script>

<template>
  <div>
    <UDropdownMenu :items="items" :content="{ align: 'end' }">
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-ellipsis"
        :aria-label="`${$t('common.more')}: ${project.name}`"
      />
    </UDropdownMenu>
    <ConfirmDialog
      :open="confirming !== null"
      :title="
        $t(confirming === 'archive' ? 'projects.archiveConfirm' : 'projects.deleteConfirm', { name: project.name })
      "
      :description="$t(confirming === 'archive' ? 'projects.archiveBody' : 'projects.deleteBody')"
      :confirm-label="$t(confirming === 'archive' ? 'projects.archive' : 'common.delete')"
      :color="confirming === 'archive' ? 'primary' : 'error'"
      @confirm="confirm"
      @update:open="confirming = null"
    />
  </div>
</template>
