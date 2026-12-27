import { useI18n } from 'vue-i18n'

export function useEventLabel() {
  const { t } = useI18n()
  const { date, timeRange } = useFormat()

  function getEventLabel(event: CalendarEvent) {
    return t('calendar.event', {
      day: date(event.start, { dateStyle: 'full' }),
      flow: t(`flow.${event.flow}`),
      project: event.projectName,
      task: event.taskName,
      time: timeRange(event.start, event.end),
    })
  }

  return { getEventLabel }
}
