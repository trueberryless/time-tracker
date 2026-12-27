import type { CollectionName, RecordValue } from '~/utils/records'
import { changedAt, COLLECTIONS, NORMALIZERS, PREFERENCES_RKEY } from '~/utils/records'
import { createStoreValues, type StoreValues } from '~/utils/user'

const APP_NAME = 'time-tracker'
const BACKUP_VERSION = 1

export function createBackup(values: StoreValues, now = new Date()): Backup {
  const { storageId: _storageId, ...preferences } = values.preferences[PREFERENCES_RKEY] ?? {}
  return {
    ...values,
    app: APP_NAME,
    exportedAt: now.toISOString(),
    preferences: Object.keys(preferences).length ? { [PREFERENCES_RKEY]: preferences } : {},
    version: BACKUP_VERSION,
  }
}

export function parseBackup(text: string): StoreValues | null {
  let raw: Partial<Backup> | null
  try {
    raw = JSON.parse(text) as Partial<Backup> | null
  } catch {
    return null
  }
  if (raw?.app !== APP_NAME || (raw.version ?? 0) > BACKUP_VERSION) return null

  const values = createStoreValues()
  for (const collection of COLLECTIONS) {
    for (const [rkey, value] of Object.entries(raw[collection] ?? {})) {
      const normalized = NORMALIZERS[collection](value)
      if (normalized) (values[collection] as Record<string, RecordValue>)[rkey] = normalized
    }
  }
  return dropOrphans(values)
}

export function planImport(current: StoreValues, imported: StoreValues, mode: ImportMode): ImportChange[] {
  const changes: ImportChange[] = []
  for (const collection of COLLECTIONS) {
    const before = current[collection] as Record<string, RecordValue>
    const after = imported[collection] as Record<string, RecordValue>
    for (const [rkey, value] of Object.entries(after)) {
      const existing = before[rkey]
      const isWanted = !existing || mode === 'replace' || changedAt(value) > changedAt(existing)
      if (isWanted && JSON.stringify(existing) !== JSON.stringify(value)) changes.push({ collection, rkey, value })
    }
    if (mode !== 'replace' || collection === 'preferences') continue
    for (const rkey of Object.keys(before)) {
      if (!(rkey in after)) changes.push({ collection, rkey, value: null })
    }
  }
  return changes
}

function dropOrphans(values: StoreValues): StoreValues {
  for (const [rkey, task] of Object.entries(values.task)) if (!values.project[task.project]) delete values.task[rkey]
  for (const [rkey, session] of Object.entries(values.session))
    if (!values.task[session.task]) delete values.session[rkey]
  return values
}

export type ImportMode = 'merge' | 'replace'

interface Backup extends Record<CollectionName, Record<string, unknown>> {
  app: string
  exportedAt: string
  version: number
}

interface ImportChange {
  collection: CollectionName
  rkey: string
  value: RecordValue | null
}
