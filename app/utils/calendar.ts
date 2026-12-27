import { CalendarDate, type DateValue, getLocalTimeZone } from '@internationalized/date'

export function dateToCalendarDate(date: Date): CalendarDate {
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

export function calendarDateToDate(date: DateValue): Date {
  return date.toDate(getLocalTimeZone())
}
