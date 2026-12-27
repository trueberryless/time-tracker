<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t } = useI18n()
const { user } = useTracker()
const { openSession } = useEditor()
const { date, duration, message, timeRange } = useFormat()
const now = useSecondTicker()

const context = computed(() => (user.value ? findSessionContext(user.value, String(route.params.id)) : undefined))
const length = computed(() => (context.value ? getSessionDuration(context.value.session, now.value.getTime()) : 0))
const title = computed(() => t('sessions.title', { duration: duration(length.value) }))
useHead(() => ({ title: `${title.value} · Time Tracker` }))

const isArchived = computed(() => Boolean(context.value?.project.archivedAt))
const comparisons = computed(() => {
  if (!user.value || !context.value) return null
  const { session } = context.value
  const others = getAllSessions(user.value).filter(({ id }) => id !== session.id)
  return {
    duration: compareDuration(
      others.map((other) => getSessionDuration(other, now.value.getTime())),
      length.value,
    ),
    flow: compareFlow(
      others.map(({ flow }) => flow),
      session.flow,
    ),
  }
})
</script>

<template>
  <ClientOnly>
    <PageSkeleton v-if="!user" />
    <EmptyState
      v-else-if="!context || !comparisons"
      icon="i-lucide-calendar-x"
      :title="$t('errors.notFoundTitle')"
      :description="$t('sessions.notFound')"
    >
      <UButton to="/sessions" :label="$t('nav.sessions')" />
    </EmptyState>
    <div v-else class="space-y-6">
      <PageHeader :title="title" :back="{ label: $t('nav.sessions'), to: '/sessions' }">
        <template #badges>
          <UBadge v-if="!context.session.end" :label="$t('timer.running')" />
          <UBadge v-if="isArchived" color="neutral" variant="subtle" :label="$t('fields.archived')" />
        </template>
        <UButton v-if="!context.session.end" icon="i-lucide-square" :label="$t('timer.stop')" @click="stopTimer()" />
        <UButton
          v-if="!isArchived"
          color="neutral"
          variant="outline"
          icon="i-lucide-pencil"
          :label="$t('common.edit')"
          @click="openSession({ session: context.session, taskId: context.task.id })"
        />
      </PageHeader>
      <p class="text-muted">
        {{ date(context.session.start) }}, {{ timeRange(context.session.start, context.session.end) }}
      </p>
      <p v-if="context.session.description" class="text-toned max-w-prose whitespace-pre-line">
        {{ context.session.description }}
      </p>

      <dl class="stats" :aria-label="$t('sessions.overview')">
        <StatCard icon="i-lucide-folder" :label="$t('fields.project')">
          <NuxtLink :to="`/projects/${context.project.id}`" class="hover:text-accent">{{
            context.project.name
          }}</NuxtLink>
        </StatCard>
        <StatCard icon="i-lucide-list-checks" :label="$t('fields.task')">
          <NuxtLink :to="`/tasks/${context.task.id}`" class="hover:text-accent">{{ context.task.name }}</NuxtLink>
        </StatCard>
        <StatCard icon="i-lucide-clock" :label="$t('fields.duration')" :hint="message(comparisons.duration)">
          {{ duration(length) }}
        </StatCard>
        <StatCard icon="i-lucide-activity" :label="$t('fields.flow')" :hint="message(comparisons.flow)">
          <OptionLabel type="flow" :value="context.session.flow" />
        </StatCard>
      </dl>

      <SessionCalendar
        :key="context.session.id"
        :highlight-id="context.session.id"
        :initial-date="context.session.start"
        :default-task-id="isArchived ? undefined : context.task.id"
      />
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
