const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

export function formatDuration(duration: number, locale: string, unitDisplay: 'long' | 'narrow' = 'narrow'): string {
  const hours = Math.floor(duration / HOUR)
  const minutes = Math.floor((duration % HOUR) / MINUTE)
  const seconds = Math.floor((duration % MINUTE) / SECOND)
  const parts: [number, string][] = [
    [hours, 'hour'],
    [minutes, 'minute'],
    [hours > 0 ? 0 : seconds, 'second'],
  ]
  const shown = parts.filter(([value]) => value > 0)
  if (shown.length === 0) shown.push([0, 'second'])

  return shown
    .map(([value, unit]) => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay }).format(value))
    .join(unitDisplay === 'long' ? ', ' : ' ')
}

export function formatClock(duration: number): string {
  const seconds = Math.max(0, Math.floor(duration / SECOND))
  const parts = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
  return parts.map((part, index) => (index === 0 ? String(part) : String(part).padStart(2, '0'))).join(':')
}
