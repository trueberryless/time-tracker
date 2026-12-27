import type { AutomationKey } from '~/utils/records'
import type { Project, Session, Task } from '~/utils/user'
import { EXPORT_REMINDERS, FLOWS, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES } from '~~/shared/atproto/lexicons'

export const STATUS_ICONS: Record<ProjectStatus | TaskStatus, string> = {
  backlog: 'i-lucide-inbox',
  canceled: 'i-lucide-circle-x',
  completed: 'i-lucide-circle-check',
  done: 'i-lucide-circle-check',
  'in progress': 'i-lucide-circle-play',
  'in review': 'i-lucide-circle-dot-dashed',
  'on hold': 'i-lucide-circle-pause',
  planned: 'i-lucide-circle',
  todo: 'i-lucide-circle',
}

export const PRIORITY_ICONS: Record<Priority, string> = {
  high: 'i-lucide-arrow-up',
  low: 'i-lucide-arrow-down',
  medium: 'i-lucide-arrow-right',
}

export const FLOW_ICONS: Record<Flow, string> = {
  disrupted: 'i-lucide-snail',
  good: 'i-lucide-paw-print',
  neutral: 'i-lucide-fish',
  smooth: 'i-lucide-rabbit',
}

export const AUTOMATIONS: AutomationKey[] = [
  'projectStatusKickoff',
  'taskStatusKickoff',
  'archiveStopSessions',
  'archiveProjectStatusRetirement',
  'archiveTaskStatusRetirement',
  'projectStatusRetirement',
  'taskStatusRetirement',
]

export { EXPORT_REMINDERS, FLOWS, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES }

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]
export type TaskStatus = (typeof TASK_STATUSES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type Flow = (typeof FLOWS)[number]
export type ExportReminder = (typeof EXPORT_REMINDERS)[number]

export interface Message {
  count?: number
  key: string
  params?: Record<string, number | string>
}

export interface ExtendedProject extends Project {
  duration: number
  isArchived: boolean
  isRunning: boolean
}

export interface ExtendedTask extends Task {
  duration: number
  isArchived: boolean
  isRunning: boolean
  projectId: string
  projectName: string
}

export interface ExtendedSession extends Session {
  isArchived: boolean
  projectName: string
  taskName: string
}
