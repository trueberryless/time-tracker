import { describe, expect, it } from 'vitest'

import { createTestUser } from '../support/user'

const RANGE = { from: new Date('2026-01-05T00:00:00Z'), to: new Date('2026-01-05T00:00:00Z') }

describe('comparisons', () => {
  const user = createTestUser()

  it('compares priority, status and flow with everything else', () => {
    expect(getTaskPriorityComparison(user, 'high')).toBe('Higher priority than 1 other task')
    expect(getTaskPriorityComparison(user, 'low')).toBe('Lower priority than 1 other task')
    expect(getTaskStatusComparison(user, 'backlog')).toBe('No other tasks have the same status')
    expect(getFlowComparison(user, 'smooth')).toBe('Better flow than 1 other session')
  })

  it('compares the duration of a session with the others', () => {
    const now = new Date('2026-01-06T12:00:00Z').getTime()
    const [short, long] = getAllSessions(user)

    expect(getDurationComparison(user, long!, now)).toBe('Longer than 1 other session')
    expect(getDurationComparison(user, short!, now)).toBe('Shorter than 1 other session')
  })
})

describe('the date range', () => {
  const user = createTestUser()

  it('limits the working time and the recent work', () => {
    expect(getWorkingTime(user, RANGE)).toBe(60 * 60 * 1000)
    expect(getSmoothWorkingShare(user, RANGE)).toBe('100.00')
    expect(getTaskWithMostDuration(user, RANGE)?.name).toBe('Build')
    expect(getRecentTasksInfoText(user, RANGE)).toBe('You worked on 1 task between January 5 and January 5.')
  })

  it('limits the tasks per project', () => {
    expect(getTaskAmountChartData(user, RANGE)[0]).toMatchObject({ label: 'Alpha', value: 1 })
    expect(getTaskAmountChartData(user, undefined)[0]).toMatchObject({ label: 'Alpha', value: 2 })
  })
})
