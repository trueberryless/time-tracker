import { vi } from 'vitest'

import type { CollectionName, RecordValue } from '~/utils/records'

const NAMES = ['project', 'task', 'session', 'visit'] as const

export function createFakeStorage(): FakeStorage {
  return { preferences: new Map(), project: new Map(), session: new Map(), task: new Map(), visit: new Map() }
}

export function createFakeAirspace(options: { did?: string; public?: FakeStorage; vault?: FakeStorage } = {}) {
  const { did = 'did:plc:me' } = options
  const publicStorage = options.public ?? createFakeStorage()
  const vaultStorage = options.vault ?? createFakeStorage()
  let exists = NAMES.some((name) => vaultStorage[name].size > 0)

  return {
    ...createSource(publicStorage),
    identity: vi.fn(async () => ({ did, handle: 'me.test', service: 'https://pds.test' })),
    storage: { public: publicStorage, vault: vaultStorage },
    vault: {
      ...createSource(vaultStorage),
      manage: {
        delete: vi.fn(async () => {
          exists = false
          for (const records of Object.values(vaultStorage)) records.clear()
        }),
        ensure: vi.fn(async () => {
          exists = true
        }),
        exists: vi.fn(async () => exists),
      },
      supported: vi.fn(async () => true),
    },
  }
}

function createSource(storage: FakeStorage) {
  return {
    batch: vi.fn(async (build: (builder: unknown) => void) => {
      const writes: (() => void)[] = []
      build(
        new Proxy(
          {},
          {
            get: (_, name: CollectionName) => ({
              create: (value: RecordValue, { rkey }: { rkey: string }) =>
                writes.push(() => {
                  if (storage[name].has(rkey)) throw new Error(`Record already exists: ${name}/${rkey}`)
                  storage[name].set(rkey, structuredClone(value))
                }),
              delete: (rkey = 'self') => writes.push(() => assertExists(storage, name, rkey).delete(rkey)),
              put: (rkey: string, value: RecordValue) =>
                writes.push(() => assertExists(storage, name, rkey).set(rkey, structuredClone(value))),
            }),
          },
        ),
      )
      const before = Object.fromEntries(Object.entries(storage).map(([name, records]) => [name, new Map(records)]))
      try {
        for (const write of writes) write()
      } catch (error) {
        Object.assign(storage, before)
        throw error
      }
    }),
    preferences: {
      get: vi.fn(async () => (storage.preferences.has('self') ? { value: storage.preferences.get('self') } : null)),
      put: vi.fn(async (value: RecordValue) => void storage.preferences.set('self', structuredClone(value))),
    },
    project: createCollection(storage, 'project'),
    session: createCollection(storage, 'session'),
    task: createCollection(storage, 'task'),
    visit: createCollection(storage, 'visit'),
  }
}

function createCollection(storage: FakeStorage, name: CollectionName) {
  return {
    get: vi.fn(async (rkey: string) => {
      const value = storage[name].get(rkey)
      return value ? { rkey, value: structuredClone(value) } : null
    }),
    list: vi.fn(async () => [...storage[name]].map(([rkey, value]) => ({ rkey, value: structuredClone(value) }))),
  }
}

function assertExists(storage: FakeStorage, name: CollectionName, rkey: string) {
  if (!storage[name].has(rkey)) throw new Error(`Could not find a record with key: ${name}/${rkey}`)
  return storage[name]
}

export type FakeStorage = Record<CollectionName, Map<string, RecordValue>>
