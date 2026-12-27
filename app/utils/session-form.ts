import { addDays, format } from 'date-fns'

export function toDateInput(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function toTimeInput(date: Date): string {
  return format(date, 'HH:mm')
}

export function parseSessionTimes(input: SessionTimesInput, now = new Date()): SessionTimes | SessionTimesError {
  const start = combine(input.date, input.start, input.original?.start)
  if (!start) return { error: 'sessions.invalidTime' }
  if (input.isRunning) return start > now ? { error: 'sessions.startInFuture' } : { end: null, start }

  const end = combine(input.endDate, input.end, input.original?.end ?? undefined)
  if (!end) return { error: 'sessions.invalidTime' }
  if (end > start) return { end, start }
  if (input.date !== input.endDate) return { error: 'sessions.endBeforeStart' }
  return end < start ? { end: addDays(end, 1), start } : { error: 'sessions.endBeforeStart' }
}

/** Keeps the seconds of the original time while its minute is unchanged. */
function combine(date: string, time: string, original?: Date): Date | null {
  const value = new Date(`${date}T${time}`)
  if (Number.isNaN(value.getTime())) return null
  return original && toDateInput(original) === date && toTimeInput(original) === time ? original : value
}

export interface SessionTimes {
  end: Date | null
  start: Date
}

interface SessionTimesError {
  error: string
}

interface SessionTimesInput {
  date: string
  end: string
  endDate: string
  isRunning: boolean
  original?: { end: Date | null; start: Date }
  start: string
}
