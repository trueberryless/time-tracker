import type { Change } from '~/composables/useStore'
import type { RecordValue } from '~/utils/records'
import { createTestValues } from '~/utils/test-data'

const TEST_MODE_KEY = 'time-tracker-test-mode'

export function useGuestData() {
  return useState('time-tracker-guest-projects', () => 0)
}

export function isTestModeStored(): boolean {
  try {
    return localStorage.getItem(TEST_MODE_KEY) === '1'
  } catch {
    return false
  }
}

export async function startTestMode(): Promise<void> {
  await deleteDb(TEST_PROFILE)
  await withDb(TEST_PROFILE, (db) => writeChanges(db, toChanges(createTestValues())))
  try {
    localStorage.setItem(TEST_MODE_KEY, '1')
  } catch {}
  await openProfile(TEST_PROFILE)
}

export async function exitTestMode(): Promise<void> {
  try {
    localStorage.removeItem(TEST_MODE_KEY)
  } catch {}
  await openProfile(GUEST_PROFILE)
  await deleteDb(TEST_PROFILE)
}

export async function offerGuestData(): Promise<void> {
  const guest = await withDb(GUEST_PROFILE, readValues)
  const count = Object.keys(guest.project).length
  if (count === 0) return

  if (Object.keys(useStoreValues().value.project).length === 0) await adoptGuestData()
  else useGuestData().value = count
}

export async function adoptGuestData(): Promise<void> {
  const guest = await withDb(GUEST_PROFILE, readValues)
  const { preferences, session } = useStoreValues().value
  const isRunning = Object.values(session).some((value) => !value.end)
  const changes = toChanges(guest)
    .filter(({ collection }) => collection !== 'preferences' || !preferences[PREFERENCES_RKEY]?.username)
    .map((change) =>
      isRunning && change.collection === 'session' && change.value && !change.value.end
        ? { ...change, value: { ...change.value, end: stamp() } }
        : change,
    )
  await commitChanges(changes)
  await deleteDb(GUEST_PROFILE)
  useGuestData().value = 0
}

export function toChanges(values: StoreValues): Change[] {
  return COLLECTIONS.flatMap((collection) =>
    Object.entries(values[collection] as Record<string, RecordValue>).map(
      ([rkey, value]) => ({ collection, rkey, value }) as Change,
    ),
  )
}
