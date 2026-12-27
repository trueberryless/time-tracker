import { describe, expect, it } from 'vitest'

import { calendarDateToDate, dateToCalendarDate } from '~/utils/calendar'
import { getEventsOnDay } from '~/utils/calendar-view'
import { getCalendarEvents } from '~/utils/calendar-events'
import { getDonutSectorPath, getRadarPoints, getRoundedTopBarPath } from '~/utils/chart'
import { isNavActive } from '~/utils/nav'
import { createProject, findProject } from '~/utils/project'
import { createTask, getTrackableTasks } from '~/utils/task'
import {
  getExtendedProjects,
  getExtendedSessions,
  getExtendedTasks,
  getUniqueNames,
  PROJECT_COLUMNS,
  SESSION_COLUMNS,
  TASK_COLUMNS,
} from '~/utils/tables'
import { createTestValues } from '~/utils/test-data'
import { buildUser } from '~/utils/user'

import { createTestUser } from '../support/user'

describe('the table rows', () => {
  it('add what the tables show', () => {
    const user = createTestUser()
    const [project] = getExtendedProjects(user)
    const [task] = getExtendedTasks(user)
    const sessions = getExtendedSessions(user)

    expect(project).toMatchObject({ isArchived: false, isRunning: true })
    expect(task).toMatchObject({ isRunning: true, projectId: 'project-a', projectName: 'Alpha' })
    expect(sessions.map(({ id }) => id)).toEqual(['session-b', 'session-a'])
    expect(PROJECT_COLUMNS.map((column) => column.accessor!(project!))).toHaveLength(6)
    expect(TASK_COLUMNS.map((column) => column.accessor!(task!)).slice(0, 2)).toEqual(['Build', 'Alpha'])
    expect(SESSION_COLUMNS.map((column) => column.accessor!(sessions[1]!)).at(-1)).toBe(3_600_000)
  })

  it('list every name once', () => {
    expect(getUniqueNames(['a', 'b', 'a'])).toEqual([
      { label: 'a', value: 'a' },
      { label: 'b', value: 'b' },
    ])
  })
})

describe('the calendar', () => {
  it('shows sessions of one task and marks archived projects', () => {
    const user = createTestUser()
    user.projects[0]!.archivedAt = new Date()
    const events = getCalendarEvents(user, { taskId: 'task-a' })

    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({ isReadOnly: true, taskName: 'Build' })
    expect(getEventsOnDay(events, new Date('2026-01-05T00:00:00Z'), new Date('2026-01-05T23:00:00Z'))).toHaveLength(1)
    expect(getCalendarEvents(user, { taskId: 'task-b' })).toEqual([])
  })

  it('converts dates of the range picker', () => {
    const date = new Date(2026, 0, 5)

    expect(calendarDateToDate(dateToCalendarDate(date))).toEqual(date)
  })
})

describe('chart shapes', () => {
  it('draw bars, full rings and radar points', () => {
    expect(getRoundedTopBarPath(0, 0, 10, 0, 4)).toBe('')
    expect(getRoundedTopBarPath(0, 0, 10, 20, 4)).toMatch(/^M 0,4 .*Z$/)
    const ring = { cx: 0, cy: 0, endAngle: -270, innerRadius: 1, outerRadius: 2, startAngle: 90 }
    expect(getDonutSectorPath(ring).match(/Z/g)).toHaveLength(2)
    expect(getRadarPoints([1, 0], 1, 0, 0, 10)[1]).toEqual({ x: 0, y: 0 })
    expect(getRadarPoints([1], 0, 5, 5, 10)[0]).toEqual({ x: 5, y: 5 })
  })
})

describe('tasks and projects', () => {
  it('start empty with their own identifier', () => {
    expect(createProject()).toMatchObject({ name: '', status: 'planned', tasks: [] })
    expect(createTask().id).not.toBe(createTask().id)
  })

  it('can be tracked unless archived, the latest first', () => {
    const user = createTestUser()
    expect(getTrackableTasks(user).map(({ task }) => task.id)).toEqual(['task-a', 'task-b'])
    expect(findProject(user, 'project-a')?.name).toBe('Alpha')
    user.projects[0]!.archivedAt = new Date()
    expect(getTrackableTasks(user)).toEqual([])
  })
})

describe('the example data', () => {
  it('has finished sessions in every tracked task', () => {
    const user = buildUser(
      createTestValues(Date.parse('2026-06-01T12:00:00Z'), () => 0.5),
      '',
    )

    expect(user.projects).toHaveLength(3)
    expect(getExtendedSessions(user).every(({ end, start }) => end && end > start)).toBe(true)
  })
})

describe('isNavActive', () => {
  it('matches the page and everything below it', () => {
    expect(isNavActive('/', '/')).toBe(true)
    expect(isNavActive('/', '/tasks')).toBe(false)
    expect(isNavActive('/tasks', '/tasks/1')).toBe(true)
    expect(isNavActive('/tasks', '/tasksets')).toBe(false)
  })
})
