import type { DateRange } from '~/utils/date-range'
import { getTaskDuration } from '~/utils/task'
import { nextTid } from '~/utils/tid'
import type { Project, User } from '~/utils/user'

export function createProject(now = new Date()): Project {
  return {
    archivedAt: null,
    createdAt: now,
    id: nextTid(),
    lastUpdatedAt: now,
    name: '',
    priority: 'medium',
    status: 'planned',
    tasks: [],
  }
}

export function findProject(user: User, projectId: string): Project | undefined {
  return user.projects.find((project) => project.id === projectId)
}

export function getProjectDuration(project: Project, dateRange?: DateRange, now = Date.now()): number {
  return project.tasks.reduce((total, task) => total + getTaskDuration(task, dateRange, now), 0)
}
