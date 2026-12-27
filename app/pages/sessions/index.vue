<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t } = useI18n()
useHead(() => ({ title: `${t('nav.sessions')} · Time Tracker` }))

const { user } = useTracker()
const { openProject, openSession, openTask } = useEditor()
const { dateTime, duration } = useFormat()
const { flows } = useOptions()
const rows = computed(() => (user.value ? getExtendedSessions(user.value) : []))
const hasTasks = computed(() => Boolean(user.value && getTrackableTasks(user.value).length))
const filteredTask = computed(() =>
  user.value ? findTaskContext(user.value, String(route.query.task ?? ''))?.task : undefined,
)
const facets = computed(() => [
  {
    columnId: 'projectName',
    options: getUniqueNames(user.value?.projects.map(({ name }) => name) ?? []),
    title: t('fields.project'),
  },
  {
    columnId: 'taskName',
    options: getUniqueNames(user.value ? getAllTasks(user.value).map(({ name }) => name) : []),
    title: t('fields.task'),
  },
  { columnId: 'flow', options: flows.value, title: t('fields.flow') },
])

function edit(id: string) {
  const context = user.value ? findSessionContext(user.value, id) : undefined
  if (context) openSession({ session: context.session, taskId: context.task.id })
}
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <div v-else class="space-y-8">
      <PageHeader :title="$t('nav.sessions')">
        <UButton
          v-if="hasTasks"
          icon="i-lucide-plus"
          :label="$t('sessions.new')"
          @click="openSession({ taskId: filteredTask?.id })"
        />
      </PageHeader>
      <EmptyState
        v-if="!hasTasks && rows.length === 0"
        icon="i-lucide-calendar-clock"
        :title="$t('sessions.emptyTitle')"
        :description="$t('sessions.needTask')"
      >
        <UButton v-if="user.projects.length" icon="i-lucide-plus" :label="$t('tasks.new')" @click="openTask()" />
        <UButton v-else icon="i-lucide-plus" :label="$t('projects.new')" @click="openProject()" />
      </EmptyState>
      <template v-else>
        <SessionCalendar :key="filteredTask?.id" :task-id="filteredTask?.id" />
        <section class="space-y-4">
          <h2 class="text-highlighted text-lg font-semibold">{{ $t('sessions.list') }}</h2>
          <DataTable
            :key="route.fullPath"
            :rows="rows"
            :columns="SESSION_COLUMNS"
            :facets="facets"
            :initial-filters="filteredTask ? { taskName: [filteredTask.name] } : undefined"
            :label="$t('nav.sessions')"
            :row-to="(row) => `/sessions/${row.id}`"
          >
            <template #cell-start="{ row }"><span class="whitespace-nowrap">{{ dateTime(row.start) }}</span></template>
            <template #cell-taskName="{ row }"><span class="block truncate">{{ row.taskName }}</span></template>
            <template #cell-projectName="{ row }"><span class="block truncate">{{ row.projectName }}</span></template>
            <template #cell-flow="{ row }"><OptionLabel type="flow" :value="row.flow" /></template>
            <template #cell-end="{ row }">
              <span class="whitespace-nowrap">{{ row.end ? dateTime(row.end) : $t('timer.running') }}</span>
            </template>
            <template #cell-duration="{ row }">
              <span class="whitespace-nowrap tabular-nums">{{ duration(getSessionDuration(row)) }}</span>
            </template>
            <template #actions="{ row }">
              <UButton
                v-if="!row.isArchived"
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                :aria-label="`${$t('sessions.edit')}: ${row.taskName}, ${dateTime(row.start)}`"
                @click="edit(row.id)"
              />
            </template>
          </DataTable>
        </section>
      </template>
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
