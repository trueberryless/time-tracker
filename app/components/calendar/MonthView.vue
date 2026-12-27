<script setup lang="ts">
import { differenceInCalendarDays, isSameMonth, isToday } from 'date-fns'

const MAX_VISIBLE = 3
const DRAG_THRESHOLD = 4

const { date, events, highlightId, now } = defineProps<{
  date: Date
  events: CalendarEvent[]
  highlightId?: string
  now: Date
}>()
const emit = defineEmits<{
  change: [event: CalendarEvent, times: EventTimes]
  create: [start: Date, end: Date]
  open: [event: CalendarEvent]
  selectDay: [day: Date]
}>()

const { getEventLabel } = useEventLabel()
const { date: formatDate, time } = useFormat()
const drag = shallowRef<DragState | null>(null)
const weeks = computed(() => getMonthWeeks(date))
const weekdays = computed(() => weeks.value[0]?.map((day) => formatDate(day, { weekday: 'short' })) ?? [])

function getCellEvents(day: Date) {
  return getEventsOnDay(events, day, now)
}

function createOnDay(event: PointerEvent, day: Date) {
  if (event.button !== 0 || event.target !== event.currentTarget) return
  emit('create', minutesToDate(day, 9 * 60), minutesToDate(day, 10 * 60))
}

function startDrag(event: PointerEvent, calendarEvent: CalendarEvent, day: Date) {
  if (event.button !== 0) return
  event.stopPropagation()
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag.value = {
    day,
    event: calendarEvent,
    moved: false,
    originX: event.clientX,
    originY: event.clientY,
    targetDay: day,
  }
}

function updateDrag(event: PointerEvent) {
  const state = drag.value
  if (!state || state.event.isReadOnly) return

  const moved =
    state.moved ||
    Math.abs(event.clientX - state.originX) > DRAG_THRESHOLD ||
    Math.abs(event.clientY - state.originY) > DRAG_THRESHOLD
  const cell = document
    .elementsFromPoint(event.clientX, event.clientY)
    .find((element) => element instanceof HTMLElement && element.dataset.date)
  const targetDay = cell instanceof HTMLElement && cell.dataset.date ? new Date(cell.dataset.date) : state.targetDay
  drag.value = { ...state, moved, targetDay }
}

function finishDrag() {
  const state = drag.value
  drag.value = null
  if (!state) return

  if (!state.moved) {
    emit('open', state.event)
    return
  }

  const days = differenceInCalendarDays(state.targetDay, state.day)
  if (days !== 0) emit('change', state.event, moveEvent(state.event, days * MINUTES_PER_DAY, now))
}

function handleKeydown(event: KeyboardEvent, calendarEvent: CalendarEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('open', calendarEvent)
    return
  }
  if (!event.altKey || calendarEvent.isReadOnly) return

  const days = { ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7 }[event.key]
  if (!days) return
  event.preventDefault()
  emit('change', calendarEvent, moveEvent(calendarEvent, days * MINUTES_PER_DAY, now))
}

interface DragState {
  day: Date
  event: CalendarEvent
  moved: boolean
  originX: number
  originY: number
  targetDay: Date
}
</script>

<template>
  <div class="border-default overflow-hidden rounded-md border">
    <div class="bg-muted border-default grid grid-cols-7 border-b" aria-hidden="true">
      <div v-for="weekday in weekdays" :key="weekday" class="text-muted py-2 text-center text-xs uppercase">
        {{ weekday }}
      </div>
    </div>
    <div class="grid grid-cols-7">
      <template v-for="week in weeks" :key="week[0]?.toISOString()">
        <div
          v-for="day in week"
          :key="day.toISOString()"
          :data-date="day.toISOString()"
          :class="[
            'border-default border-default relative min-h-24 cursor-cell border-t border-l p-1 first:border-l-0 sm:min-h-28 [&:nth-child(7n+1)]:border-l-0',
            !isSameMonth(day, date) && 'bg-muted',
            drag?.moved && drag.targetDay.toDateString() === day.toDateString() && 'bg-elevated',
          ]"
          @pointerup="createOnDay($event, day)"
        >
          <button
            type="button"
            :class="[
              'hover:bg-elevated mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs',
              isToday(day) && 'bg-accent',
              !isSameMonth(day, date) && !isToday(day) && 'text-muted',
            ]"
            :aria-label="$t('calendar.showDay', { day: formatDate(day, { dateStyle: 'full' }) })"
            @click="emit('selectDay', day)"
          >
            {{ day.getDate() }}
          </button>
          <ul class="space-y-0.5">
            <li v-for="calendarEvent in getCellEvents(day).slice(0, MAX_VISIBLE)" :key="calendarEvent.id">
              <div
                role="button"
                tabindex="0"
                :aria-label="getEventLabel(calendarEvent)"
                :aria-describedby="calendarEvent.isReadOnly ? undefined : 'calendar-shortcuts'"
                :class="[
                  'flex min-h-6 items-center gap-1 truncate rounded-sm border-l-4 px-1 py-0.5 text-xs select-none',
                  calendarEvent.isReadOnly ? 'cursor-pointer border-dashed' : 'cursor-grab touch-none',
                  calendarEvent.id === highlightId && 'ring-2 ring-(--accent)',
                ]"
                :style="{
                  background: `color-mix(in oklab, ${calendarEvent.color} 18%, var(--ui-bg))`,
                  borderLeftColor: calendarEvent.color,
                }"
                @pointerdown="startDrag($event, calendarEvent, day)"
                @pointermove="updateDrag"
                @pointerup.stop="finishDrag"
                @pointercancel="drag = null"
                @keydown="handleKeydown($event, calendarEvent)"
              >
                <span class="hidden shrink-0 sm:inline">{{ time(calendarEvent.start) }}</span>
                <span class="truncate font-medium">{{ calendarEvent.taskName }}</span>
              </div>
            </li>
          </ul>
          <button
            v-if="getCellEvents(day).length > MAX_VISIBLE"
            type="button"
            class="text-muted hover:text-highlighted mt-0.5 min-h-6 rounded-sm px-1 text-xs"
            @click="emit('selectDay', day)"
          >
            {{ $t('calendar.more', { count: getCellEvents(day).length - MAX_VISIBLE }) }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
