import type { DateRange } from '~/utils/date-range'
import type { Flow } from '~/utils/models'
import { getProjectDuration } from '~/utils/project'
import { getAllSessions, getSessionDuration, isSessionInDateRange } from '~/utils/session'
import { getAllTasks, getLastWork, getTaskDuration } from '~/utils/task'
import type { Project, Task, User } from '~/utils/user'

const DAY_MS = 24 * 60 * 60 * 1000
const PROJECT_REST_MS = 90 * DAY_MS
const TASK_REST_MS = 30 * DAY_MS
const FINISHED = new Set(['canceled', 'completed', 'done'])

export function getWorkingTime(user: User, dateRange?: DateRange, flow?: Flow, now = Date.now()): number {
  return getAllSessions(user)
    .filter((session) => (!dateRange || isSessionInDateRange(session, dateRange)) && (!flow || session.flow === flow))
    .reduce((total, session) => total + getSessionDuration(session, now), 0)
}

export function getSmoothShare(user: User, dateRange?: DateRange, now = Date.now()): number {
  const total = getWorkingTime(user, dateRange, undefined, now)
  return total > 0 ? getWorkingTime(user, dateRange, 'smooth', now) / total : 0
}

export function getTopProject(user: User, dateRange?: DateRange, now = Date.now()): Leader<Project> | undefined {
  return getLeader(user.projects, (project) => getProjectDuration(project, dateRange, now))
}

export function getTopTask(user: User, dateRange?: DateRange, now = Date.now()): Leader<Task> | undefined {
  return getLeader(getAllTasks(user), (task) => getTaskDuration(task, dateRange, now))
}

export function getLastWorkDate(user: User, dateRange?: DateRange): Date | null {
  const times = getAllSessions(user)
    .filter((session) => !dateRange || isSessionInDateRange(session, dateRange))
    .map((session) => (session.end ?? session.start).getTime())
  return times.length ? new Date(Math.max(...times)) : null
}

export function isExportDue(user: User, now = new Date()): boolean {
  if (user.projects.length === 0) return false

  const oldest = Math.min(...user.projects.map((project) => project.createdAt.getTime()))
  const lastExported = user.settings.lastExported?.getTime() ?? oldest
  const threshold = new Date(now)
  if (user.settings.exportReminder === 'daily') threshold.setDate(threshold.getDate() - 1)
  else if (user.settings.exportReminder === 'weekly') threshold.setDate(threshold.getDate() - 7)
  else threshold.setMonth(threshold.getMonth() - 1)

  return lastExported <= threshold.getTime()
}

export function getRestingProjects(user: User, now = Date.now()): Project[] {
  if (!user.settings.automation.projectStatusRetirement) return []
  return user.projects.filter((project) => {
    const lastWork = Math.max(0, ...project.tasks.map(getLastWork))
    return !project.archivedAt && !FINISHED.has(project.status) && isResting(lastWork, now, PROJECT_REST_MS)
  })
}

export function getRestingTasks(user: User, now = Date.now()): Task[] {
  if (!user.settings.automation.taskStatusRetirement) return []
  return user.projects
    .filter((project) => !project.archivedAt)
    .flatMap((project) => project.tasks)
    .filter((task) => !FINISHED.has(task.status) && isResting(getLastWork(task), now, TASK_REST_MS))
}

function isResting(lastWork: number, now: number, rest: number) {
  return lastWork > 0 && now - lastWork > rest
}

function getLeader<T>(items: T[], getDuration: (item: T) => number): Leader<T> | undefined {
  const [first, second] = items
    .map((item) => ({ duration: getDuration(item), item }))
    .filter(({ duration }) => duration > 0)
    .sort((a, b) => b.duration - a.duration)
  if (!first) return undefined
  return { ...first, lead: second ? first.duration / second.duration - 1 : null }
}

export interface Leader<T> {
  duration: number
  item: T
  /** How much longer than the second one, as a share. */
  lead: number | null
}
