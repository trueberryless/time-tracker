<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t } = useI18n()
const { user } = useTracker()
const { openTask } = useEditor()
const { date, duration, message } = useFormat()
const now = useNowMinute()

const project = computed(() => (user.value ? findProject(user.value, String(route.params.id)) : undefined))
useHead(() => ({ title: `${project.value?.name ?? t('fields.project')} · Time Tracker` }))

const stats = computed(() => {
  if (!user.value || !project.value) return null
  const { projects } = user.value
  const current = project.value
  const sessions = current.tasks.flatMap((task) => task.sessions)
  return {
    archived: { count: projects.filter(({ archivedAt }) => archivedAt).length, key: 'compare.archivedOf' },
    createdBefore: {
      count: projects.filter(({ createdAt }) => createdAt < current.createdAt).length,
      key: 'compare.createdBefore',
    },
    duration: getProjectDuration(current, undefined, now.value.getTime()),
    highPriority: {
      count: current.tasks.filter(({ priority }) => priority === 'high').length,
      key: 'projects.highPriority',
    },
    priority: comparePriority(
      projects.map(({ priority }) => priority),
      current.priority,
      'project',
    ),
    sessions: { count: sessions.length, key: 'projects.sessionCount' },
    smooth: { count: sessions.filter(({ flow }) => flow === 'smooth').length, key: 'projects.smoothSessions' },
    status: compareStatus(
      projects.map(({ status }) => status),
      current.status,
      'project',
    ),
    tasks: { count: current.tasks.length, key: 'projects.taskCount' },
  }
})
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <EmptyState
      v-else-if="!project || !stats"
      icon="i-lucide-folder-x"
      :title="$t('errors.notFoundTitle')"
      :description="$t('projects.notFound')"
    >
      <UButton to="/projects" :label="$t('nav.projects')" />
    </EmptyState>
    <div v-else class="space-y-6">
      <PageHeader :title="project.name" :back="{ label: $t('nav.projects'), to: '/projects' }">
        <template #badges>
          <UBadge v-if="project.archivedAt" color="neutral" variant="subtle" :label="$t('fields.archived')" />
        </template>
        <UButton
          v-if="project.archivedAt"
          icon="i-lucide-archive-restore"
          :label="$t('projects.unarchive')"
          @click="unarchiveProject(project.id)"
        />
        <UButton v-else icon="i-lucide-plus" :label="$t('tasks.new')" @click="openTask({ projectId: project.id })" />
        <ProjectMenu :project="project" />
      </PageHeader>
      <p v-if="project.description" class="text-toned max-w-prose whitespace-pre-line">{{ project.description }}</p>

      <dl class="stats" :aria-label="$t('projects.overview')">
        <StatCard icon="i-lucide-clock" :label="$t('fields.duration')" :hint="duration(stats.duration, 'long')">
          {{ duration(stats.duration) }}
        </StatCard>
        <StatCard icon="i-lucide-list-checks" :label="$t('nav.tasks')" :hint="message(stats.highPriority)">
          {{ message(stats.tasks) }}
        </StatCard>
        <StatCard icon="i-lucide-timer" :label="$t('nav.sessions')" :hint="message(stats.smooth)">
          {{ message(stats.sessions) }}
        </StatCard>
        <StatCard icon="i-lucide-activity" :label="$t('fields.status')" :hint="message(stats.status)">
          <OptionLabel type="status" :value="project.status" />
        </StatCard>
        <StatCard icon="i-lucide-flag" :label="$t('fields.priority')" :hint="message(stats.priority)">
          <OptionLabel type="priority" :value="project.priority" />
        </StatCard>
        <StatCard icon="i-lucide-calendar-plus" :label="$t('fields.created')" :hint="message(stats.createdBefore)">
          {{ date(project.createdAt) }}
        </StatCard>
        <StatCard icon="i-lucide-calendar-cog" :label="$t('fields.updated')">{{
          date(project.lastUpdatedAt)
        }}</StatCard>
        <StatCard
          icon="i-lucide-archive"
          :label="$t('fields.archived')"
          :hint="project.archivedAt ? message(stats.archived) : undefined"
        >
          {{ project.archivedAt ? date(project.archivedAt) : '–' }}
        </StatCard>
      </dl>

      <section class="panel">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-highlighted font-semibold">{{ $t('nav.tasks') }}</h2>
          <UButton
            :to="{ path: '/tasks', query: { project: project.id } }"
            color="neutral"
            variant="ghost"
            size="sm"
            trailing-icon="i-lucide-arrow-right"
            :label="$t('common.viewAll')"
          />
        </div>
        <p v-if="project.tasks.length === 0" class="text-muted py-8 text-center text-sm">
          {{ $t('projects.noTasks') }}
        </p>
        <ReorderList v-else :items="project.tasks" :disabled="Boolean(project.archivedAt)" :on-move="reorderTask">
          <template #default="{ item: task, moveItems }">
            <NuxtLink :to="`/tasks/${task.id}`" class="group min-w-0 flex-1 rounded-sm">
              <span class="text-highlighted group-hover:text-accent block truncate font-medium">{{ task.name }}</span>
              <span class="text-muted block truncate text-sm">
                {{ $t(`status.${task.status}`) }} · {{ duration(getTaskDuration(task, undefined, now.getTime())) }}
              </span>
            </NuxtLink>
            <OptionLabel type="priority" :value="task.priority" class="text-muted text-sm max-sm:hidden" />
            <template v-if="!project.archivedAt">
              <TaskTimerButton :task="task" />
              <TaskMenu :task="task" :project-id="project.id" :extra-items="moveItems" />
            </template>
          </template>
        </ReorderList>
      </section>
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
