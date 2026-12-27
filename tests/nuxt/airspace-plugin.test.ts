import { afterEach, describe, expect, it, vi } from 'vitest'

import airspacePlugin from '~/plugins/airspace.client'
import trackerPlugin from '~/plugins/tracker.client'
import { baseScopes, hasVaultScope, scopes } from '~~/shared/atproto/collections'

import { createSession, oauth } from '../support/oauth'
import '../support/reset'

function runPlugin() {
  const nuxtApp = useNuxtApp()
  return nuxtApp.runWithContext(() => (airspacePlugin as unknown as (app: unknown) => void)(nuxtApp))
}

afterEach(() => {
  vi.restoreAllMocks()
  _setOAuth(null)
})

describe('the airspace plugin', () => {
  it('loads the guest data without an account', async () => {
    runPlugin()

    await vi.waitFor(() => expect(useStoreReady().value).toBe(true))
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

describe('signing in and out', () => {
  it('opens the account after the callback and goes back to the page', async () => {
    sessionStorage.setItem(SIGNIN_REDIRECT_KEY, '/settings')
    const replace = vi.spyOn(useRouter(), 'replace').mockResolvedValue(undefined)
    oauth.client.readCallbackParams.mockReturnValueOnce(new URLSearchParams('code=x'))
    oauth.init.mockResolvedValueOnce({ did: 'did:plc:me', session: createSession(), state: 'x' })
    runPlugin()

    await vi.waitFor(() => expect(useAuthUser().value?.did).toBe('did:plc:me'))
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/settings'))
    await vi.waitFor(() => expect(useProfile().value).toBe('did:plc:me'))
  })

  it('goes back to the guest data when the session is over', async () => {
    const { TokenRevokedError } = await import('@atproto/oauth-client-browser')
    rememberIdentity({ did: 'did:plc:me', handle: 'me.test' })
    oauth.client.restore.mockRejectedValueOnce(new TokenRevokedError('did:plc:me'))
    runPlugin()

    await vi.waitFor(() => expect(useAuthUser().value).toBeNull())
    await vi.waitFor(() => expect(useProfile().value).toBe('guest'))
    expect(rememberedIdentity()).toBeNull()
    expect(useToast().toasts.value.some(({ id }) => id === 'session-expired')).toBe(true)
  })

  it('stays signed in when the PDS is not reachable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    rememberIdentity({ did: 'did:plc:me', handle: 'me.test' })
    oauth.client.restore.mockRejectedValueOnce(new Error('The network is unreachable.'))
    runPlugin()

    await vi.waitFor(() => expect(console.error).toHaveBeenCalled())
    expect(useAuthUser().value?.did).toBe('did:plc:me')
    expect(useProfile().value).toBe('did:plc:me')
  })

  it('tells when the sign-in was cancelled', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    oauth.client.readCallbackParams.mockReturnValueOnce(new URLSearchParams('error=access_denied'))
    oauth.init.mockRejectedValueOnce(new Error('access_denied'))
    runPlugin()

    await vi.waitFor(() => expect(useToast().toasts.value.some(({ id }) => id === 'sign-in-failed')).toBe(true))
  })

  it('starts the sign-in with a handle and asks for private storage later', async () => {
    _setOAuth(oauth as never)
    _markAuthReady()
    await signInWithAtproto('me.test', { redirect: '/tasks' })
    expect(sessionStorage.getItem(SIGNIN_REDIRECT_KEY)).toBe('/tasks')
    expect(oauth.signIn).toHaveBeenCalledWith('me.test')

    useAuthUser().value = { did: 'did:plc:me', handle: 'me.test' }
    await requestVaultAccess()
    expect(oauth.signIn).toHaveBeenCalledWith('me.test', { scopes })
  })

  it('needs the sign-in client', async () => {
    _markAuthReady()

    await expect(signInWithAtproto('me.test')).rejects.toThrow('not available')
    expect(() => requireAirspace()).toThrow('Not signed in')
    expect(isLocalPath('//evil.example')).toBe(false)
  })

  it('forgets the identity on sign out, even when revoking fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    _setOAuth(oauth as never)
    oauth.revoke.mockRejectedValueOnce(new Error('offline'))
    useAuthUser().value = { did: 'did:plc:me', handle: 'me.test' }
    rememberIdentity(useAuthUser().value)
    await signOut({ removeDeviceData: true })

    expect(rememberedIdentity()).toBeNull()
  })
})

describe('the tracker plugin', () => {
  it('opens the guest data and records the visit', async () => {
    useNuxtApp().runWithContext(() => (trackerPlugin as unknown as () => void)())

    await vi.waitFor(() => expect(useStoreReady().value).toBe(true))
    await vi.waitFor(() => expect(useTrackerUser().value.visits).toHaveLength(1))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(useTrackerUser().value.visits).toHaveLength(1)
  })
})

describe('hasVaultScope', () => {
  it('finds the private space in the granted scopes', () => {
    expect(hasVaultScope(scopes.join(' '))).toBe(true)
    expect(hasVaultScope(baseScopes.join(' '))).toBe(false)
    expect(hasVaultScope(undefined)).toBe(false)
  })
})
