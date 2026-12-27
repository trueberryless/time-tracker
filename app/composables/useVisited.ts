const VISITED_COOKIE = 'time-tracker-visited'
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60

export function useVisited() {
  const cookie = useCookie<string>(VISITED_COOKIE, { default: () => '', maxAge: ONE_YEAR_SECONDS, sameSite: 'lax' })
  const state = useState('time-tracker-visited', () => Boolean(cookie.value))

  function markVisited() {
    cookie.value = 'yes'
    state.value = true
  }

  return { visited: readonly(state), markVisited }
}
