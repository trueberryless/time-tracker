import Dexie, { type Table } from 'dexie'

import type { CollectionName, RecordValue } from '~/utils/records'

export const GUEST_PROFILE = 'guest'
export const TEST_PROFILE = 'test'

const DB_PREFIX = 'time-tracker:'

let _db: TrackerDB | null = null

export function openDb(profile: string): TrackerDB {
  const name = `${DB_PREFIX}${profile}`
  if (_db?.name === name) return _db
  _db?.close()
  _db = new TrackerDB(name)
  return _db
}

export function getDb(): TrackerDB {
  return _db ?? openDb(GUEST_PROFILE)
}

export async function deleteDb(profile: string): Promise<void> {
  const name = `${DB_PREFIX}${profile}`
  if (_db?.name === name) {
    _db.close()
    _db = null
  }
  await Dexie.delete(name)
}

export async function withDb<T>(profile: string, read: (db: TrackerDB) => Promise<T>): Promise<T> {
  if (_db?.name === `${DB_PREFIX}${profile}`) return read(_db)
  const db = new TrackerDB(`${DB_PREFIX}${profile}`)
  try {
    return await read(db)
  } finally {
    db.close()
  }
}

export function tableFor(db: TrackerDB, collection: CollectionName): Table<Row<RecordValue>, string> {
  return db.table(collection)
}

export function outboxKey(collection: CollectionName, rkey: string): string {
  return `${collection}:${rkey}`
}

export function toPlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export class TrackerDB extends Dexie {
  outbox!: Table<OutboxOp, string>
  meta!: Table<MetaEntry, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      meta: 'key',
      outbox: 'key',
      preferences: 'rkey',
      project: 'rkey',
      session: 'rkey',
      task: 'rkey',
      visit: 'rkey',
    })
  }
}

export interface Row<T> {
  /** The value both this device and the account had after the last sync. */
  base?: T
  rkey: string
  value: T
}

export interface OutboxOp {
  collection: CollectionName
  key: string
  op: 'delete' | 'put'
  queuedAt: string
  rkey: string
}

interface MetaEntry {
  key: string
  value: unknown
}
