import { describe, expect, it } from 'vitest'

import { parseSessionTimes } from '~/utils/session-form'

const INPUT = { date: '2026-01-05', end: '10:30', endDate: '2026-01-05', isRunning: false, start: '09:00' }

describe('parseSessionTimes', () => {
  it('reads the start and end', () => {
    expect(parseSessionTimes(INPUT)).toEqual({
      end: new Date('2026-01-05T10:30:00'),
      start: new Date('2026-01-05T09:00:00'),
    })
  })

  it('continues after midnight when the end is earlier than the start', () => {
    expect(parseSessionTimes({ ...INPUT, end: '01:00' })).toMatchObject({ end: new Date('2026-01-06T01:00:00') })
  })

  it('keeps the seconds of a time that was not changed', () => {
    const original = { end: new Date('2026-01-05T10:30:42'), start: new Date('2026-01-05T09:00:17') }

    expect(parseSessionTimes({ ...INPUT, original, start: '08:00' })).toEqual({
      end: original.end,
      start: new Date('2026-01-05T08:00:00'),
    })
  })

  it('explains what is wrong', () => {
    const now = new Date('2026-01-05T08:00:00')

    expect(parseSessionTimes({ ...INPUT, start: '' })).toEqual({ error: 'sessions.invalidTime' })
    expect(parseSessionTimes({ ...INPUT, end: '' })).toEqual({ error: 'sessions.invalidTime' })
    expect(parseSessionTimes({ ...INPUT, end: '09:00' })).toEqual({ error: 'sessions.endBeforeStart' })
    expect(parseSessionTimes({ ...INPUT, endDate: '2026-01-04' })).toEqual({ error: 'sessions.endBeforeStart' })
    expect(parseSessionTimes({ ...INPUT, isRunning: true }, now)).toEqual({ error: 'sessions.startInFuture' })
  })
})
