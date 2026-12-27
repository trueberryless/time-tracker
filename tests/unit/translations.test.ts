import { beforeEach, describe, expect, it, vi } from 'vitest'

const status = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}))

vi.mock('virtual:translation-status', () => ({
  get default() {
    return status.value
  },
}))

const check = (github: string, extra: object = {}) => ({
  github,
  fluency: 'fluent',
  date: '2026-02-01',
  commit: 'c',
  issue: 1,
  ...extra,
})

beforeEach(() => {
  status.value = {
    'ui/de': { checks: [check('alice', { did: 'did:plc:a', name: 'Alice' })], pending: 0, total: 10 },
    'ui/fr': { checks: [], pending: 5, total: 5 },
    'ui/es': { checks: [check('bob', { date: '2026-03-01', githubName: 'Bob Builder' })], pending: 0, total: 8 },
    'ui/it': {
      checks: [check('alice', { fluency: 'native', date: '2026-01-01' }), check('bob')],
      pending: 2,
      total: 8,
    },
  }
})

describe('translationCredits', () => {
  it('groups checks per person, merging languages', async () => {
    const { translationCredits } = await import('~/utils/translations')
    const [alice, bob] = translationCredits()
    expect(alice).toMatchObject({ did: 'did:plc:a', github: 'alice', name: 'Alice', files: 2, since: '2026-01-01' })
    expect(alice!.languages).toEqual([
      { code: 'de', fluency: 'fluent' },
      { code: 'it', fluency: 'native' },
    ])
    expect(bob).toMatchObject({ github: 'bob', files: 2, since: '2026-02-01' })
    expect(bob).not.toHaveProperty('githubName')
    expect(bob).not.toHaveProperty('did')
    expect(bob!.languages.map((l) => l.code)).toEqual(['es', 'it'])
  })

  it('uses a GitHub display name only with opt-in and prefers a custom name', async () => {
    const { creditName, translationCredits } = await import('~/utils/translations')
    const [alice, bob] = translationCredits()
    expect(creditName(alice!)).toBe('Alice')
    expect(creditName(bob!)).toBeUndefined()

    status.value['garden/es'] = {
      checks: [
        check('alice', { githubName: 'Alice GitHub', showGithubName: true }),
        check('bob', { githubName: 'Bob Builder', showGithubName: true }),
      ],
      pending: 0,
      total: 8,
    }
    const optedIn = translationCredits()
    expect(creditName(optedIn[0]!)).toBe('Alice')
    expect(creditName(optedIn[1]!)).toBe('Bob Builder')
  })
})

describe('verifications', () => {
  it('reads checks per language', async () => {
    const { translationFileStatus, uiVerifications } = await import('~/utils/translations')
    expect(uiVerifications('de')).toHaveLength(1)
    expect(uiVerifications('it')).toHaveLength(2)
    expect(uiVerifications('xx')).toEqual([])
    expect(translationFileStatus('ui', 'fr')).toEqual({ checks: [], pending: 5, total: 5 })
    expect(translationFileStatus('ui', 'xx')).toBeUndefined()
  })
})

describe('reviewShare', () => {
  it('summarizes how much of the given scopes is checked', async () => {
    const { reviewShare } = await import('~/utils/translations')
    expect(reviewShare(['ui'], 'de')).toEqual({ checked: 10, total: 10, state: 'full' })
    expect(reviewShare(['ui'], 'it')).toEqual({ checked: 6, total: 8, state: 'partly' })
    expect(reviewShare(['ui', 'unknown'], 'es').state).toBe('full')
    expect(reviewShare(['ui'], 'fr').state).toBe('none')
    expect(reviewShare(['ui'], 'xx')).toEqual({ checked: 0, total: 0, state: 'none' })
  })
})

describe('checked state', () => {
  it('treats the source language as checked and needs a check with nothing pending otherwise', async () => {
    const { isOriginalLanguage, isUiChecked } = await import('~/utils/translations')
    expect(isOriginalLanguage('en')).toBe(true)
    expect(isUiChecked('en')).toBe(true)
    expect(isUiChecked('de')).toBe(true)
    expect(isUiChecked('fr')).toBe(false)
    expect(isUiChecked('it')).toBe(false)
    expect(isUiChecked('xx')).toBe(false)
  })
})

describe('reviewRoute', () => {
  it('builds the route with optional query', async () => {
    const { reviewRoute } = await import('~/utils/translations')
    expect(reviewRoute()).toEqual({ path: '/translations/review', query: {} })
    expect(reviewRoute('de', 'ui')).toEqual({ path: '/translations/review', query: { lang: 'de', file: 'ui' } })
  })
})
