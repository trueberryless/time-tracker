<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { CalendarEvent, CalendarView, EventTimes } from '~/utils/calendar-view'

const VIEW_STORAGE_KEY = 'time-tracker-calendar-view'

const { defaultTaskId, highlightId, initialDate, taskId } = defineProps<{
  defaultTaskId?: string
  highlightId?: string
  initialDate?: Date
  taskId?: string
}>()

const { user } = useTracker()
const { openSession } = useEditor()
const { date: formatDate, locale, timeRange } = useFormat()
const { t } = useI18n()
const toast = useToast()
const now = useSecondTicker()
const headingId = useId()
const view = ref<CalendarView>('week')
const date = ref(initialDate ?? new Date())
const announcement = ref('')

const events = computed(() => (user.value ? getCalendarEvents(user.value, { taskId }) : []))
const days = computed(() => getRangeDays(getViewRange(view.value === 'day' ? 'day' : 'week', date.value)))
const viewItems = computed(() => CALENDAR_VIEWS.map((value) => ({ label: t(`calendar.views.${value}`), value })))
const title = computed(() => {
  if (view.value === 'day') return formatDate(date.value, { dateStyle: 'full' })
  if (view.value !== 'week') return formatDate(date.value, { month: 'long', year: 'numeric' })
  const { end, start } = getViewRange('week', date.value)
  return new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(
    start,
    end,
  )
})

onMounted(() => {
  const stored = CALENDAR_VIEWS.find((value) => value === readSessionValue(VIEW_STORAGE_KEY))
  if (stored) view.value = stored
  else if (window.matchMedia('(max-width: 639px)').matches) view.value = 'day'
})

watch(view, (value) => writeSessionValue(VIEW_STORAGE_KEY, value))

function showDay(day: Date) {
  date.value = day
  view.value = 'day'
}

function create(start: Date, end: Date) {
  if (!user.value || getTrackableTasks(user.value).length === 0) {
    toast.add({ icon: 'i-lucide-info', title: t('sessions.needTask') })
    return
  }
  openSession({ end, start, taskId: defaultTaskId ?? taskId })
}

function open(event: CalendarEvent) {
  const context = user.value ? findSessionContext(user.value, event.id) : undefined
  if (!context) return
  if (event.isReadOnly) void navigateTo(`/sessions/${event.id}`)
  else openSession({ session: context.session, taskId: context.task.id })
}

async function change(event: CalendarEvent, times: EventTimes) {
  const context = user.value ? findSessionContext(user.value, event.id) : undefined
  if (!context || event.isReadOnly) return

  await saveSession({ ...context.session, ...times })
  announcement.value = t('calendar.moved', { name: event.taskName, time: timeRange(times.start, times.end) })
}
</script>

<template>
  <section class="space-y-4" :aria-labelledby="headingId">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="space-y-1">
        <h2 :id="headingId" class="text-highlighted text-lg font-semibold">{{ $t('calendar.title') }}</h2>
        <p class="text-muted text-sm max-md:hidden">{{ $t('calendar.hint') }}</p>
      </div>
      <UTabs
        v-model="view"
        :items="viewItems"
        :content="false"
        size="sm"
        color="neutral"
        :aria-label="$t('calendar.view')"
        class="max-sm:w-full"
      />
    </div>
    <div class="flex items-center gap-1">
      <UButton color="neutral" variant="outline" size="sm" :label="$t('calendar.today')" @click="date = new Date()" />
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-chevron-left"
        :aria-label="$t('calendar.previous')"
        @click="date = shiftDate(view, date, -1)"
      />
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-chevron-right"
        :aria-label="$t('calendar.next')"
        @click="date = shiftDate(view, date, 1)"
      />
      <h3 class="text-highlighted ms-1 min-w-0 truncate font-medium" aria-live="polite">{{ title }}</h3>
    </div>
    <p id="calendar-shortcuts" class="sr-only">{{ $t('calendar.keys') }}</p>
    <CalendarMonthView
      v-if="view === 'month'"
      :date="date"
      :events="events"
      :highlight-id="highlightId"
      :now="now"
      @change="change"
      @create="create"
      @open="open"
      @select-day="showDay"
    />
    <CalendarScheduleView
      v-else-if="view === 'schedule'"
      :date="date"
      :events="events"
      :highlight-id="highlightId"
      :now="now"
      @open="open"
      @select-day="showDay"
    />
    <CalendarTimeGrid
      v-else
      :key="`${view}-${days[0]?.toISOString()}`"
      :days="days"
      :events="events"
      :highlight-id="highlightId"
      :now="now"
      @change="change"
      @create="create"
      @open="open"
      @select-day="showDay"
    />
    <p class="sr-only" role="status">{{ announcement }}</p>
  </section>
</template>
