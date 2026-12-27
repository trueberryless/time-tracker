import type { ExtendedProject, ExtendedSession, ExtendedTask } from '~/utils/models'
import type { FilterOption, TableBreakpoint, TableColumn } from '~/utils/data-table'
import { getProjectDuration } from '~/utils/project'
import { getSessionDuration } from '~/utils/session'
import { getTaskDuration, isTaskRunning } from '~/utils/task'
import type { User } from '~/utils/user'

const ALL: TableBreakpoint[] = ['mobile', 'sm', 'md', 'lg', 'xl']
const SM: TableBreakpoint[] = ['sm', 'md', 'lg', 'xl']
const MD: TableBreakpoint[] = ['md', 'lg', 'xl']
const LG: TableBreakpoint[] = ['lg', 'xl']

export const PROJECT_COLUMNS: TableColumn<ExtendedProject>[] = [
  { accessor: (row) => row.name, breakpoints: ALL, hideable: false, id: 'name', title: 'fields.name' },
  { accessor: (row) => row.status, breakpoints: SM, id: 'status', title: 'fields.status' },
  { accessor: (row) => row.priority, breakpoints: MD, id: 'priority', title: 'fields.priority' },
  { accessor: (row) => row.duration, breakpoints: ALL, id: 'duration', title: 'fields.timeSpent' },
  { accessor: (row) => row.createdAt, breakpoints: LG, id: 'createdAt', title: 'fields.created' },
  { accessor: (row) => row.lastUpdatedAt, breakpoints: ['xl'], id: 'lastUpdatedAt', title: 'fields.updated' },
]

export const TASK_COLUMNS: TableColumn<ExtendedTask>[] = [
  { accessor: (row) => row.name, breakpoints: ALL, hideable: false, id: 'name', title: 'fields.name' },
  { accessor: (row) => row.projectName, breakpoints: MD, id: 'projectName', title: 'fields.project' },
  { accessor: (row) => row.status, breakpoints: SM, id: 'status', title: 'fields.status' },
  { accessor: (row) => row.priority, breakpoints: LG, id: 'priority', title: 'fields.priority' },
  { accessor: (row) => row.duration, breakpoints: SM, id: 'duration', title: 'fields.timeSpent' },
]

export const SESSION_COLUMNS: TableColumn<ExtendedSession>[] = [
  { accessor: (row) => row.start, breakpoints: ALL, hideable: false, id: 'start', title: 'fields.start' },
  { accessor: (row) => row.taskName, breakpoints: ALL, id: 'taskName', title: 'fields.task' },
  { accessor: (row) => row.projectName, breakpoints: MD, id: 'projectName', title: 'fields.project' },
  { accessor: (row) => row.flow, breakpoints: SM, id: 'flow', title: 'fields.flow' },
  { accessor: (row) => row.end, breakpoints: LG, id: 'end', title: 'fields.end' },
  { accessor: (row) => getSessionDuration(row), breakpoints: SM, id: 'duration', title: 'fields.duration' },
]

export function getExtendedProjects(user: User): ExtendedProject[] {
  return user.projects.map((project) => ({
    ...project,
    duration: getProjectDuration(project),
    isArchived: Boolean(project.archivedAt),
    isRunning: project.tasks.some(isTaskRunning),
  }))
}

export function getExtendedTasks(user: User): ExtendedTask[] {
  return user.projects.flatMap((project) =>
    project.tasks.map((task) => ({
      ...task,
      duration: getTaskDuration(task),
      isArchived: Boolean(project.archivedAt),
      isRunning: isTaskRunning(task),
      projectId: project.id,
      projectName: project.name,
    })),
  )
}

export function getExtendedSessions(user: User): ExtendedSession[] {
  return user.projects
    .flatMap((project) =>
      project.tasks.flatMap((task) =>
        task.sessions.map((session) => ({
          ...session,
          isArchived: Boolean(project.archivedAt),
          projectName: project.name,
          taskName: task.name,
        })),
      ),
    )
    .sort((a, b) => b.start.getTime() - a.start.getTime())
}

export function getUniqueNames(names: string[]): FilterOption[] {
  return [...new Set(names)].map((name) => ({ label: name, value: name }))
}
