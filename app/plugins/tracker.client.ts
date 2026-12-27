const REFRESH_EVERY_MS = 60 * 1000

export default defineNuxtPlugin(() => {
  const connected = useConnected()
  const online = useOnline()

  if (!rememberedIdentity())
    void openProfile(isTestModeStored() ? TEST_PROFILE : GUEST_PROFILE).then(() => recordVisit())
  listenForChanges(() => void reloadStore())

  function refresh() {
    if (document.visibilityState !== 'visible') return
    void recordVisit()
    requestSync(0)
  }

  watch([connected, online], () => requestSync(0))
  useEventListener(document, 'visibilitychange', refresh)
  useIntervalFn(refresh, REFRESH_EVERY_MS)
})
