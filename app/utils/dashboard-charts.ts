import type { BarDatum, ChartSlice, RadarSeries } from '~/utils/chart'
import type { DateRange } from '~/utils/date-range'
import { type Flow, FLOWS, PRIORITIES } from '~/utils/models'
import { getSessionContexts, isSessionInDateRange } from '~/utils/session'
import type { User } from '~/utils/user'

const MAX_SLICES = 4
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const YEARS = 10

export function getTasksPerProject(user: User, dateRange: DateRange | undefined, otherLabel: string): ChartSlice[] {
  const counts = user.projects
    .map(({ name, tasks }) => ({
      name,
      value: tasks.filter(
        (task) => !dateRange?.from || task.sessions.some((session) => isSessionInDateRange(session, dateRange)),
      ).length,
    }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value)
  const slices = counts
    .slice(0, MAX_SLICES)
    .map(({ name, value }, index) => ({ color: getChartColor(index), label: name, value }))
  const other = counts.slice(MAX_SLICES).reduce((total, { value }) => total + value, 0)

  return other > 0 ? [...slices, { color: 'var(--chart-other)', label: otherLabel, value: other }] : slices
}

export function getFlowPerPriority(
  user: User,
  dateRange: DateRange | undefined,
  getLabel: (priority: string) => string,
): RadarSeries[] {
  const sessions = getSessionContexts(user).filter(
    ({ session }) => !dateRange?.from || isSessionInDateRange(session, dateRange),
  )
  return PRIORITIES.toReversed().map((priority, index) => ({
    color: getChartColor(index),
    key: priority,
    label: getLabel(priority),
    values: FLOWS.map(
      (flow) => sessions.filter(({ session, task }) => session.flow === flow && task.priority === priority).length,
    ),
  }))
}

export function getMainFlow(series: RadarSeries[]): { flow: Flow; share: number } | null {
  const totals = FLOWS.map((flow, index) => ({
    flow,
    total: series.reduce((sum, { values }) => sum + (values[index] ?? 0), 0),
  }))
  const total = totals.reduce((sum, item) => sum + item.total, 0)
  if (total === 0) return null

  const highest = totals.reduce((max, item) => (item.total > max.total ? item : max))
  return { flow: highest.flow, share: highest.total / total }
}

export function getVisitsChart(user: User, group: VisitGroup, locale: string, now = new Date()): VisitsChart {
  const buckets = createBuckets(group, locale, now)
  const counts = new Map(buckets.map(({ id }) => [id, 0]))
  for (const { time } of user.visits) {
    const id = getBucketId(group, time)
    if (counts.has(id)) counts.set(id, counts.get(id)! + 1)
  }

  const data = buckets.map(({ id, label, shortLabel }) => ({ label, shortLabel, value: counts.get(id)! }))
  const filled = data.filter(({ value }) => value > 0)
  const average = filled.length ? filled.reduce((sum, { value }) => sum + value, 0) / filled.length : 0
  const currentId = getBucketId(group, now)
  const current = counts.get(currentId) ?? 0

  return {
    average,
    data,
    period: buckets.find(({ id }) => id === currentId)?.label ?? '',
    trend: average > 0 ? current / average - 1 : null,
  }
}

export function getChartColor(index: number): string {
  return `var(--chart-${(index % 5) + 1})`
}

function getBucketId(group: VisitGroup, date: Date) {
  if (group === 'week') return date.getDay()
  return group === 'month' ? date.getMonth() : date.getFullYear()
}

function createBuckets(group: VisitGroup, locale: string, now: Date) {
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options).format(date)

  if (group === 'week') {
    return WEEK_ORDER.map((id) => {
      const date = new Date(2026, 0, 4 + id)
      return { id, label: format(date, { weekday: 'long' }), shortLabel: format(date, { weekday: 'short' }) }
    })
  }
  if (group === 'month') {
    return Array.from({ length: 12 }, (_, id) => {
      const date = new Date(2026, id, 1)
      return { id, label: format(date, { month: 'long' }), shortLabel: format(date, { month: 'short' }) }
    })
  }
  return Array.from({ length: YEARS }, (_, index) => {
    const id = now.getFullYear() - YEARS + 1 + index
    return { id, label: String(id), shortLabel: String(id) }
  })
}

export type VisitGroup = 'month' | 'week' | 'year'

export interface VisitsChart {
  average: number
  data: BarDatum[]
  period: string
  trend: number | null
}
