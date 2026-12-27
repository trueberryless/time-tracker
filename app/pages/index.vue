<script setup lang="ts">
import { subWeeks } from 'date-fns'
import { useI18n } from 'vue-i18n'

const RECENT_COUNT = 6

const { t } = useI18n()
useHead(() => ({ title: `${t('nav.dashboard')} · Time Tracker` }))

const { isAccount, loaded, user } = useTracker()
const { date, duration, message, percent, relative, timeRange } = useFormat()
const { exportCsv } = useBackup()
const { visited } = useVisited()
const { openProject } = useEditor()
const now = useNowMinute()
const dateRange = shallowRef<DateRange | undefined>({ from: subWeeks(new Date(), 6), to: new Date() })

const isNew = computed(() => !isAccount.value && user.value?.projects.length === 0)
const stats = computed(() => {
  if (!user.value) return null
  const time = now.value.getTime()
  return {
    lastWork: getLastWorkDate(user.value, dateRange.value),
    project: getTopProject(user.value, dateRange.value, time),
    smoothShare: getSmoothShare(user.value, dateRange.value, time),
    task: getTopTask(user.value, dateRange.value, time),
    workingTime: getWorkingTime(user.value, dateRange.value, undefined, time),
  }
})
const contexts = computed(() =>
  (user.value ? getSessionContexts(user.value) : []).filter(
    ({ session }) => !dateRange.value || isSessionInDateRange(session, dateRange.value),
  ),
)
const recentSessions = computed(() =>
  contexts.value.toSorted((a, b) => b.session.start.getTime() - a.session.start.getTime()),
)
const recentTasks = computed(() => [
  ...new Map(recentSessions.value.map(({ project, task }) => [task.id, { project, task }])).values(),
])
const slices = computed(() => (user.value ? getTasksPerProject(user.value, dateRange.value, t('charts.other')) : []))
const flowSeries = computed(() =>
  user.value ? getFlowPerPriority(user.value, dateRange.value, (priority) => t(`priority.${priority}`)) : [],
)
const mainFlow = computed(() => getMainFlow(flowSeries.value))

function getLeadText(lead: number | null | undefined) {
  if (lead === undefined) return undefined
  return lead === null ? t('dashboard.noOther') : t('dashboard.lead', { percent: percent(lead) })
}
</script>

<template>
  <ClientOnly>
    <WelcomeLanding v-if="loaded && isNew && !visited" />
    <PageSkeleton v-else-if="!loaded || !user || !stats" />
    <div v-else class="space-y-6">
      <PageHeader :title="$t('nav.dashboard')">
        <template v-if="user.projects.length">
          <DashboardDateRangePicker v-model="dateRange" />
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-file-spreadsheet"
            :aria-label="$t('dashboard.exportCsv')"
            :title="$t('dashboard.exportCsv')"
            @click="exportCsv(dateRange ?? {})"
          />
        </template>
      </PageHeader>
      <DashboardNotices />

      <EmptyState
        v-if="user.projects.length === 0"
        icon="i-lucide-folder-plus"
        :title="$t('projects.emptyTitle')"
        :description="$t('projects.emptyBody')"
      >
        <UButton :label="$t('projects.new')" icon="i-lucide-plus" @click="openProject()" />
      </EmptyState>

      <template v-else>
        <dl class="stats">
          <StatCard
            icon="i-lucide-clock"
            :label="$t('dashboard.workingTime')"
            :hint="stats.workingTime ? $t('dashboard.smoothShare', { percent: percent(stats.smoothShare) }) : undefined"
          >
            {{ duration(stats.workingTime) }}
          </StatCard>
          <StatCard icon="i-lucide-folder" :label="$t('dashboard.topProject')" :hint="getLeadText(stats.project?.lead)">
            {{ stats.project?.item.name ?? '–' }}
          </StatCard>
          <StatCard icon="i-lucide-list-checks" :label="$t('dashboard.topTask')" :hint="getLeadText(stats.task?.lead)">
            {{ stats.task?.item.name ?? '–' }}
          </StatCard>
          <StatCard
            icon="i-lucide-history"
            :label="$t('dashboard.lastWork')"
            :hint="stats.lastWork ? relative(stats.lastWork, now.getTime()) : undefined"
          >
            {{ stats.lastWork ? date(stats.lastWork) : '–' }}
          </StatCard>
        </dl>

        <div class="grid gap-6 lg:grid-cols-2">
          <section class="panel">
            <h2 class="text-highlighted font-semibold">{{ $t('dashboard.recentTasks') }}</h2>
            <p class="text-muted text-sm">{{ message({ count: recentTasks.length, key: 'dashboard.taskCount' }) }}</p>
            <ul class="divide-default mt-2 divide-y" role="list">
              <li v-for="{ project, task } in recentTasks.slice(0, RECENT_COUNT)" :key="task.id" class="work-row">
                <NuxtLink :to="`/tasks/${task.id}`" class="group min-w-0 flex-1 rounded-sm">
                  <span class="text-highlighted group-hover:text-accent block truncate font-medium">{{
                    task.name
                  }}</span>
                  <span class="text-muted block truncate text-sm"
                    >{{ project.name }} · {{ $t(`status.${task.status}`) }}</span
                  >
                </NuxtLink>
                <TaskTimerButton v-if="!project.archivedAt" :task="task" />
              </li>
            </ul>
            <p v-if="recentTasks.length === 0" class="text-muted py-6 text-center text-sm">
              {{ $t('dashboard.empty') }}
            </p>
          </section>

          <section class="panel">
            <h2 class="text-highlighted font-semibold">{{ $t('dashboard.recentSessions') }}</h2>
            <p class="text-muted text-sm">{{ message({ count: contexts.length, key: 'dashboard.sessionCount' }) }}</p>
            <ul class="divide-default mt-2 divide-y" role="list">
              <li v-for="{ project, session, task } in recentSessions.slice(0, RECENT_COUNT)" :key="session.id">
                <NuxtLink :to="`/sessions/${session.id}`" class="work-row group rounded-sm">
                  <span class="min-w-0 flex-1">
                    <span class="text-highlighted group-hover:text-accent block truncate font-medium">{{
                      task.name
                    }}</span>
                    <span class="text-muted block truncate text-sm">
                      {{ date(session.start, { day: 'numeric', month: 'short' }) }},
                      {{ timeRange(session.start, session.end) }}
                      <span class="sr-only">{{ project.name }}</span>
                    </span>
                  </span>
                  <UIcon
                    :name="FLOW_ICONS[session.flow]"
                    class="text-muted size-4 shrink-0"
                    :aria-label="$t(`flow.${session.flow}`)"
                  />
                  <span class="text-highlighted text-sm font-medium tabular-nums">
                    {{ duration(getSessionDuration(session, now.getTime())) }}
                  </span>
                </NuxtLink>
              </li>
            </ul>
            <p v-if="contexts.length === 0" class="text-muted py-6 text-center text-sm">{{ $t('dashboard.empty') }}</p>
          </section>

          <section class="panel flex flex-col gap-4">
            <div>
              <h2 class="text-highlighted font-semibold">{{ $t('charts.tasksPerProject') }}</h2>
              <p class="text-muted text-sm">
                {{
                  slices[0]
                    ? $t('charts.mostTasks', { count: slices[0].value, name: slices[0].label })
                    : $t('charts.noData')
                }}
              </p>
            </div>
            <ChartDonut
              :data="slices"
              :center-value="String(slices.reduce((sum, slice) => sum + slice.value, 0))"
              :center-label="$t('charts.tasks')"
              :title="$t('charts.tasksPerProject')"
              class="w-full max-w-72"
            />
            <ChartLegend :items="slices" />
          </section>

          <section class="panel flex flex-col gap-4">
            <div>
              <h2 class="text-highlighted font-semibold">{{ $t('charts.flowPerPriority') }}</h2>
              <p class="text-muted text-sm">
                {{
                  mainFlow
                    ? $t('charts.flowShare', { flow: $t(`flow.${mainFlow.flow}`), percent: percent(mainFlow.share) })
                    : $t('charts.noData')
                }}
              </p>
            </div>
            <ChartRadar
              :axes="FLOWS.map((flow) => $t(`flow.${flow}`))"
              :series="flowSeries"
              :title="$t('charts.flowPerPriority')"
              class="w-full max-w-72"
            />
            <ChartLegend :items="flowSeries" />
          </section>
        </div>

        <DashboardVisitsPanel v-if="user.settings.recordVisits || user.visits.length" :user="user" />
      </template>
    </div>
    <template #fallback><PageSkeleton /></template>
  </ClientOnly>
</template>
