import type { OAuthSession } from '@atproto/oauth-client-browser'
import { createAirspace } from 'airspace'
import { createBrowserOAuth, type BrowserOAuth } from 'airspace/oauth/browser'

import { collections, hasVaultScope, spaces } from '~~/shared/atproto/collections'
import { clientMetadataOptions, FALLBACK_SCOPES } from '~~/shared/atproto/oauth'

const RECONNECT_MS = 30 * 1000
const SCOPE_ERROR_RE = /scope|space declaration|retrieve space/i

export default defineNuxtPlugin((nuxtApp) => {
  if (window.location.hostname === 'localhost') {
    const url = new URL(window.location.href)
    url.hostname = '127.0.0.1'
    window.location.replace(url)
    return
  }

  const authUser = useAuthUser()
  const connected = useConnected()
  const online = useOnline()
  const router = useRouter()
  const toast = useToast()
  const vaultAccess = useVaultAccess()
  const origin = window.location.origin
  const remembered = rememberedIdentity()
  let oauth: BrowserOAuth | null = null
  let connecting: Promise<void> | null = null
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  if (remembered) {
    authUser.value = remembered
    void openAccount(remembered.did).then(() => recordVisit())
  }

  watch(online, (isOnline) => {
    if (isOnline) void reconnect()
  })

  connecting = connect().finally(() => {
    connecting = null
    _markAuthReady()
  })

  function scheduleReconnect() {
    clearTimeout(retryTimer)
    retryTimer = setTimeout(() => void reconnect(), RECONNECT_MS)
  }

  function reconnect(): Promise<void> {
    if (connected.value || !authUser.value || !online.value) return Promise.resolve()
    connecting ??= connect().finally(() => (connecting = null))
    return connecting
  }

  async function restore(client: BrowserOAuth, isCallback: boolean) {
    const did = authUser.value?.did
    if (!did || isCallback) return client.init({ refresh: false })

    const session = await client.client.restore(did, false)
    return { did: session.did, session, state: null }
  }

  async function connect(): Promise<void> {
    try {
      oauth ??= await createBrowserOAuth({ ...clientMetadataOptions(origin), allowHttp: origin.startsWith('http://') })
      _setOAuth(oauth)
    } catch (error) {
      console.error('[time-tracker] Failed to create the OAuth client.', error)
      if (authUser.value) scheduleReconnect()
      return
    }

    const isCallback = Boolean(oauth.client.readCallbackParams())
    try {
      const result = await restore(oauth, isCallback)
      if (!result) {
        endSession()
        return
      }
      await startSession(result)
    } catch (error) {
      await handleFailure(oauth, error, isCallback)
    }
  }

  async function startSession(result: { did: string; session: OAuthSession; state: string | null }) {
    _setAirspace(createAirspace({ collections, identity: result.did, session: result.session, spaces }))
    const handle = authUser.value?.did === result.did ? authUser.value.handle : null
    authUser.value = { did: result.did, handle }
    rememberIdentity(authUser.value)
    removeSessionValue(SIGNIN_HANDLE_KEY)
    removeSessionValue(SIGNIN_RETRY_KEY)

    if (result.state && window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    const redirect = readSessionValue(SIGNIN_REDIRECT_KEY)
    removeSessionValue(SIGNIN_REDIRECT_KEY)
    if (result.state && isLocalPath(redirect ?? undefined)) void router.replace(redirect!)

    if (!(await verifySession(result.session))) return
    await openAccount(result.did)
    connected.value = true
    await syncNow()
    await offerGuestData()
    const identity = await useAirspace()
      ?.identity()
      .catch(() => null)
    authUser.value = { did: result.did, handle: identity?.handle ?? handle }
    rememberIdentity(authUser.value)
  }

  async function verifySession(session: OAuthSession): Promise<boolean> {
    try {
      const { scope } = await session.getTokenInfo()
      vaultAccess.value = hasVaultScope(scope) ? 'granted' : 'missing'
    } catch (error) {
      if (await isSessionLost(error)) {
        endSession()
        return false
      }
      vaultAccess.value = 'unknown'
    }
    return true
  }

  async function handleFailure(client: BrowserOAuth, error: unknown, isCallback: boolean) {
    const handle = readSessionValue(SIGNIN_HANDLE_KEY)
    const step = Number(readSessionValue(SIGNIN_RETRY_KEY) ?? 0)
    const fallback = FALLBACK_SCOPES[step]
    if (handle && fallback && SCOPE_ERROR_RE.test(String(error))) {
      writeSessionValue(SIGNIN_RETRY_KEY, String(step + 1))
      try {
        await client.signIn(handle, { scopes: fallback })
        return
      } catch (retryError) {
        console.error('[time-tracker] The sign-in with fewer scopes failed.', retryError)
      }
    }

    for (const key of [SIGNIN_HANDLE_KEY, SIGNIN_RETRY_KEY, SIGNIN_REDIRECT_KEY]) removeSessionValue(key)
    if (isCallback) {
      history.replaceState(null, '', window.location.pathname)
      toast.add({ color: 'warning', icon: 'i-lucide-log-in', id: 'sign-in-failed', title: translate('login.failed') })
    }
    if (await isSessionLost(error)) {
      endSession()
      return
    }
    console.error('[time-tracker] Failed to restore the session.', error)
    if (authUser.value) scheduleReconnect()
  }

  async function openAccount(did: string) {
    usePublicStorage().value = readPublicOptIn(did)
    await openProfile(did)
  }

  function translate(key: string) {
    return (nuxtApp.vueApp.config.globalProperties.$t as (key: string) => string)(key)
  }

  function endSession() {
    const hadUser = Boolean(authUser.value)
    _setAirspace(null)
    vaultAccess.value = 'unknown'
    connected.value = false
    authUser.value = null
    rememberIdentity(null)
    if (!hadUser) return

    void openProfile(GUEST_PROFILE)
    toast.add({
      actions: [{ label: translate('common.signIn'), onClick: () => void router.push('/login') }],
      color: 'warning',
      icon: 'i-lucide-log-in',
      id: 'session-expired',
      title: translate('login.expired'),
    })
  }
})

async function isSessionLost(error: unknown): Promise<boolean> {
  const { TokenInvalidError, TokenRefreshError, TokenRevokedError } = await import('@atproto/oauth-client-browser')
  return error instanceof TokenRefreshError || error instanceof TokenRevokedError || error instanceof TokenInvalidError
}
