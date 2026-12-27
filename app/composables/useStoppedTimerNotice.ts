import { useI18n } from 'vue-i18n'

export function useStoppedTimerNotice() {
  const stopped = useStoppedTimers()
  const trackerUser = useTrackerUser()
  const toast = useToast()
  const { start } = useTimer()
  const { t } = useI18n()

  watch(stopped, ([sessionId]) => {
    if (!sessionId) return
    stopped.value = []
    const context = findSessionContext(trackerUser.value, sessionId)
    if (!context) return

    toast.add({
      actions: [{ label: t('timer.switchBack'), onClick: () => void start(context.task.id) }],
      description: t('timer.endedElsewhereBody', { name: context.task.name }),
      duration: 15_000,
      icon: 'i-lucide-timer',
      id: 'timer-ended',
      title: t('timer.endedElsewhere'),
    })
  })
}
