import type { Airspace } from 'airspace'
import type { BrowserOAuth } from 'airspace/oauth/browser'

import { scopes, type collections, type spaces } from '~~/shared/atproto/collections'

export const SIGNIN_HANDLE_KEY = 'time-tracker-signin-handle'
export const SIGNIN_REDIRECT_KEY = 'time-tracker-signin-redirect'
export const SIGNIN_RETRY_KEY = 'time-tracker-signin-retried'

const IDENTITY_KEY = 'time-tracker-identity'

let resolveAuthReady!: () => void
export const authReady: Promise<void> = new Promise((resolve) => {
  resolveAuthReady = resolve
})

let _oauth: BrowserOAuth | null = null
let _airspace: TrackerAirspace | null = null

export function _markAuthReady(): void {
  resolveAuthReady()
}

export function _setOAuth(client: BrowserOAuth | null) {
  _oauth = client
}

export function _setAirspace(client: TrackerAirspace | null) {
  _airspace = client
}

export function useOAuth(): BrowserOAuth | null {
  return _oauth
}

export function useAirspace(): TrackerAirspace | null {
  return _airspace
}

export function requireAirspace(): TrackerAirspace {
  if (!_airspace) throw new Error('[time-tracker] Not signed in.')
  return _airspace
}

export function useAuthUser() {
  return useState<AuthUser | null>('time-tracker-auth', () => null)
}

export function useConnected() {
  return useState('time-tracker-connected', () => false)
}

export function useHydrated() {
  return useState('time-tracker-hydrated', () => false)
}

export function useIsLoggedIn() {
  const user = useAuthUser()
  const hydrated = useHydrated()
  return computed(() => hydrated.value && Boolean(user.value))
}

export function useVaultAccess() {
  return useState<VaultAccess>('time-tracker-vault-access', () => 'unknown')
}

export function rememberedIdentity(): AuthUser | null {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<AuthUser>) : null
    return parsed?.did ? { did: parsed.did, handle: parsed.handle ?? null } : null
  } catch {
    return null
  }
}

export function rememberIdentity(user: AuthUser | null): void {
  try {
    if (user) localStorage.setItem(IDENTITY_KEY, JSON.stringify(user))
    else localStorage.removeItem(IDENTITY_KEY)
  } catch {}
}

export async function signInWithAtproto(identifier: string, options: SignInOptions = {}): Promise<void> {
  await Promise.race([authReady, new Promise((resolve) => setTimeout(resolve, 10_000))])
  if (!_oauth) throw new Error('[time-tracker] The sign-in is not available.')

  try {
    sessionStorage.setItem(SIGNIN_HANDLE_KEY, identifier)
    sessionStorage.removeItem(SIGNIN_RETRY_KEY)
    if (isLocalPath(options.redirect)) sessionStorage.setItem(SIGNIN_REDIRECT_KEY, options.redirect)
  } catch {}
  await _oauth.signIn(identifier)
}

export async function requestVaultAccess(): Promise<void> {
  const user = useAuthUser().value
  if (!_oauth || !user) return

  const identifier = user.handle ?? user.did
  try {
    sessionStorage.setItem(SIGNIN_HANDLE_KEY, identifier)
    sessionStorage.removeItem(SIGNIN_RETRY_KEY)
    sessionStorage.setItem(SIGNIN_REDIRECT_KEY, `${window.location.pathname}${window.location.search}`)
  } catch {}
  await _oauth.signIn(identifier, { scopes })
}

export async function signOut(options: SignOutOptions = {}): Promise<void> {
  const user = useAuthUser()
  if (options.removeDeviceData && user.value) removeLocalItem(getAccountDataKey(user.value.did))
  try {
    if (_oauth && user.value) await _oauth.revoke(user.value.did)
  } catch (error) {
    console.error('[time-tracker] Failed to revoke the ATproto session.', error)
  }

  rememberIdentity(null)
  window.location.href = '/'
}

export function isLocalPath(path: string | undefined): path is string {
  return Boolean(path?.startsWith('/') && !path.startsWith('//'))
}

export interface AuthUser {
  did: string
  handle: string | null
}

export type TrackerAirspace = Airspace<typeof collections, typeof spaces>
export type VaultAccess = 'unknown' | 'granted' | 'missing'

export interface SignOutOptions {
  /** Delete this account's copy of the data from this device, for shared devices. */
  removeDeviceData?: boolean
}

interface SignInOptions {
  redirect?: string
}
