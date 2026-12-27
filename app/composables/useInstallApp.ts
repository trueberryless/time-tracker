const DISMISS_KEY = 'time-tracker-install-dismissed'
const DISMISS_MS = 14 * 24 * 60 * 60 * 1000

function detectIos(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

function detectStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function readDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY))
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_MS
  } catch {
    return false
  }
}

export function useInstallPrompt() {
  return useState<InstallPromptEvent | null>('time-tracker-install-prompt', () => null)
}

export function useInstallApp() {
  const prompt = useInstallPrompt()
  const installedNow = useState('time-tracker-install-done', () => false)
  const ready = useState('time-tracker-install-ready', () => false)
  const ios = useState('time-tracker-install-ios', () => false)
  const standalone = useState('time-tracker-install-standalone', () => false)
  const dismissed = useState('time-tracker-install-dismissed', () => true)

  if (import.meta.client && !ready.value) {
    ios.value = detectIos()
    standalone.value = detectStandalone()
    dismissed.value = readDismissed()
    ready.value = true
  }

  const installed = computed(() => standalone.value || installedNow.value)
  const canPrompt = computed(() => !installed.value && prompt.value !== null)
  const needsIosSteps = computed(() => !installed.value && ios.value)
  const available = computed(() => ready.value && (canPrompt.value || needsIosSteps.value))
  const showBanner = computed(() => available.value && !dismissed.value)

  async function install(): Promise<boolean> {
    const event = prompt.value
    if (!event) return false
    prompt.value = null
    await event.prompt()
    const { outcome } = await event.userChoice
    return outcome === 'accepted'
  }

  function dismiss() {
    dismissed.value = true
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {}
  }

  return { installed, canPrompt, needsIosSteps, available, showBanner, install, dismiss }
}

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
