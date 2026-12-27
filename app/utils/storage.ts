export const COLOR_THEME_KEY = 'time-tracker-color-theme'

export function readSessionFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

export function writeSessionValue(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value)
  } catch {}
}

export function readSessionValue(key: string): string | null {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function removeSessionValue(key: string) {
  try {
    sessionStorage.removeItem(key)
  } catch {}
}
