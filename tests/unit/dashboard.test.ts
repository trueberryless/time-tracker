import { describe, expect, it } from 'vitest'

import {
  getLastWorkDate,
  getRestingProjects,
  getRestingTasks,
  getSmoothShare,
  getTopProject,
  getTopTask,
  getWorkingTime,
  isExportDue,
} from '~/utils/dashboard'
import { getFlowPerPriority, getMainFlow, getTasksPerProject, getVisitsChart } from '~/utils/dashboard-charts'

import { createTestUser } from '../support/user'

const HOUR = 60 * 60 * 1000
const NOW = Date.parse('2026-01-06T12:00:00Z')
const RANGE = { from: new Date('2026-01-05T00:00:00Z'), to: new Date('2026-01-05T00:00:00Z') }

describe('the statistics', () => {
  it('include the running timer', () => {
    const user = createTestUser()

    expect(getWorkingTime(user, undefined, undefined, NOW)).toBe(4 * HOUR)
    expect(getSmoothShare(user, undefined, NOW)).toBe(0.25)
    expect(getTopProject(user, undefined, NOW)).toMatchObject({ duration: 4 * HOUR, lead: null })
    expect(getTopTask(user, undefined, NOW)?.item.name).toBe('Build')
  })

  it('respect the date range', () => {
    const user = createTestUser()

    expect(getWorkingTime(user, RANGE)).toBe(HOUR)
    expect(getSmoothShare(user, RANGE)).toBe(1)
    expect(getLastWorkDate(user, RANGE)).toEqual(new Date('2026-01-05T10:00:00Z'))
    expect(getLastWorkDate(user, { from: new Date('2027-01-01') })).toBeNull()
  })

  it('tell how far the leader is ahead', () => {
    const user = createTestUser()
    const [first] = user.projects
    const [session] = first!.tasks[0]!.sessions
    user.projects.push({ ...first!, id: 'b', name: 'Beta', tasks: [{ ...first!.tasks[1]!, sessions: [session!] }] })

    expect(getTopProject(user, undefined, NOW)).toMatchObject({ item: { name: 'Alpha' }, lead: 3 })
  })
})

describe('isExportDue', () => {
  it('compares the last export with the reminder', () => {
    const user = createTestUser()
    user.settings.exportReminder = 'daily'
    expect(isExportDue(user, new Date('2026-01-09T00:00:00Z'))).toBe(true)
    user.settings.exportReminder = 'monthly'
    expect(isExportDue(user, new Date('2026-01-09T00:00:00Z'))).toBe(false)
  })

  it('waits before the first reminder', () => {
    const user = createTestUser()
    user.settings.lastExported = null

    expect(isExportDue(user, new Date('2026-01-03T00:00:00Z'))).toBe(false)
    expect(isExportDue(user, new Date('2026-01-09T00:00:00Z'))).toBe(true)
    expect(isExportDue({ ...user, projects: [] })).toBe(false)
  })
})

describe('finished work', () => {
  const later = Date.parse('2026-06-01T00:00:00Z')

  it('is suggested after a while without sessions', () => {
    const user = createTestUser()

    expect(getRestingProjects(user, NOW)).toEqual([])
    expect(getRestingProjects(user, later).map(({ name }) => name)).toEqual(['Alpha'])
    expect(getRestingTasks(user, later).map(({ name }) => name)).toEqual(['Build'])
  })

  it('is not suggested when the automation is off', () => {
    const user = createTestUser()
    user.settings.automation.projectStatusRetirement = false
    user.settings.automation.taskStatusRetirement = false

    expect(getRestingProjects(user, later)).toEqual([])
    expect(getRestingTasks(user, later)).toEqual([])
  })
})

describe('the charts', () => {
  it('count the active tasks per project', () => {
    const user = createTestUser()

    expect(getTasksPerProject(user, undefined, 'Other')).toMatchObject([{ label: 'Alpha', value: 2 }])
    expect(getTasksPerProject(user, RANGE, 'Other')).toMatchObject([{ label: 'Alpha', value: 1 }])
  })

  it('group small projects', () => {
    const user = createTestUser()
    const [project] = user.projects
    user.projects = Array.from({ length: 6 }, (_, index) => ({ ...project!, id: String(index), name: `P${index}` }))

    expect(getTasksPerProject(user, undefined, 'Other').at(-1)).toMatchObject({ label: 'Other', value: 4 })
  })

  it('find the most common flow', () => {
    const series = getFlowPerPriority(createTestUser(), undefined, (priority) => priority)

    expect(series[0]).toMatchObject({ key: 'high', values: [1, 1, 0, 0] })
    expect(getMainFlow(series)).toEqual({ flow: 'smooth', share: 0.5 })
    expect(getMainFlow([])).toBeNull()
  })

  it('group visits', () => {
    const user = createTestUser()
    const now = new Date('2026-01-05T18:00:00Z')

    expect(getVisitsChart(user, 'week', 'en', now)).toMatchObject({ average: 1, period: 'Monday', trend: 0 })
    expect(getVisitsChart(user, 'month', 'de', now).data[0]).toMatchObject({ label: 'Januar', value: 1 })
    expect(getVisitsChart(user, 'year', 'en', now).data).toHaveLength(10)
    expect(getVisitsChart({ ...user, visits: [] }, 'year', 'en', now).trend).toBeNull()
  })
})
