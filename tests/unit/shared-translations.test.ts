import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  englishLanguageName,
  fetchGithubName,
  filePath,
  GITHUB_NAME_OPT_IN,
  isGithubNameOptIn,
  shouldFetchGithubName,
  formatReview,
  isUiPart,
  issueUrl,
  parseReview,
  parseVerificationPath,
  pendingKeys,
  placeholders,
  pluralFormCount,
  reviewableStrings,
  reviewUrl,
  samePlaceholders,
  sourceText,
  stringFingerprint,
  translatableStrings,
  uiPart,
  verificationPath,
} from '~~/shared/translations'

describe('uiPart / isUiPart', () => {
  it('maps a key to the review part of its group', () => {
    expect(uiPart('timer.start')).toBe('tracking')
    expect(uiPart('legal.x')).toBeUndefined()
    expect(uiPart('privacy.intro')).toBe('about')
  })

  it('recognises part ids', () => {
    expect(isUiPart('basics')).toBe(true)
    expect(isUiPart('nope')).toBe(false)
  })
})

describe('paths', () => {
  it('builds verification and file paths for ui', () => {
    expect(verificationPath('ui', 'de')).toBe('app/data/verifications/ui/de.json')
    expect(filePath('ui', 'de')).toBe('i18n/de.json')
  })

  it('parses verification paths back', () => {
    expect(parseVerificationPath('app/data/verifications/ui/de.json')).toEqual({ scope: 'ui', language: 'de' })
    expect(parseVerificationPath('app/data/verifications/packs/garden/de.json')).toBeUndefined()
    expect(parseVerificationPath('README.md')).toBeUndefined()
  })
})

describe('urls', () => {
  it('builds review urls with optional query', () => {
    expect(reviewUrl()).toBe('https://time-tracker.space/translations/review')
    expect(reviewUrl('de', 'ui')).toBe('https://time-tracker.space/translations/review?lang=de&file=ui')
  })

  it('builds issue urls, skipping empty fields and encoding values', () => {
    expect(issueUrl('t.yaml', { a: 'x y', b: undefined })).toBe(
      'https://github.com/trueberryless/time-tracker/issues/new?template=t.yaml&a=x%20y',
    )
  })
})

describe('englishLanguageName', () => {
  it('falls back from locales to names to the code', () => {
    const locales = [{ code: 'de', englishName: 'German' }]
    expect(englishLanguageName('de', locales, {})).toBe('German')
    expect(englishLanguageName('xx', locales, { xx: 'Xish' })).toBe('Xish')
    expect(englishLanguageName('yy', locales, {})).toBe('yy')
  })
})

describe('translatableStrings', () => {
  it('flattens ui files to dotted keys', () => {
    expect([...translatableStrings({ a: { b: 'x' }, c: 'y', n: 3 })]).toEqual([
      ['a.b', 'x'],
      ['c', 'y'],
    ])
  })

  it('returns nothing for empty data', () => {
    expect(translatableStrings({}).size).toBe(0)
  })
})

describe('sourceText / reviewableStrings', () => {
  const english = new Map([['common.cancel', 'Cancel']])

  it('looks up the english text', () => {
    expect(sourceText(english, 'common.cancel')).toBe('Cancel')
    expect(sourceText(english, 'common.other')).toBeUndefined()
  })

  it('keeps only strings that have an english source', () => {
    const target = new Map([
      ['common.cancel', 'Abbrechen'],
      ['common.gone', 'x'],
    ])
    expect([...reviewableStrings(english, target).keys()]).toEqual(['common.cancel'])
  })
})

describe('fingerprints and pending keys', () => {
  const strings = new Map([
    ['a', { source: 'A', value: 'a' }],
    ['b', { source: 'B', value: 'b' }],
  ])

  it('is stable and depends on both source and value', () => {
    expect(stringFingerprint({ source: 'A', value: 'a' })).toBe(stringFingerprint({ source: 'A', value: 'a' }))
    expect(stringFingerprint({ source: 'A', value: 'a' })).not.toBe(stringFingerprint({ source: 'A', value: 'b' }))
    expect(stringFingerprint({ source: 'A', value: 'a' })).not.toBe(stringFingerprint({ source: 'B', value: 'a' }))
  })

  it('lists strings that no check has approved at their current text', () => {
    const check = { strings: { a: stringFingerprint(strings.get('a')!), b: 'stale' } }
    expect(pendingKeys(strings, [check])).toEqual(['b'])
    expect(pendingKeys(strings, [])).toEqual(['a', 'b'])
    expect(pendingKeys(strings, [{ strings: undefined as never }])).toEqual(['a', 'b'])
  })
})

describe('placeholders', () => {
  it('extracts unique sorted placeholders', () => {
    expect(placeholders('{b} and {a} and {b}')).toEqual(['{a}', '{b}'])
  })

  it('compares sets of placeholders', () => {
    expect(samePlaceholders('{n} cards', '{n} Karten')).toBe(true)
    expect(samePlaceholders('{n} cards', 'Karten')).toBe(false)
  })
})

describe('pluralFormCount', () => {
  it('counts pipe separated forms', () => {
    expect(pluralFormCount('a')).toBe(1)
    expect(pluralFormCount('a | b | c')).toBe(3)
  })
})

describe('formatReview / parseReview', () => {
  const review = { language: 'de', scope: 'ui', commit: 'abc', fluency: 'native' as const, changes: { a: 'b' } }

  it('round-trips a review', () => {
    expect(parseReview(formatReview(review))).toEqual(review)
  })

  it('accepts fenced json and optional fields', () => {
    const text = '```json\n' + formatReview({ ...review, part: 'basics', keys: ['a'] }) + '\n```'
    expect(parseReview(text)).toEqual({ ...review, part: 'basics', keys: ['a'] })
  })

  it.each([
    ['invalid json', '{'],
    ['non-object', '3'],
    ['missing language', JSON.stringify({ scope: 'ui', commit: 'x' })],
    ['bad fluency', JSON.stringify({ ...review, fluency: 'none' })],
    ['array changes', JSON.stringify({ ...review, changes: [] })],
    ['non-string change', JSON.stringify({ ...review, changes: { a: 1 } })],
    ['bad part', JSON.stringify({ ...review, part: 1 })],
    ['bad keys', JSON.stringify({ ...review, keys: [1] })],
    ['keys not an array', JSON.stringify({ ...review, keys: 'a' })],
  ])('rejects %s', (_, text) => {
    expect(parseReview(text)).toBeUndefined()
  })

  it('defaults to no changes', () => {
    expect(parseReview(JSON.stringify({ language: 'de', scope: 'ui', commit: 'x' }))?.changes).toEqual({})
  })
})

describe('fetchGithubName', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reads the public name of a GitHub user and sends the token', async () => {
    const fetch = vi.fn(async () => Response.json({ login: 'octocat', name: ' Mona Lisa ' }))
    vi.stubGlobal('fetch', fetch)
    expect(await fetchGithubName('octocat', 'secret')).toBe('Mona Lisa')
    expect(fetch).toHaveBeenCalledWith('https://api.github.com/users/octocat', {
      headers: { accept: 'application/vnd.github+json', authorization: 'Bearer secret' },
    })
  })

  it('returns nothing when a successful response body cannot be parsed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('not JSON')),
    )
    await expect(fetchGithubName('octocat')).resolves.toBeUndefined()
  })

  it('returns nothing without a name, on errors and when offline', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ login: 'octocat', name: null })),
    )
    expect(await fetchGithubName('octocat')).toBeUndefined()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    )
    expect(await fetchGithubName('ghost')).toBeUndefined()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline'))),
    )
    expect(await fetchGithubName('octocat')).toBeUndefined()
  })
})

describe('isGithubNameOptIn', () => {
  it('reads the ticked opt-in box, whatever case GitHub uses for the tick', () => {
    expect(isGithubNameOptIn(`- [x] ${GITHUB_NAME_OPT_IN}`)).toBe(true)
    expect(isGithubNameOptIn(`- [X] ${GITHUB_NAME_OPT_IN}`)).toBe(true)
    expect(isGithubNameOptIn(`- [ ] ${GITHUB_NAME_OPT_IN}`)).toBe(false)
    expect(isGithubNameOptIn('- [X] Something else')).toBe(false)
    expect(isGithubNameOptIn(undefined)).toBe(false)
  })
})

describe('shouldFetchGithubName', () => {
  it('looks up the name only for an opted-in approval without a credit name from a new issue', () => {
    const approval = { credit: '', issue: 7, optedIn: true }
    expect(shouldFetchGithubName(approval)).toBe(true)
    expect(shouldFetchGithubName({ ...approval, existingIssue: 3 })).toBe(true)
    expect(shouldFetchGithubName({ ...approval, existingIssue: 7 })).toBe(false)
    expect(shouldFetchGithubName({ ...approval, credit: 'Mona' })).toBe(false)
    expect(shouldFetchGithubName({ ...approval, optedIn: false })).toBe(false)
  })
})
