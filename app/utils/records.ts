import {
  EXPORT_REMINDERS,
  FLOWS,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PICTURE_LENGTH,
  MAX_USERNAME_LENGTH,
  PRIORITIES,
  PROJECT_STATUSES,
  TASK_STATUSES,
} from '~~/shared/atproto/lexicons'

export const COLLECTIONS = ['project', 'task', 'session', 'visit', 'preferences'] as const
export const PREFERENCES_RKEY = 'self'
export const AUTOMATION_KEYS = [
  'archiveStopSessions',
  'archiveProjectStatusRetirement',
  'archiveTaskStatusRetirement',
  'projectStatusKickoff',
  'projectStatusRetirement',
  'taskStatusKickoff',
  'taskStatusRetirement',
] as const

const ACCENT_RE = /^#[0-9a-f]{6}$/i
const LOCALE_RE = /^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/
const PICTURE_RE = /^data:image\/(?:gif|jpeg|png|webp);base64,/

export const NORMALIZERS: { [C in CollectionName]: (raw: unknown) => RecordValues[C] | null } = {
  preferences: normalizePreferences,
  project: normalizeProject,
  session: normalizeSession,
  task: normalizeTask,
  visit: normalizeVisit,
}

export function stamp(date = new Date()): string {
  return date.toISOString()
}

export function changedAt(value: object): string {
  const { createdAt, updatedAt } = value as { createdAt?: string; updatedAt?: string }
  return updatedAt ?? createdAt ?? ''
}

export function serializeValue(value: object | undefined): string {
  if (!value) return ''
  const entries = Object.entries(value).filter(([key, v]) => v !== undefined && key !== '$type')
  return JSON.stringify(entries.sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function compact<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T
}

function normalizeProject(raw: unknown): ProjectValue | null {
  const r = toRaw(raw)
  const name = toText(r.name, MAX_NAME_LENGTH)
  if (name === undefined) return null
  return compact({
    archivedAt: toDatetime(r.archivedAt),
    createdAt: toDatetime(r.createdAt) ?? stamp(new Date(0)),
    description: toText(r.description, MAX_DESCRIPTION_LENGTH) || undefined,
    name,
    order: toInteger(r.order),
    priority: toOption(PRIORITIES, r.priority) ?? 'medium',
    status: toOption(PROJECT_STATUSES, r.status) ?? 'planned',
    updatedAt: toDatetime(r.updatedAt),
  })
}

function normalizeTask(raw: unknown): TaskValue | null {
  const r = toRaw(raw)
  const name = toText(r.name, MAX_NAME_LENGTH)
  if (name === undefined || typeof r.project !== 'string') return null
  return compact({
    createdAt: toDatetime(r.createdAt) ?? stamp(new Date(0)),
    description: toText(r.description, MAX_DESCRIPTION_LENGTH) || undefined,
    name,
    order: toInteger(r.order),
    priority: toOption(PRIORITIES, r.priority) ?? 'medium',
    project: r.project,
    status: toOption(TASK_STATUSES, r.status) ?? 'backlog',
    updatedAt: toDatetime(r.updatedAt),
  })
}

function normalizeSession(raw: unknown): SessionValue | null {
  const r = toRaw(raw)
  const start = toDatetime(r.start)
  if (!start || typeof r.task !== 'string') return null
  return compact({
    createdAt: toDatetime(r.createdAt) ?? start,
    description: toText(r.description, MAX_DESCRIPTION_LENGTH) || undefined,
    end: toDatetime(r.end),
    flow: toOption(FLOWS, r.flow) ?? 'good',
    start,
    task: r.task,
    updatedAt: toDatetime(r.updatedAt),
  })
}

function normalizeVisit(raw: unknown): VisitValue | null {
  const time = toDatetime(toRaw(raw).time)
  return time ? { time } : null
}

function normalizePreferences(raw: unknown): PreferencesValue | null {
  const r = toRaw(raw)
  const automations = AUTOMATION_KEYS.map((key) => [key, typeof r[key] === 'boolean' ? r[key] : undefined])
  return compact({
    ...(Object.fromEntries(automations) as Partial<Record<AutomationKey, boolean>>),
    accent: matches(ACCENT_RE, r.accent),
    exportReminder: toOption(EXPORT_REMINDERS, r.exportReminder),
    lastExportedAt: toDatetime(r.lastExportedAt),
    locale: matches(LOCALE_RE, r.locale),
    picture: String(r.picture ?? '').length <= MAX_PICTURE_LENGTH ? matches(PICTURE_RE, r.picture) : undefined,
    recordVisits: typeof r.recordVisits === 'boolean' ? r.recordVisits : undefined,
    storageId: toText(r.storageId, 64),
    updatedAt: toDatetime(r.updatedAt) ?? stamp(new Date(0)),
    username: toText(r.username, MAX_USERNAME_LENGTH) || undefined,
  })
}

function toRaw(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function toText(value: unknown, max: number): string | undefined {
  return typeof value === 'string' ? value.slice(0, max) : undefined
}

function toInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : undefined
}

function toDatetime(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function toOption<T extends string>(options: readonly T[], value: unknown): T | undefined {
  return options.find((option) => option === value)
}

function matches(pattern: RegExp, value: unknown): string | undefined {
  return typeof value === 'string' && pattern.test(value) ? value : undefined
}

export type CollectionName = (typeof COLLECTIONS)[number]
export type AutomationKey = (typeof AUTOMATION_KEYS)[number]

export interface ProjectValue {
  archivedAt?: string
  createdAt: string
  description?: string
  name: string
  order?: number
  priority: (typeof PRIORITIES)[number]
  status: (typeof PROJECT_STATUSES)[number]
  updatedAt?: string
}

export interface TaskValue {
  createdAt: string
  description?: string
  name: string
  order?: number
  priority: (typeof PRIORITIES)[number]
  project: string
  status: (typeof TASK_STATUSES)[number]
  updatedAt?: string
}

export interface SessionValue {
  createdAt: string
  description?: string
  end?: string
  flow: (typeof FLOWS)[number]
  start: string
  task: string
  updatedAt?: string
}

export interface VisitValue {
  time: string
}

export interface PreferencesValue extends Partial<Record<AutomationKey, boolean>> {
  accent?: string
  exportReminder?: (typeof EXPORT_REMINDERS)[number]
  lastExportedAt?: string
  locale?: string
  picture?: string
  recordVisits?: boolean
  storageId?: string
  updatedAt: string
  username?: string
}

export interface RecordValues {
  preferences: PreferencesValue
  project: ProjectValue
  session: SessionValue
  task: TaskValue
  visit: VisitValue
}

export type RecordValue = RecordValues[CollectionName]
