import { describe, expect, it } from 'vitest'
import {
  loadReviewChecks,
  loadReviewStrings,
  requiredSeconds,
  restoreProgress,
  reviewSections,
  reviewStorageKey,
  REVIEW_MIN_SECONDS,
  type ReviewSection,
} from '~/utils/translationReview'

const english = new Map(Array.from({ length: 60 }, (_, i) => [`group.key${i}`, `English ${i}`]))
const target = new Map(english.entries().map(([key, value]) => [key, value.replace('English', 'Deutsch')]))

describe('reviewSections', () => {
  it('groups interface strings by their first key segment and splits long groups evenly', () => {
    const sections = reviewSections(english, target)
    expect(sections.map((s) => s.id)).toEqual(['group-1', 'group-2'])
    expect(sections.map((s) => s.rows.length)).toEqual([30, 30])
    expect(sections[0]).toMatchObject({ group: 'group', part: 1, parts: 2 })
    expect(sections[0]!.rows[0]).toEqual({ key: 'group.key0', source: 'English 0', value: 'Deutsch 0' })
  })

  it('keeps a small group as one section and skips untranslated keys', () => {
    const small = new Map([
      ['a.x', 'X'],
      ['b.y', 'Y'],
    ])
    const sections = reviewSections(small, new Map([['a.x', 'XX']]))
    expect(sections.map((s) => s.id)).toEqual(['a'])
  })

  it('limits the sections to the given keys', () => {
    const sections = reviewSections(english, target, new Set(['group.key3']))
    expect(sections).toHaveLength(1)
    expect(sections[0]!.rows.map((r) => r.key)).toEqual(['group.key3'])
  })
})

describe('requiredSeconds', () => {
  it('needs one second per string but at least the minimum', () => {
    const section = (n: number) => ({ rows: Array.from({ length: n }) }) as ReviewSection
    expect(requiredSeconds(section(2))).toBe(REVIEW_MIN_SECONDS)
    expect(requiredSeconds(section(20))).toBe(20)
  })
})

describe('restoreProgress', () => {
  const sections = reviewSections(english, target)

  it('starts empty', () => {
    const progress = restoreProgress(undefined, sections)
    expect(progress).toMatchObject({ edits: {}, confirmed: [], read: {} })
    expect(Object.keys(progress.fingerprints)).toEqual(['group-1', 'group-2'])
  })

  it('keeps confirmations of unchanged sections only', () => {
    const first = restoreProgress(undefined, sections)
    const changed = reviewSections(english, new Map([...target, ['group.key0', 'Geändert']]))
    const restored = restoreProgress(
      { ...first, confirmed: ['group-1', 'group-2'], read: { 'group-1': 9, 'group-2': 9 }, fluency: 'native' },
      changed,
    )
    expect(restored.confirmed).toEqual(['group-2'])
    expect(restored.read).toEqual({ 'group-2': 9 })
    expect(restored.fluency).toBe('native')
  })

  it('keeps edits only for existing keys whose translation still differs', () => {
    const restored = restoreProgress({ edits: { 'group.key0': 'Neu', 'group.key1': 'Deutsch 1', gone: 'x' } }, sections)
    expect(restored.edits).toEqual({ 'group.key0': 'Neu' })
  })
})

describe('reviewStorageKey', () => {
  it('distinguishes the review mode', () => {
    expect(reviewStorageKey('de', 'ui', 'all')).toBe('time-tracker-translation-review:de:ui')
    expect(reviewStorageKey('de', 'ui', 'changes')).toBe('time-tracker-translation-review:de:ui:changes')
  })
})

describe('loading', () => {
  it('loads and flattens interface files', async () => {
    const strings = await loadReviewStrings('ui', 'en')
    expect(strings!.english.size).toBeGreaterThan(0)
    expect(strings!.target.size).toBe(strings!.english.size)
    expect(await loadReviewStrings('ui', 'xx')).toBeUndefined()
  })

  it('only reads interface files', async () => {
    expect(await loadReviewStrings('other', 'de')).toBeUndefined()
  })

  it('loads recorded checks for a file or an empty list', async () => {
    const checks = await loadReviewChecks('ui', 'de')
    expect(Array.isArray(checks)).toBe(true)
    expect(await loadReviewChecks('ui', 'xx')).toEqual([])
  })
})
