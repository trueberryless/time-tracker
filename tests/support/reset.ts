import { afterEach, beforeEach, vi } from 'vitest'

import { _setAirspace } from '~/composables/useAirspace'
import { _resetSyncState } from '~/composables/useSync'
import { deleteDb } from '~/utils/db'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  for (const profile of ['guest', 'test', 'did:plc:me', 'did:plc:other']) await deleteDb(profile)
  clearNuxtState()
  await openProfile('guest')
})

afterEach(() => {
  _setAirspace(null)
  _resetSyncState()
  clearNuxtState()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
