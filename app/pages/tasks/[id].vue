<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const RECENT_COUNT = 5

const route = useRoute()
const { t } = useI18n()
const { user } = useTracker()
const { openSession } = useEditor()
const { date, duration, message, timeRange } = useFormat()
const now = useSecondTicker()

const context = computed(() => (user.value ? findTaskContext(user.value, String(route.params.id)) : undefined))
useHead(() => ({ title: `${context.value?.task.name ?? t('fields.task')} · Time Tracker` }))

const isArchived = computed(() => Boolean(context.value?.project.archivedAt))
const running = computed(() => context.value?.task.sessions.find((session) => !session.end))
const recentSessions = computed(() => (context.value?.task.sessions ?? []).toReversed().slice(0, RECENT_COUNT))
const comparisons = computed(() => {
  if (!user.value || !context.value) return null
  const tasks = getAllTasks(user.value)
  const { priority, status } = context.value.task
  return {
    priority: comparePriority(
      tasks.map((task) => task.priority),
      priority,
      'task',
    ),
    status: compareStatus(
      tasks.map((task) => task.status),
      status,
      'task',
    ),
  }
})
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <EmptyState
      v-else-if="!context || !comparisons"
      icon="i-lucide-list-x"
      :title="$t('errors.notFoundTitle')"
      :description="$t('tasks.notFound')"
    >
      <UButton to="/tasks" :label="$t('nav.tasks')" />
    </EmptyState>
    <div v-else class="space-y-6">
      <PageHeader :title="context.task.name" :back="{ label: $t('nav.tasks'), to: '/tasks' }">
        <template #badges>
          <UBadge v-if="isArchived" color="neutral" variant="subtle" :label="$t('fields.archived')" />
        </template>
        <template v-if="!isArchived">
          <span v-if="running" role="timer" aria-live="off" class="text-highlighted font-medium tabular-nums">
            {{ formatClock(now.getTime() - running.start.getTime()) }}
          </span>
          <TaskTimerButton :task="context.task" show-label />
          <TaskMenu :task="context.task" :project-id="context.project.id" />
        </template>
      </PageHeader>
      <p v-if="isArchived" class="text-muted text-sm">{{ $t('tasks.archivedHint') }}</p>
      <p v-if="context.task.description" class="text-toned max-w-prose whitespace-pre-line">
        {{ context.task.description }}
      </p>

      <dl class="stats" :aria-label="$t('tasks.overview')">
        <StatCard icon="i-lucide-folder" :label="$t('fields.project')">
          <NuxtLink :to="`/projects/${context.project.id}`" class="hover:text-accent">{{
            context.project.name
          }}</NuxtLink>
        </StatCard>
        <StatCard icon="i-lucide-clock" :label="$t('fields.timeSpent')">
          {{ duration(getTaskDuration(context.task, undefined, now.getTime())) }}
        </StatCard>
        <StatCard icon="i-lucide-activity" :label="$t('fields.status')" :hint="message(comparisons.status)">
          <OptionLabel type="status" :value="context.task.status" />
        </StatCard>
        <StatCard icon="i-lucide-flag" :label="$t('fields.priority')" :hint="message(comparisons.priority)">
          <OptionLabel type="priority" :value="context.task.priority" />
        </StatCard>
      </dl>

      <section class="panel">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-highlighted font-semibold">{{ $t('dashboard.recentSessions') }}</h2>
          <div class="flex gap-1">
            <UButton
              :to="{ path: '/sessions', query: { task: context.task.id } }"
              color="neutral"
              variant="ghost"
              size="sm"
              :label="$t('common.viewAll')"
            />
            <UButton
              v-if="!isArchived"
              color="neutral"
              variant="outline"
              size="sm"
              icon="i-lucide-plus"
              :label="$t('sessions.new')"
              @click="openSession({ taskId: context.task.id })"
            />
          </div>
        </div>
        <ul class="divide-default divide-y" role="list">
          <li v-for="session in recentSessions" :key="session.id">
            <NuxtLink :to="`/sessions/${session.id}`" class="work-row group rounded-sm">
              <span class="min-w-0 flex-1">
                <span class="text-highlighted group-hover:text-accent block truncate font-medium">{{
                  date(session.start)
                }}</span>
                <span class="text-muted block text-sm">{{ timeRange(session.start, session.end) }}</span>
              </span>
              <OptionLabel type="flow" :value="session.flow" class="text-muted text-sm max-sm:hidden" />
              <span class="text-highlighted text-sm font-medium tabular-nums">
                {{ duration(getSessionDuration(session, now.getTime())) }}
              </span>
            </NuxtLink>
          </li>
        </ul>
        <p v-if="recentSessions.length === 0" class="text-muted py-8 text-center text-sm">
          {{ $t('sessions.emptyBody') }}
        </p>
      </section>

      <SessionCalendar
        :key="context.task.id"
        :task-id="context.task.id"
        :default-task-id="isArchived ? undefined : context.task.id"
      />
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
