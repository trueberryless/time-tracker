import type { DateRange } from '~/utils/date-range'
import { getSessionDuration, isSessionInDateRange } from '~/utils/session'
import { nextTid } from '~/utils/tid'
import type { Project, Task, User } from '~/utils/user'

export function createTask(): Task {
  return { id: nextTid(), name: '', priority: 'medium', sessions: [], status: 'backlog' }
}

export function getAllTasks(user: User): Task[] {
  return user.projects.flatMap((project) => project.tasks)
}

export function findTaskContext(user: User, taskId: string): TaskContext | undefined {
  for (const project of user.projects) {
    const task = project.tasks.find((candidate) => candidate.id === taskId)
    if (task) return { project, task }
  }
  return undefined
}

export function getTaskDuration(task: Task, dateRange?: DateRange, now = Date.now()): number {
  return task.sessions
    .filter((session) => !dateRange || isSessionInDateRange(session, dateRange))
    .reduce((total, session) => total + getSessionDuration(session, now), 0)
}

export function getLastWork(task: Task): number {
  return Math.max(0, ...task.sessions.map((session) => (session.end ?? session.start).getTime()))
}

export function isTaskRunning(task: Task): boolean {
  return task.sessions.some((session) => !session.end)
}

/** Tasks that can be tracked, the most recently worked on first. */
export function getTrackableTasks(user: User): TaskContext[] {
  return user.projects
    .filter((project) => !project.archivedAt)
    .flatMap((project) => project.tasks.map((task) => ({ project, task })))
    .sort((a, b) => getLastWork(b.task) - getLastWork(a.task))
}

export interface TaskContext {
  project: Project
  task: Task
}
