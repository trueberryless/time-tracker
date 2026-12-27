import { afterEach, describe, expect, it, vi } from 'vitest'

type Headers = Record<string, string>

const h3 = vi.hoisted(() => ({
  headers: {} as Record<string, string>,
  set: (() => {}) as (...args: unknown[]) => void,
}))

vi.mock('nitro/h3', () => ({
  defineEventHandler: (fn: unknown) => fn,
  getRequestHeader: (_: unknown, name: string) => h3.headers[name],
  setResponseHeaders: (...args: unknown[]) => h3.set(...args),
}))

async function metadata(headers: Headers) {
  const set = vi.fn()
  h3.headers = headers
  h3.set = set
  const handler = (await import('../../server/routes/oauth-client-metadata.json.get')).default as (e: unknown) => any
  return { body: handler({}), set }
}

afterEach(() => vi.resetModules())

describe('oauth client metadata route', () => {
  it('builds metadata for the forwarded https origin', async () => {
    const { body, set } = await metadata({ 'x-forwarded-host': 'time-tracker.space, other', host: 'internal' })
    expect(body.client_id).toBe('https://time-tracker.space/oauth-client-metadata.json')
    expect(body.client_name).toBe('Time Tracker')
    expect(body.redirect_uris).toContain('https://time-tracker.space/')
    expect(set).toHaveBeenCalledWith({}, { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' })
  })

  it('uses http for loopback hosts', async () => {
    const { body } = await metadata({ host: '127.0.0.1:3000' })
    expect(JSON.stringify(body)).toContain('http://127.0.0.1:3000')
  })

  it('honours the forwarded protocol', async () => {
    const { body } = await metadata({ host: 'localhost:3000', 'x-forwarded-proto': 'https' })
    expect(JSON.stringify(body)).toContain('https://localhost:3000')
  })
})
