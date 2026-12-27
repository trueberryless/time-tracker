import './reset'
import { _setAirspace } from '~/composables/useAirspace'

import { createFakeAirspace, type FakeStorage } from './airspace'

export async function signIn(options: { public?: FakeStorage; supported?: boolean; vault?: FakeStorage } = {}) {
  const did = 'did:plc:me'
  const airspace = createFakeAirspace({ ...options, did })
  airspace.vault.supported.mockResolvedValue(options.supported ?? true)
  _setAirspace(airspace as never)
  useAuthUser().value = { did, handle: 'me.test' }
  useHydrated().value = true
  await openProfile(did)
  useConnected().value = true
  return airspace
}
