<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t } = useI18n()
useHead(() => ({ title: `${t('nav.tasks')} · Time Tracker` }))

const { user } = useTracker()
const { openProject, openTask } = useEditor()
const { duration } = useFormat()
const { priorities, taskStatuses } = useOptions()
const rows = computed(() => (user.value ? getExtendedTasks(user.value) : []))
const filteredProject = computed(() =>
  user.value ? findProject(user.value, String(route.query.project ?? '')) : undefined,
)
const facets = computed(() => [
  {
    columnId: 'projectName',
    options: getUniqueNames(user.value?.projects.map(({ name }) => name) ?? []),
    title: t('fields.project'),
  },
  { columnId: 'status', options: taskStatuses.value, title: t('fields.status') },
  { columnId: 'priority', options: priorities.value, title: t('fields.priority') },
])
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <div v-else class="space-y-6">
      <PageHeader :title="$t('nav.tasks')">
        <UButton
          v-if="rows.length"
          icon="i-lucide-plus"
          :label="$t('tasks.new')"
          @click="openTask({ projectId: filteredProject?.id })"
        />
      </PageHeader>
      <EmptyState
        v-if="rows.length === 0"
        icon="i-lucide-list-plus"
        :title="$t('tasks.emptyTitle')"
        :description="$t('tasks.emptyBody')"
      >
        <UButton v-if="user.projects.length" icon="i-lucide-plus" :label="$t('tasks.new')" @click="openTask()" />
        <UButton v-else icon="i-lucide-plus" :label="$t('projects.new')" @click="openProject()" />
      </EmptyState>
      <DataTable
        v-else
        :key="route.fullPath"
        :rows="rows"
        :columns="TASK_COLUMNS"
        :facets="facets"
        :initial-filters="filteredProject ? { projectName: [filteredProject.name] } : undefined"
        :label="$t('nav.tasks')"
        :row-to="(row) => `/tasks/${row.id}`"
        search="name"
        :search-label="$t('tasks.search')"
      >
        <template #cell-name="{ row }">
          <span class="truncate">{{ row.name }}</span>
          <UBadge v-if="row.isRunning" size="sm" :label="$t('timer.running')" />
          <UBadge v-if="row.isArchived" size="sm" color="neutral" variant="subtle" :label="$t('fields.archived')" />
        </template>
        <template #cell-projectName="{ row }"><span class="block truncate">{{ row.projectName }}</span></template>
        <template #cell-status="{ row }"><OptionLabel type="status" :value="row.status" /></template>
        <template #cell-priority="{ row }"><OptionLabel type="priority" :value="row.priority" /></template>
        <template #cell-duration="{ row }">
          <span class="whitespace-nowrap tabular-nums">{{ duration(row.duration) }}</span>
        </template>
        <template #actions="{ row }">
          <div v-if="!row.isArchived" class="flex items-center justify-end gap-1">
            <TaskTimerButton :task="row" />
            <TaskMenu :task="row" :project-id="row.projectId" />
          </div>
        </template>
      </DataTable>
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
