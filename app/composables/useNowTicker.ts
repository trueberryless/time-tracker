export function useSecondTicker() {
  return useTicker(1000)
}

export function useNowMinute() {
  return useTicker(30 * 1000)
}

function useTicker(interval: number) {
  return useNow({ scheduler: (callback) => useIntervalFn(callback, interval) })
}
