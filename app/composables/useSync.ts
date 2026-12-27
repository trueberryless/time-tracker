import { ScopeError, SpacesUnsupportedError } from 'airspace'

import type { OutboxOp } from '~/utils/db'
import type { SyncPlan, SyncPush } from '~/utils/merge'

const LOCK_NAME = 'time-tracker-sync'
const MAX_RETRY_MS = 5 * 60 * 1000
const MIN_RETRY_MS = 5 * 1000
const PUBLIC_OPT_IN_PREFIX = 'time-tracker-public:'
const PUSH_BATCH_SIZE = 100
const PUSH_DELAY_MS = 300

let inflight: Promise<void> | null = null
let needsRerun = false
let pushTimer: ReturnType<typeof setTimeout> | undefined
let retryDelay = MIN_RETRY_MS
let retryTimer: ReturnType<typeof setTimeout> | undefined

export function _resetSyncState(): void {
  clearTimeout(pushTimer)
  clearTimeout(retryTimer)
  inflight = null
  needsRerun = false
  retryDelay = MIN_RETRY_MS
}

export function useSync() {
  const online = useOnline()
  const isLoggedIn = useIsLoggedIn()
  const connected = useConnected()
  const access = useVaultAccess()
  const { supported } = useSpacesSupport()
  const isPublic = usePublicStorage()
  const failed = useState('time-tracker-sync-failed', () => false)
  const syncing = useState('time-tracker-syncing', () => false)
  const hasSynced = useState('time-tracker-synced', () => false)

  const target = computed<SyncTarget>(() => {
    if (!isLoggedIn.value) return 'none'
    if (supported.value && access.value !== 'missing') return 'vault'
    return isPublic.value ? 'public' : 'device'
  })
  const status = computed<SyncStatus>(() => {
    if (!isLoggedIn.value) return 'guest'
    if (!online.value) return 'offline'
    if (failed.value) return 'failed'
    if (!connected.value || supported.value === null) return 'syncing'
    if (target.value === 'device') return 'device'
    return syncing.value || !hasSynced.value ? 'syncing' : 'saved'
  })

  return { failed, hasSynced, isPublic, online, status, syncing, target }
}

export function usePublicStorage() {
  return useState('time-tracker-public', () => false)
}

export function readPublicOptIn(did: string): boolean {
  try {
    return localStorage.getItem(`${PUBLIC_OPT_IN_PREFIX}${did}`) === '1'
  } catch {
    return false
  }
}

export function requestSync(delay = PUSH_DELAY_MS): void {
  clearTimeout(pushTimer)
  if (!useConnected().value) return
  pushTimer = setTimeout(() => void syncNow(), delay)
}

export function syncNow(): Promise<void> {
  if (inflight) {
    needsRerun = true
    return inflight
  }
  const run = runUntilSettled().finally(() => {
    inflight = null
  })
  inflight = run
  return run
}

export async function enablePublicStorage(): Promise<void> {
  const did = useAuthUser().value?.did
  if (!did) return
  try {
    localStorage.setItem(`${PUBLIC_OPT_IN_PREFIX}${did}`, '1')
  } catch {}
  usePublicStorage().value = true
  await syncNow()
}

export async function disablePublicStorage(): Promise<void> {
  const did = useAuthUser().value?.did
  if (!did) return
  await inflight
  await deleteRemoteRecords('public')
  forgetPublicOptIn(did)
}

export async function deleteRemoteRecords(target: RemoteTarget): Promise<void> {
  const remote = await fetchRemote(target)
  const pushes = COLLECTIONS.toReversed().flatMap((collection) =>
    [...remote[collection].keys()].map((rkey): SyncPush => ({ collection, op: 'delete', rkey })),
  )
  for (const batch of chunks(pushes, PUSH_BATCH_SIZE)) await sendPushes(target, batch)
}

async function runUntilSettled() {
  const { failed, syncing } = useSync()
  clearTimeout(retryTimer)
  try {
    do {
      needsRerun = false
      syncing.value = true
      await withLock(syncOnce)
    } while (needsRerun)
    failed.value = false
    retryDelay = MIN_RETRY_MS
  } catch (error) {
    if (error instanceof ScopeError) useVaultAccess().value = 'missing'
    if (error instanceof SpacesUnsupportedError) useSpacesSupport().supported.value = false
    console.error('[time-tracker] Failed to sync with your account.', error)
    failed.value = true
    retryTimer = setTimeout(() => void syncNow(), retryDelay)
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS)
  } finally {
    syncing.value = false
  }
}

async function syncOnce() {
  const { hasSynced, online, target } = useSync()
  const profile = useProfile().value
  const did = useAuthUser().value?.did
  if (!online.value || !did || profile !== did || !useConnected().value) return
  await useSpacesSupport().ensure()
  if (target.value !== 'vault' && target.value !== 'public') return

  const remoteTarget = target.value
  const db = getDb()
  if (remoteTarget === 'vault') await requireAirspace().vault.manage.ensure()
  const remote = await fetchRemote(remoteTarget)
  const { plan, queuedAt } = await applyRemote(db, remote)
  if (useProfile().value === profile) await reloadStore()
  announceChange()
  if (plan.stopped.length > 0) useStoppedTimers().value = plan.stopped

  for (const batch of chunks(plan.pushes, PUSH_BATCH_SIZE)) {
    await sendPushes(remoteTarget, batch)
    await confirmPushes(db, batch, queuedAt)
  }
  hasSynced.value = true

  if (remoteTarget === 'vault' && usePublicStorage().value) {
    await deleteRemoteRecords('public')
    forgetPublicOptIn(did)
  }
}

export function useStoppedTimers() {
  return useState<string[]>('time-tracker-stopped-timers', () => [])
}

async function applyRemote(db: TrackerDB, remote: RemoteMaps): Promise<AppliedPlan> {
  return db.transaction('rw', db.tables, async () => {
    const local = createRowMaps()
    for (const collection of COLLECTIONS) {
      for (const row of await tableFor(db, collection).toArray()) local[collection].set(row.rkey, row)
    }
    const queued = new Map((await db.outbox.toArray()).map((op) => [op.key, op]))
    const now = stamp()
    const plan = planSync({ local, newStorageId: nextTid(), now, queued, remote })

    for (const collection of COLLECTIONS) {
      const table = tableFor(db, collection)
      const next = plan.rows[collection]
      const removed = [...local[collection].keys()].filter((rkey) => !next.has(rkey))
      const changed = [...next.values()].filter((row) => !isSameRow(row, local[collection].get(row.rkey)))
      await table.bulkDelete(removed)
      await table.bulkPut(changed.map((row) => toPlain(row)))
    }

    const pending = new Map(plan.pushes.map((push) => [outboxKey(push.collection, push.rkey), push]))
    await db.outbox.bulkDelete([...queued.keys()].filter((key) => !pending.has(key)))
    const ops = [...pending].map(([key, { collection, op, rkey }]): OutboxOp => ({
      collection,
      key,
      op: op === 'delete' ? 'delete' : 'put',
      queuedAt: queued.get(key)?.queuedAt ?? now,
      rkey,
    }))
    await db.outbox.bulkPut(ops)
    return { plan, queuedAt: new Map(ops.map((op) => [op.key, op.queuedAt])) }
  })
}

async function confirmPushes(db: TrackerDB, pushes: SyncPush[], queuedAt: Map<string, string>) {
  await db.transaction('rw', db.tables, async () => {
    for (const { collection, rkey, value } of pushes) {
      const key = outboxKey(collection, rkey)
      const op = await db.outbox.get(key)
      if (op?.queuedAt === queuedAt.get(key)) await db.outbox.delete(key)
      if (value) await tableFor(db, collection).update(rkey, { base: toPlain(value) })
    }
  })
}

async function fetchRemote(target: RemoteTarget): Promise<RemoteMaps> {
  const airspace = requireAirspace()
  const source = target === 'vault' ? airspace.vault : airspace
  const [project, task, session, visit, preferences] = await Promise.all([
    source.project.list(),
    source.task.list(),
    source.session.list(),
    source.visit.list(),
    source.preferences.get(),
  ])
  return {
    preferences: toRemoteMap('preferences', preferences ? [{ rkey: PREFERENCES_RKEY, value: preferences.value }] : []),
    project: toRemoteMap('project', project),
    session: toRemoteMap('session', session),
    task: toRemoteMap('task', task),
    visit: toRemoteMap('visit', visit),
  }
}

function toRemoteMap(collection: CollectionName, records: { rkey: string; value: unknown }[]) {
  const map = new Map<string, RecordValue>()
  for (const { rkey, value } of records) {
    const normalized = NORMALIZERS[collection](value)
    if (normalized) map.set(rkey, normalized)
  }
  return map
}

async function sendPushes(target: RemoteTarget, pushes: SyncPush[]) {
  const airspace = requireAirspace()
  const source = target === 'vault' ? airspace.vault : airspace
  const preferences = pushes.find((push) => push.collection === 'preferences' && push.op !== 'delete')
  if (preferences) await retryOnRateLimit(() => source.preferences.put(preferences.value as never))

  const batched = pushes.filter((push) => push !== preferences)
  if (batched.length === 0) return
  await retryOnRateLimit(() =>
    source.batch(((builder: Record<CollectionName, BatchCollection>) => {
      for (const { collection, op, rkey, value } of batched) {
        if (collection === 'preferences') builder.preferences.delete()
        else if (op === 'delete') builder[collection].delete(rkey)
        else if (op === 'put') builder[collection].put(rkey, value)
        else builder[collection].create(value, { rkey })
      }
    }) as never),
  )
}

async function withLock(run: () => Promise<void>): Promise<void> {
  if (!navigator.locks) return run()
  await navigator.locks.request(LOCK_NAME, run)
}

function forgetPublicOptIn(did: string) {
  try {
    localStorage.removeItem(`${PUBLIC_OPT_IN_PREFIX}${did}`)
  } catch {}
  usePublicStorage().value = false
}

function isSameRow(a: Row<RecordValue>, b: Row<RecordValue> | undefined) {
  return (
    Boolean(b) &&
    serializeValue(a.value) === serializeValue(b!.value) &&
    serializeValue(a.base) === serializeValue(b!.base)
  )
}

export type SyncStatus = 'device' | 'failed' | 'guest' | 'offline' | 'saved' | 'syncing'
export type SyncTarget = 'device' | 'none' | 'public' | 'vault'
type RemoteTarget = 'public' | 'vault'

interface AppliedPlan {
  plan: SyncPlan
  /** When each pushed change was queued, to notice edits made while it was sent. */
  queuedAt: Map<string, string>
}

interface BatchCollection {
  create: (value: unknown, options: { rkey: string }) => void
  delete: (rkey?: string) => void
  put: (rkey: string, value: unknown) => void
}
