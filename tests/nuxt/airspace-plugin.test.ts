import { afterEach, describe, expect, it, vi } from 'vitest'

import airspacePlugin from '~/plugins/airspace.client'
import { baseScopes, hasVaultScope, scopes } from '~~/shared/atproto/collections'

import { createSession, oauth } from '../support/oauth'

function runPlugin() {
  const nuxtApp = useNuxtApp()
  return nuxtApp.runWithContext(() => (airspacePlugin as unknown as () => void)())
}

afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  _setAirspace(null)
  _setOAuth(null)
  clearNuxtState()
})

describe('the airspace plugin', () => {
  it('loads the guest data without an account', async () => {
    runPlugin()

    await vi.waitFor(() => expect(useTrackerLoaded().value).toBe(true))
    expect(useAuthUser().value).toBeNull()
  })

  it('restores the remembered account and notices missing private storage', async () => {
    rememberIdentity({ did: 'did:plc:me', handle: 'me.test' })
    oauth.client.restore.mockResolvedValueOnce({
      ...createSession(),
      getTokenInfo: vi.fn(async () => ({ scope: baseScopes.join(' ') })),
    })
    runPlugin()

    expect(useAuthUser().value).toEqual({ did: 'did:plc:me', handle: 'me.test' })
    await vi.waitFor(() => expect(useVaultAccess().value).toBe('missing'))
  })

  it('signs in with fewer scopes when the PDS does not know spaces', async () => {
    sessionStorage.setItem(SIGNIN_HANDLE_KEY, 'me.test')
    oauth.client.readCallbackParams.mockReturnValueOnce(new URLSearchParams('error=invalid_scope'))
    oauth.init.mockRejectedValueOnce(new Error('invalid_scope'))
    runPlugin()

    await vi.waitFor(() => expect(oauth.signIn).toHaveBeenCalledWith('me.test', { scopes: baseScopes }))
  })
})

describe('hasVaultScope', () => {
  it('finds the private space in the granted scopes', () => {
    expect(hasVaultScope(scopes.join(' '))).toBe(true)
    expect(hasVaultScope(baseScopes.join(' '))).toBe(false)
    expect(hasVaultScope(undefined)).toBe(false)
  })
})
