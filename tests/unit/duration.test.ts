import { describe, expect, it } from 'vitest'

import { formatClock, formatDuration } from '~/utils/duration'

describe('formatDuration', () => {
  it('shows the two largest units', () => {
    expect(formatDuration(0, 'en')).toBe('0s')
    expect(formatDuration(62_000, 'en')).toBe('1m 2s')
    expect(formatDuration(3_723_000, 'en')).toBe('1h 2m')
  })

  it('writes units out in the language of the interface', () => {
    expect(formatDuration(7_260_000, 'en', 'long')).toBe('2 hours, 1 minute')
    expect(formatDuration(7_260_000, 'de', 'long')).toBe('2 Stunden, 1 Minute')
  })
})

describe('formatClock', () => {
  it('counts like a stopwatch', () => {
    expect(formatClock(5_000)).toBe('0:00:05')
    expect(formatClock(3_725_000)).toBe('1:02:05')
    expect(formatClock(-1)).toBe('0:00:00')
  })
})
