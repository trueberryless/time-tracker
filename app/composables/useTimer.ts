import { useI18n } from 'vue-i18n'

export function useTimer() {
  const { runningSession, user } = useTracker()
  const { openSwitcher } = useEditor()
  const { t } = useI18n()
  const toast = useToast()
  const lastTask = computed(() => {
    const [latest] = user.value ? getTrackableTasks(user.value) : []
    return latest && getLastWork(latest.task) > 0 ? latest : undefined
  })

  async function start(taskId: string) {
    const kickoff = await startTask(taskId)
    if (kickoff) toast.add({ icon: 'i-lucide-circle-play', title: t(kickoff) })
  }

  async function toggle() {
    if (runningSession.value) await stopTimer()
    else if (lastTask.value) await start(lastTask.value.task.id)
    else openSwitcher()
  }

  return { lastTask, runningSession, start, toggle }
}
