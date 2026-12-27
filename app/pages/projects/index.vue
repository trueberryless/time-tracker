<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
useHead(() => ({ title: `${t('nav.projects')} · Time Tracker` }))

const { user } = useTracker()
const { openProject } = useEditor()
const { date, duration } = useFormat()
const { priorities, projectStatuses } = useOptions()
const rows = computed(() => (user.value ? getExtendedProjects(user.value) : []))
const facets = computed(() => [
  { columnId: 'status', options: projectStatuses.value, title: t('fields.status') },
  { columnId: 'priority', options: priorities.value, title: t('fields.priority') },
])

function getMoveItems(id: string) {
  const index = rows.value.findIndex((row) => row.id === id)
  return [
    {
      disabled: index === 0,
      icon: 'i-lucide-arrow-up',
      label: t('tasks.moveUp'),
      onSelect: () => void reorderProject(id, index - 1),
    },
    {
      disabled: index === rows.value.length - 1,
      icon: 'i-lucide-arrow-down',
      label: t('tasks.moveDown'),
      onSelect: () => void reorderProject(id, index + 1),
    },
  ]
}
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <div v-else class="space-y-6">
      <PageHeader :title="$t('nav.projects')">
        <UButton v-if="rows.length" icon="i-lucide-plus" :label="$t('projects.new')" @click="openProject()" />
      </PageHeader>
      <EmptyState
        v-if="rows.length === 0"
        icon="i-lucide-folder-plus"
        :title="$t('projects.emptyTitle')"
        :description="$t('projects.emptyBody')"
      >
        <UButton icon="i-lucide-plus" :label="$t('projects.new')" @click="openProject()" />
      </EmptyState>
      <DataTable
        v-else
        :rows="rows"
        :columns="PROJECT_COLUMNS"
        :facets="facets"
        :label="$t('nav.projects')"
        :row-to="(row) => `/projects/${row.id}`"
        search="name"
        :search-label="$t('projects.search')"
      >
        <template #cell-name="{ row }">
          <span class="truncate">{{ row.name }}</span>
          <UBadge v-if="row.isRunning" size="sm" :label="$t('timer.running')" />
          <UBadge v-if="row.isArchived" size="sm" color="neutral" variant="subtle" :label="$t('fields.archived')" />
        </template>
        <template #cell-status="{ row }"><OptionLabel type="status" :value="row.status" /></template>
        <template #cell-priority="{ row }"><OptionLabel type="priority" :value="row.priority" /></template>
        <template #cell-duration="{ row }">
          <span class="whitespace-nowrap tabular-nums">{{ duration(row.duration) }}</span>
        </template>
        <template #cell-createdAt="{ row }">{{ date(row.createdAt) }}</template>
        <template #cell-lastUpdatedAt="{ row }">{{ date(row.lastUpdatedAt) }}</template>
        <template #actions="{ row }"><ProjectMenu :project="row" :extra-items="getMoveItems(row.id)" /></template>
      </DataTable>
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
