import { describe, expect, it } from 'vitest'

import {
  type CalendarEvent,
  getDaySegments,
  getEventLineCount,
  getEventsOnDay,
  getMonthWeeks,
  getViewRange,
  isCompactEvent,
  moveEvent,
  resizeEvent,
  shiftDate,
  snapMinutes,
} from '~/utils/calendar-view'

function createEvent(id: string, start: string, end: string | null): CalendarEvent {
  return {
    color: 'red',
    end: end ? new Date(end) : null,
    flow: 'good',
    id,
    isReadOnly: false,
    projectName: 'Project',
    start: new Date(start),
    taskId: 'task',
    taskName: 'Task',
  }
}

describe('getViewRange', () => {
  it('starts weeks on Monday', () => {
    const { end, start } = getViewRange('week', new Date(2026, 8, 30))

    expect(start).toEqual(new Date(2026, 8, 28))
    expect(end.getDate()).toBe(4)
  })

  it('pads the month view to full weeks', () => {
    const weeks = getMonthWeeks(new Date(2026, 8, 15))

    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(weeks[0]![0]).toEqual(new Date(2026, 7, 31))
  })
})

describe('getDaySegments', () => {
  it('places overlapping sessions side by side', () => {
    const segments = getDaySegments(
      [
        createEvent('a', '2026-09-28T09:00:00', '2026-09-28T11:00:00'),
        createEvent('b', '2026-09-28T10:00:00', '2026-09-28T12:00:00'),
        createEvent('c', '2026-09-28T13:00:00', '2026-09-28T14:00:00'),
      ],
      new Date(2026, 8, 28),
    )

    expect(segments.map(({ column, columns, event }) => [event.id, column, columns])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 1],
    ])
  })

  it('clips sessions crossing midnight', () => {
    const [segment] = getDaySegments(
      [createEvent('a', '2026-09-27T22:00:00', '2026-09-28T02:00:00')],
      new Date(2026, 8, 28),
    )

    expect(segment).toMatchObject({ continuesBefore: true, endMinute: 120, startMinute: 0 })
  })

  it('draws running sessions until now', () => {
    const [segment] = getDaySegments(
      [createEvent('a', '2026-09-28T09:00:00', null)],
      new Date(2026, 8, 28),
      new Date('2026-09-28T10:30:00'),
    )

    expect(segment?.endMinute).toBe(630)
  })
})

describe('moveEvent', () => {
  it('keeps the duration', () => {
    const times = moveEvent(createEvent('a', '2026-09-28T09:00:00', '2026-09-28T10:00:00'), 90)

    expect(times).toEqual({ end: new Date('2026-09-28T11:30:00'), start: new Date('2026-09-28T10:30:00') })
  })
})

describe('resizeEvent', () => {
  it('keeps at least one snap step', () => {
    const times = resizeEvent(createEvent('a', '2026-09-28T09:00:00', '2026-09-28T10:00:00'), -120)

    expect(times.end).toEqual(new Date('2026-09-28T09:15:00'))
  })
})

describe('snapMinutes', () => {
  it('rounds to the nearest quarter hour', () => {
    expect(snapMinutes(7)).toBe(0)
    expect(snapMinutes(8)).toBe(15)
    expect(snapMinutes(-22)).toBe(-15)
  })
})

describe('getEventsOnDay', () => {
  it('lists the sessions of a day in order', () => {
    const events = [
      createEvent('late', '2026-09-28T15:00:00', '2026-09-28T16:00:00'),
      createEvent('early', '2026-09-27T23:00:00', '2026-09-28T01:00:00'),
      createEvent('other', '2026-09-29T09:00:00', '2026-09-29T10:00:00'),
    ]

    expect(getEventsOnDay(events, new Date(2026, 8, 28)).map((event) => event.id)).toEqual(['early', 'late'])
  })
})

describe('getEventLineCount', () => {
  it('counts only the lines that fit completely', () => {
    expect([8, 12, 24, 35, 36, 48, 51, 52].map(getEventLineCount)).toEqual([0, 1, 1, 1, 2, 2, 2, 3])
  })
})

describe('isCompactEvent', () => {
  it('is true when a regular line does not fit', () => {
    expect([12, 19, 20].map(isCompactEvent)).toEqual([true, true, false])
  })
})

describe('shiftDate', () => {
  it('moves by the length of the view', () => {
    const date = new Date(2026, 8, 28)

    expect(shiftDate('day', date, 1)).toEqual(new Date(2026, 8, 29))
    expect(shiftDate('week', date, -1)).toEqual(new Date(2026, 8, 21))
    expect(shiftDate('schedule', date, 1)).toEqual(new Date(2026, 9, 28))
  })
})
