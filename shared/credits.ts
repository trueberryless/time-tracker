export const HANDLE_FIELD = 'handle'
export const HANDLE_HEADING = 'ATproto handle (optional)'

const DID = /^did:(?:plc:[a-z2-7]{24}|web:[a-z0-9.:%-]+)$/
const PROFILE_URL = /^https?:\/\/[^/\s]+\/profile\/([^/?#\s]+)\/?(?:[?#].*)?$/i
const HANDLE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/

export function isDid(value: unknown): value is string {
  return typeof value === 'string' && DID.test(value)
}

export function normalizeHandle(value: string): string | null {
  const trimmed = value.trim()
  const handle = (PROFILE_URL.exec(trimmed)?.[1] ?? trimmed).replace(/^(?:at:\/\/|@)/, '').toLowerCase()
  return handle.length <= 253 && HANDLE.test(handle) ? handle : null
}
