import type { ExportReminder, Flow, Priority, ProjectStatus, TaskStatus } from '~/utils/models'
import type {
  AutomationKey,
  CollectionName,
  PreferencesValue,
  ProjectValue,
  RecordValues,
  SessionValue,
  TaskValue,
} from '~/utils/records'
import { AUTOMATION_KEYS } from '~/utils/records'

export function createStoreValues(): StoreValues {
  return { preferences: {}, project: {}, session: {}, task: {}, visit: {} }
}

export function buildUser(values: StoreValues, fallbackName: string): User {
  const preferences: Partial<PreferencesValue> = values.preferences.self ?? {}
  const sessionsByTask = Map.groupBy(Object.entries(values.session), ([, session]) => session.task)
  const tasksByProject = Map.groupBy(sortByOrder(values.task), ([, task]) => task.project)

  return {
    profilePicture: preferences.picture ?? null,
    projects: sortByOrder(values.project).map(([id, project]) => ({
      ...toProject(id, project),
      tasks: (tasksByProject.get(id) ?? []).map(([taskId, task]) => ({
        ...toTask(taskId, task),
        sessions: (sessionsByTask.get(taskId) ?? [])
          .map(([sessionId, session]) => toSession(sessionId, session))
          .sort((a, b) => a.start.getTime() - b.start.getTime()),
      })),
    })),
    settings: {
      automation: Object.fromEntries(AUTOMATION_KEYS.map((key) => [key, preferences[key] ?? true])) as Record<
        AutomationKey,
        boolean
      >,
      exportReminder: preferences.exportReminder ?? 'weekly',
      lastExported: preferences.lastExportedAt ? new Date(preferences.lastExportedAt) : null,
      recordVisits: preferences.recordVisits ?? true,
    },
    username: preferences.username ?? fallbackName,
    visits: Object.entries(values.visit).map(([id, { time }]) => ({ id, time: new Date(time) })),
  }
}

function sortByOrder<T extends { createdAt: string; order?: number }>(values: Record<string, T>): [string, T][] {
  return Object.entries(values).sort(
    ([aId, a], [bId, b]) =>
      (a.order ?? 0) - (b.order ?? 0) || a.createdAt.localeCompare(b.createdAt) || aId.localeCompare(bId),
  )
}

function toProject(id: string, value: ProjectValue): Omit<Project, 'tasks'> {
  return {
    archivedAt: value.archivedAt ? new Date(value.archivedAt) : null,
    createdAt: new Date(value.createdAt),
    description: value.description,
    id,
    lastUpdatedAt: new Date(value.updatedAt ?? value.createdAt),
    name: value.name,
    priority: value.priority,
    status: value.status,
  }
}

function toTask(id: string, value: TaskValue): Omit<Task, 'sessions'> {
  return {
    description: value.description,
    id,
    name: value.name,
    priority: value.priority,
    status: value.status,
  }
}

function toSession(id: string, value: SessionValue): Session {
  return {
    description: value.description,
    end: value.end ? new Date(value.end) : null,
    flow: value.flow,
    id,
    start: new Date(value.start),
  }
}

export type StoreValues = { [C in CollectionName]: Record<string, RecordValues[C]> }

export interface Visit {
  id: string
  time: Date
}

export interface Session {
  description?: string
  end: Date | null
  flow: Flow
  id: string
  start: Date
}

export interface Task {
  description?: string
  id: string
  name: string
  priority: Priority
  sessions: Session[]
  status: TaskStatus
}

export interface Project {
  archivedAt: Date | null
  createdAt: Date
  description?: string
  id: string
  lastUpdatedAt: Date
  name: string
  priority: Priority
  status: ProjectStatus
  tasks: Task[]
}

export interface Settings {
  automation: Record<AutomationKey, boolean>
  exportReminder: ExportReminder
  lastExported: Date | null
  recordVisits: boolean
}

export interface User {
  profilePicture: string | null
  projects: Project[]
  settings: Settings
  username: string
  visits: Visit[]
}
