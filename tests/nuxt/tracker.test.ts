import { beforeEach, describe, expect, it } from 'vitest'
import '../support/reset'

import { createTestStore } from '../support/user'

function getUser() {
  return useTrackerUser().value
}

function getTask(id: string) {
  return findTaskContext(getUser(), id)!.task
}

beforeEach(async () => {
  await commitChanges(toChanges(createTestStore()))
})

describe('timers', () => {
  it('stops the running session of a task', async () => {
    await toggleTaskSession('task-a')

    expect(isTaskRunning(getTask('task-a'))).toBe(false)
    expect(getTask('task-a').sessions).toHaveLength(2)
  })

  it('switches from the running task to another one', async () => {
    await startTask('task-b')

    expect(isTaskRunning(getTask('task-a'))).toBe(false)
    expect(findRunningSession(getUser())?.task.id).toBe('task-b')
  })

  it('moves the task and project to in progress with the first session', async () => {
    await updateProject({ ...getUser().projects[0]!, status: 'planned' })
    await startTask('task-b')

    expect(getTask('task-b').status).toBe('in progress')
    expect(getUser().projects[0]!.status).toBe('in progress')
  })

  it('leaves the status alone when the automation is off', async () => {
    await usePreferences().save({ taskStatusKickoff: false })
    await startTask('task-b')

    expect(getTask('task-b').status).toBe('backlog')
  })

  it('keeps running after the app is opened again', async () => {
    await startTask('task-b')
    await reloadStore()

    expect(findRunningSession(getUser())?.task.id).toBe('task-b')
  })
})

describe('archiveProject', () => {
  it('stops sessions and completes the project and its tasks', async () => {
    await archiveProject('project-a')
    const [project] = getUser().projects

    expect(project!.archivedAt).toBeInstanceOf(Date)
    expect(project!.status).toBe('completed')
    expect(project!.tasks.every((task) => task.status === 'done')).toBe(true)
    expect(findRunningSession(getUser())).toBeUndefined()
  })

  it('can be undone', async () => {
    await archiveProject('project-a')
    await unarchiveProject('project-a')

    expect(getUser().projects[0]!.archivedAt).toBeNull()
  })
})

describe('editing', () => {
  it('moves a session to another task', async () => {
    await saveSession({ ...getTask('task-a').sessions[0]!, description: 'Moved' }, 'task-b')

    expect(getTask('task-a').sessions.map((session) => session.id)).toEqual(['session-b'])
    expect(getTask('task-b').sessions).toMatchObject([{ description: 'Moved', id: 'session-a' }])
  })

  it('changes the order of projects and tasks', async () => {
    await addProject({ ...createProject(), id: 'project-b', name: 'Beta' })
    await reorderProject('project-b', 0)
    await reorderTask('task-b', 0)

    expect(getUser().projects.map((project) => project.name)).toEqual(['Beta', 'Alpha'])
    expect(getUser().projects[1]!.tasks.map((task) => task.name)).toEqual(['Plan', 'Build'])
  })

  it('always gives an edit a later timestamp', () => {
    const future = '2999-01-01T00:00:00.000Z'

    expect(touch({ updatedAt: future }).updatedAt > future).toBe(true)
  })
})

describe('deleting', () => {
  it('removes sessions, tasks and projects with their children', async () => {
    await deleteSession('session-a')
    expect(getAllSessions(getUser()).map((session) => session.id)).toEqual(['session-b'])
    await deleteTask('task-a')
    expect(getAllSessions(getUser())).toEqual([])
    await deleteProject('project-a')
    await reloadStore()
    expect(getUser().projects).toEqual([])
  })

  it('removes every project at once', async () => {
    await deleteAllProjects()

    expect(getUser().projects).toEqual([])
    expect(getUser().visits).toHaveLength(1)
  })
})

describe('recordVisit', () => {
  it('counts one visit per half hour without activity', async () => {
    const start = new Date('2026-03-01T10:00:00Z')
    await recordVisit(start)
    await recordVisit(new Date(start.getTime() + 20 * 60 * 1000))
    await recordVisit(new Date(start.getTime() + 40 * 60 * 1000))
    expect(getUser().visits).toHaveLength(2)

    await recordVisit(new Date(start.getTime() + 80 * 60 * 1000))
    expect(getUser().visits).toHaveLength(3)
  })

  it('stops when visits are turned off', async () => {
    await usePreferences().save({ recordVisits: false })
    await recordVisit()

    expect(getUser().visits).toHaveLength(1)
  })
})

describe('the test mode', () => {
  it('keeps the own data apart', async () => {
    await startTestMode()
    expect(getUser().username).toBe('Robin')
    expect(useTracker().isTestMode.value).toBe(true)

    await exitTestMode()
    expect(getUser().projects.map((project) => project.name)).toEqual(['Alpha'])
  })
})
