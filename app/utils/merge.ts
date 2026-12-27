import type { OutboxOp, Row } from '~/utils/db'
import { outboxKey } from '~/utils/db'
import type { CollectionName, PreferencesValue, RecordValue, SessionValue, TaskValue } from '~/utils/records'
import { changedAt, COLLECTIONS, compact, PREFERENCES_RKEY, serializeValue, stamp } from '~/utils/records'

export function mergeRecord<T extends object>(base: T | undefined, mine: T, theirs: T): T {
  const isMineNewer = changedAt(mine) > changedAt(theirs)
  if (!base) return isMineNewer ? mine : theirs

  const [b, m, t] = [base, mine, theirs] as Record<string, unknown>[]
  const keys = new Set([...Object.keys(m!), ...Object.keys(t!)])
  const merged: Record<string, unknown> = {}
  for (const key of keys) {
    const didMineChange = m![key] !== b![key]
    const didTheirsChange = t![key] !== b![key]
    const takeMine = didMineChange && (!didTheirsChange || isMineNewer)
    merged[key] = takeMine ? m![key] : t![key]
  }
  if ('updatedAt' in mine || 'updatedAt' in theirs) merged.updatedAt = changedAt(isMineNewer ? mine : theirs)

  return compact(merged) as T
}

export function planSync({ local, newStorageId, now, queued, remote }: SyncInput): SyncPlan {
  const rows = createRowMaps()
  const pushes = new Map<string, SyncPush>()
  const dropped = new Map<string, Row<RecordValue>>()
  const revived = new Map<string, RecordValue>()
  const baseStorageId = (local.preferences.get(PREFERENCES_RKEY)?.base as PreferencesValue | undefined)?.storageId
  const remoteStorageId = (remote.preferences.get(PREFERENCES_RKEY) as PreferencesValue | undefined)?.storageId
  const isKnownRemote = Boolean(baseStorageId) && baseStorageId === remoteStorageId
  const added = new Set<string>()

  const push = (op: SyncPush['op'], collection: CollectionName, rkey: string, value?: RecordValue) =>
    pushes.set(outboxKey(collection, rkey), { collection, op, rkey, value })

  for (const collection of COLLECTIONS) {
    for (const row of local[collection].values()) {
      const { rkey, value } = row
      const key = outboxKey(collection, rkey)
      const theirs = remote[collection].get(rkey)
      const base = isKnownRemote ? row.base : undefined
      const isChanged = !base || queued.get(key)?.op === 'put'

      if (!theirs) {
        if (isChanged) {
          rows[collection].set(rkey, { rkey, value })
          push('create', collection, rkey, value)
          added.add(key)
        } else {
          dropped.set(key, row)
        }
        continue
      }

      const merged = isChanged ? mergeRecord(base, value, theirs) : theirs
      rows[collection].set(rkey, { base: theirs, rkey, value: merged })
      if (serializeValue(merged) !== serializeValue(theirs)) push('put', collection, rkey, merged)
    }

    for (const [rkey, theirs] of remote[collection]) {
      const key = outboxKey(collection, rkey)
      if (local[collection].has(rkey)) continue

      const deletion = queued.get(key)
      if (deletion?.op === 'delete' && changedAt(theirs) <= deletion.queuedAt) {
        push('delete', collection, rkey)
        revived.set(key, theirs)
        continue
      }
      rows[collection].set(rkey, { base: theirs, rkey, value: theirs })
      added.add(key)
    }
  }

  function keepParent(collection: 'project' | 'task', rkey: string) {
    if (rows[collection].has(rkey)) return
    const key = outboxKey(collection, rkey)
    const theirs = revived.get(key)
    const mine = dropped.get(key)
    if (theirs) {
      rows[collection].set(rkey, { base: theirs, rkey, value: theirs })
      pushes.delete(key)
    } else if (mine) {
      rows[collection].set(rkey, { rkey, value: mine.value })
      push('create', collection, rkey, mine.value)
    }
    added.add(key)
  }

  for (const { rkey, value } of rows.session.values()) {
    if (added.has(outboxKey('session', rkey))) keepParent('task', (value as SessionValue).task)
  }
  for (const { rkey, value } of rows.task.values()) {
    if (added.has(outboxKey('task', rkey))) keepParent('project', (value as TaskValue).project)
  }

  const preferences = (rows.preferences.get(PREFERENCES_RKEY) as Row<PreferencesValue> | undefined) ?? {
    rkey: PREFERENCES_RKEY,
    value: { updatedAt: stamp(new Date(0)) },
  }
  const storageId = remoteStorageId ?? newStorageId
  if (preferences.value.storageId !== storageId) {
    const value = { ...preferences.value, storageId }
    rows.preferences.set(PREFERENCES_RKEY, { ...preferences, value })
    if (serializeValue(value) === serializeValue(preferences.base)) {
      pushes.delete(outboxKey('preferences', PREFERENCES_RKEY))
    } else push('put', 'preferences', PREFERENCES_RKEY, value)
  }

  const stopped = stopOlderTimers(rows.session, now)
  for (const { base, rkey, value } of stopped) push(base ? 'put' : 'create', 'session', rkey, value)

  return { pushes: [...pushes.values()], rows, stopped: stopped.map((row) => row.rkey) }
}

export function createRowMaps(): RowMaps {
  return { preferences: new Map(), project: new Map(), session: new Map(), task: new Map(), visit: new Map() }
}

function stopOlderTimers(sessions: Map<string, Row<RecordValue>>, now: string): Row<SessionValue>[] {
  const running = ([...sessions.values()] as Row<SessionValue>[])
    .filter((row) => !row.value.end)
    .sort((a, b) => a.value.start.localeCompare(b.value.start) || a.rkey.localeCompare(b.rkey))

  return running.slice(0, -1).map((row, index) => {
    const stopped = { ...row, value: { ...row.value, end: running[index + 1]!.value.start, updatedAt: now } }
    sessions.set(row.rkey, stopped)
    return stopped
  })
}

export type RowMaps = Record<CollectionName, Map<string, Row<RecordValue>>>
export type RemoteMaps = Record<CollectionName, Map<string, RecordValue>>

export interface SyncInput {
  local: RowMaps
  /** Identifies the remote storage when it has no identifier yet. */
  newStorageId: string
  now: string
  queued: Map<string, OutboxOp>
  remote: RemoteMaps
}

export interface SyncPush {
  collection: CollectionName
  op: 'create' | 'delete' | 'put'
  rkey: string
  value?: RecordValue
}

export interface SyncPlan {
  pushes: SyncPush[]
  rows: RowMaps
  stopped: string[]
}
