import { useI18n } from 'vue-i18n'

import type { DateRange } from '~/utils/date-range'
import type { Message } from '~/utils/models'

const RELATIVE_UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
] as const

export function useFormat() {
  const { locale, t } = useI18n()

  function date(value: Date, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) {
    return new Intl.DateTimeFormat(locale.value, options).format(value)
  }

  function time(value: Date) {
    return date(value, { timeStyle: 'short' })
  }

  function dateTime(value: Date) {
    return date(value, { dateStyle: 'medium', timeStyle: 'short' })
  }

  function timeRange(start: Date, end: Date | null) {
    return `${time(start)} – ${end ? time(end) : t('calendar.now')}`
  }

  function relative(value: Date, now = Date.now()) {
    const seconds = Math.round((value.getTime() - now) / 1000)
    const formatter = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' })
    const unit = RELATIVE_UNITS.find(([, size]) => Math.abs(seconds) >= size)
    return unit ? formatter.format(Math.trunc(seconds / unit[1]), unit[0]) : formatter.format(0, 'second')
  }

  function range({ from, to }: DateRange = {}) {
    if (!from) return t('dashboard.allTime')
    return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }).formatRange(from, to ?? from)
  }

  function duration(value: number, display: 'long' | 'narrow' = 'narrow') {
    return formatDuration(value, locale.value, display)
  }

  function percent(value: number, options: Intl.NumberFormatOptions = {}) {
    return new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0, style: 'percent', ...options }).format(value)
  }

  function message({ count, key, params }: Message) {
    return count === undefined ? t(key, params ?? {}) : t(key, { count, ...params }, count)
  }

  return { date, dateTime, duration, locale, message, percent, range, relative, time, timeRange }
}
