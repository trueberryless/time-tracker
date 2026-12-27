import { beforeEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'

import { createTestUser } from '../support/user'

function getUser() {
  return useTrackerUser().value!
}

function getTask(id: string) {
  return findTaskContext(getUser(), id)!.task
}

beforeEach(() => {
  localStorage.clear()
  useAuthUser().value = null
  saveUser(createTestUser())
})

describe('toggleTaskSession', () => {
  it('stops the running session of a task', () => {
    toggleTaskSession('task-a')

    expect(isTaskRunning(getTask('task-a'))).toBe(false)
    expect(getTask('task-a').sessions).toHaveLength(2)
  })

  it('starts the first session and moves the task and project to in progress', () => {
    updateUser((draft) => {
      draft.projects[0]!.status = 'planned'
    })
    toggleTaskSession('task-b')

    expect(getTask('task-b')).toMatchObject({ sessions: [{ end: null, flow: 'good' }], status: 'in progress' })
    expect(getUser().projects[0]!.status).toBe('in progress')
  })

  it('leaves the status alone when the automation is off', () => {
    setAutomation('taskStatusKickoff', false)
    toggleTaskSession('task-b')

    expect(getTask('task-b').status).toBe('backlog')
  })
})

describe('archiveProject', () => {
  it('stops sessions and completes the project and its tasks', () => {
    archiveProject('project-a')
    const [project] = getUser().projects

    expect(project!.archivedAt).toBeInstanceOf(Date)
    expect(project!.status).toBe('completed')
    expect(project!.tasks.every((task) => task.status === 'done')).toBe(true)
    expect(isTaskRunning(getTask('task-a'))).toBe(false)
  })

  it('can be undone', () => {
    archiveProject('project-a')
    unarchiveProject('project-a')

    expect(getUser().projects[0]!.archivedAt).toBeNull()
  })
})

describe('adding from a form', () => {
  it('adds a task to a project that was just created', () => {
    const project = ref({ ...createProject(), id: 'project-new' })
    const task = ref({ ...createTask(), id: 'task-new' })
    addProject(project.value)
    addTask('project-new', task.value)
    toggleTaskSession('task-new')

    expect(isTaskRunning(getTask('task-new'))).toBe(true)
  })
})

describe('saveSessionToTask', () => {
  it('moves a session to another task', () => {
    const session = getTask('task-a').sessions[0]!
    saveSessionToTask({ ...session, description: 'Moved' }, 'task-b')

    expect(getTask('task-a').sessions.map((s) => s.id)).toEqual(['session-b'])
    expect(getTask('task-b').sessions).toMatchObject([{ description: 'Moved', id: 'session-a' }])
  })
})

describe('deleting', () => {
  it('removes sessions, tasks and projects with their children', () => {
    deleteSession('session-a')
    expect(getAllSessions(getUser()).map((s) => s.id)).toEqual(['session-b'])
    deleteTask('task-a')
    expect(getAllSessions(getUser())).toEqual([])
    deleteProject('project-a')
    expect(getUser().projects).toEqual([])
  })
})
