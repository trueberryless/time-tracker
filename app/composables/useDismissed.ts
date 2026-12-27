export function useDismissed(id: string, days: number) {
  const dismissedAt = useLocalStorage(`time-tracker-dismissed:${id}`, 0)
  const isDismissed = computed(() => Date.now() - dismissedAt.value < days * 24 * 60 * 60 * 1000)

  function dismiss() {
    dismissedAt.value = Date.now()
  }

  return { dismiss, isDismissed }
}
