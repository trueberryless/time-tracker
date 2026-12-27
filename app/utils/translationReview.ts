import {
  type Fluency,
  parseVerificationPath,
  SOURCE_LANGUAGE,
  sourceText,
  translatableStrings,
  type TranslationVerification,
} from '~~/shared/translations'

export const REVIEW_SECONDS_PER_STRING = 1
export const REVIEW_MIN_SECONDS = 5
const SECTION_SIZE = 25

export interface ReviewRow {
  key: string
  source: string
  value: string
}

export interface ReviewSection {
  id: string
  group: string
  part: number
  parts: number
  rows: ReviewRow[]
}

export interface ReviewProgress {
  fingerprints: Record<string, string>
  edits: Record<string, string>
  confirmed: string[]
  read: Record<string, number>
  fluency?: Fluency
}

const uiFiles = import.meta.glob<unknown>('../../i18n/*.json', { import: 'default' })
const checkFiles = import.meta.glob<TranslationVerification[]>('../data/verifications/**/*.json', {
  import: 'default',
})

export async function loadReviewChecks(scope: string, language: string): Promise<TranslationVerification[]> {
  const path = Object.keys(checkFiles).find((p) => {
    const file = parseVerificationPath(p)
    return file?.scope === scope && file.language === language
  })
  return path ? await checkFiles[path]!() : []
}

export async function loadReviewStrings(
  scope: string,
  language: string,
): Promise<{ english: Map<string, string>; target: Map<string, string> } | undefined> {
  if (scope !== 'ui') return undefined
  const [english, target] = await Promise.all(
    [SOURCE_LANGUAGE, language].map((code) => uiFiles[`../../i18n/${code}.json`]?.()),
  )
  if (!english || !target) return undefined
  return { english: translatableStrings(english), target: translatableStrings(target) }
}

function split(group: string, rows: ReviewRow[]): ReviewSection[] {
  const parts = Math.max(1, Math.round(rows.length / SECTION_SIZE))
  const size = Math.ceil(rows.length / parts)
  return Array.from({ length: parts }, (_, i) => ({
    id: parts > 1 ? `${group}-${i + 1}` : group,
    group,
    part: i + 1,
    parts,
    rows: rows.slice(i * size, (i + 1) * size),
  })).filter((s) => s.rows.length)
}

export function reviewSections(
  english: Map<string, string>,
  target: Map<string, string>,
  only?: ReadonlySet<string>,
): ReviewSection[] {
  const groups = new Map<string, ReviewRow[]>()
  const add = (group: string, key: string) => {
    const value = target.get(key)
    const source = sourceText(english, key)
    if (value === undefined || source === undefined || (only && !only.has(key))) return
    groups.set(group, [...(groups.get(group) ?? []), { key, source, value }])
  }
  for (const key of english.keys()) add(key.split('.')[0]!, key)
  return [...groups].flatMap(([group, rows]) => split(group, rows))
}

export function requiredSeconds(section: ReviewSection): number {
  return Math.max(REVIEW_MIN_SECONDS, section.rows.length * REVIEW_SECONDS_PER_STRING)
}

function sectionFingerprint(section: ReviewSection): string {
  let hash = 5381
  for (const row of section.rows) {
    for (const char of `${row.key}\u0000${row.source}\u0000${row.value}\u0001`) {
      hash = ((hash << 5) + hash + char.charCodeAt(0)) | 0
    }
  }
  return (hash >>> 0).toString(36)
}

export function restoreProgress(saved: Partial<ReviewProgress> | undefined, sections: ReviewSection[]): ReviewProgress {
  const fingerprints = Object.fromEntries(sections.map((s) => [s.id, sectionFingerprint(s)]))
  const unchanged = (id: string) => fingerprints[id] !== undefined && saved?.fingerprints?.[id] === fingerprints[id]
  const values = new Map(sections.flatMap((s) => s.rows.map((r) => [r.key, r.value])))
  return {
    fingerprints,
    edits: Object.fromEntries(
      Object.entries(saved?.edits ?? {}).filter(([key, value]) => values.has(key) && values.get(key) !== value),
    ),
    confirmed: (saved?.confirmed ?? []).filter(unchanged),
    read: Object.fromEntries(Object.entries(saved?.read ?? {}).filter(([id]) => unchanged(id))),
    ...(saved?.fluency ? { fluency: saved.fluency } : {}),
  }
}

export type ReviewMode = 'changes' | 'all'

export function reviewStorageKey(language: string, file: string, mode: ReviewMode): string {
  return `time-tracker-translation-review:${language}:${file}${mode === 'changes' ? ':changes' : ''}`
}
