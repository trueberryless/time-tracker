import type { TrackerDB } from '~/utils/db'
import type { CollectionName, RecordValue, RecordValues } from '~/utils/records'
import type { StoreValues } from '~/utils/user'

const CHANNEL_NAME = 'time-tracker'

let writes: Promise<void> = Promise.resolve()
let channel: BroadcastChannel | null = null

export function useStoreValues() {
  return useState<StoreValues>('time-tracker-values', () => shallowRef(createStoreValues()))
}

export function useStoreReady() {
  return useState('time-tracker-ready', () => false)
}

export function useProfile() {
  return useState('time-tracker-profile', () => GUEST_PROFILE)
}

export async function openProfile(profile: string): Promise<void> {
  const ready = useStoreReady()
  const current = useProfile()
  if (current.value === profile && ready.value) return

  await writes
  current.value = profile
  openDb(profile)
  await reloadStore()
  ready.value = true
}

export async function reloadStore(): Promise<void> {
  const values = useStoreValues()
  await writes
  try {
    values.value = await readValues(getDb())
  } catch (error) {
    console.error('[time-tracker] Failed to read the data on this device.', error)
  }
}

export async function readValues(db: TrackerDB): Promise<StoreValues> {
  const values = createStoreValues()
  await Promise.all(
    COLLECTIONS.map(async (collection) => {
      const rows = await tableFor(db, collection).toArray()
      Object.assign(values[collection], Object.fromEntries(rows.map(({ rkey, value }) => [rkey, value])))
    }),
  )
  return values
}

export async function commitChanges(changes: Change[]): Promise<void> {
  if (changes.length === 0) return

  const values = useStoreValues()
  const next = { ...values.value }
  for (const collection of new Set(changes.map((change) => change.collection))) {
    next[collection] = { ...next[collection] } as never
  }
  for (const { collection, rkey, value } of changes) {
    if (value) (next[collection] as Record<string, RecordValue>)[rkey] = value
    else delete next[collection][rkey]
  }
  values.value = next

  const db = getDb()
  writes = writes.then(() => writeChanges(db, changes)).catch(reportWriteError)
  await writes
  announceChange()
  requestSync()
}

export function announceChange() {
  getChannel()?.postMessage({ profile: useProfile().value })
}

export function listenForChanges(onChange: () => void) {
  getChannel()?.addEventListener('message', (event: MessageEvent<{ profile: string }>) => {
    if (event.data.profile === useProfile().value) onChange()
  })
}

export function useStoreError() {
  return useState('time-tracker-store-error', () => false)
}

export async function writeChanges(db: TrackerDB, changes: Change[]) {
  const queuedAt = stamp()
  await db.transaction('rw', db.tables, async () => {
    for (const { collection, rkey, value } of changes) {
      const table = tableFor(db, collection)
      if (value) {
        const existing = await table.get(rkey)
        await table.put({ ...existing, rkey, value: toPlain(value) })
      } else {
        await table.delete(rkey)
      }
      const key = outboxKey(collection, rkey)
      await db.outbox.put({ collection, key, op: value ? 'put' : 'delete', queuedAt, rkey })
    }
  })
}

function reportWriteError(error: unknown) {
  console.error('[time-tracker] Failed to save on this device.', error)
  useStoreError().value = true
}

function getChannel(): BroadcastChannel | null {
  if (import.meta.server || typeof BroadcastChannel === 'undefined') return null
  channel ??= new BroadcastChannel(CHANNEL_NAME)
  return channel
}

export type Change = {
  [C in CollectionName]: { collection: C; rkey: string; value: RecordValues[C] | null }
}[CollectionName]
