import type { InstallPromptEvent } from '~/composables/useInstallApp'

export default defineNuxtPlugin(() => {
  const prompt = useInstallPrompt()
  const installedNow = useState('time-tracker-install-done', () => false)

  useEventListener(window, 'beforeinstallprompt', (event: Event) => {
    event.preventDefault()
    prompt.value = markRaw(event as InstallPromptEvent)
  })
  useEventListener(window, 'appinstalled', () => {
    prompt.value = null
    installedNow.value = true
  })
})
