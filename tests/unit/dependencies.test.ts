import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

function resolveFrom(file: string, dependency: string): string {
  return createRequire(file).resolve(dependency)
}

describe('atproto dependencies', () => {
  it('share one copy of @atproto/lex-schema, so lex-client accepts the methods airspace builds', () => {
    const airspace = resolveFrom(import.meta.url, 'airspace')
    const client = resolveFrom(airspace, '@atproto/lex-client')

    expect(resolveFrom(client, '@atproto/lex-schema')).toBe(resolveFrom(airspace, '@atproto/lex-schema'))
  })
})
