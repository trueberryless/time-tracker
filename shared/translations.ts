export const REPO = 'trueberryless/time-tracker'
export const REPO_URL = `https://github.com/${REPO}`
const SITE_URL = 'https://time-tracker.space'
export const REVIEW_PATH = '/translations/review'
export const SOURCE_LANGUAGE = 'en'

export const CHECK_TEMPLATE = '2_translation_check.yaml'
export const FIX_TEMPLATE = '3_translation_fix.yaml'

export const REVIEW_FIELD = 'review'
export const REVIEW_HEADING = 'Review'
export const CONFIRM_HEADING = 'Confirmation'
export const GITHUB_NAME_HEADING = 'GitHub display name (optional)'
export const GITHUB_NAME_OPT_IN = 'Use my public GitHub display name if I leave the credit name blank.'
export const MAX_ISSUE_URL_LENGTH = 7500
export const MAX_CHANGES = 500
export const MAX_STRING_LENGTH = 2000

const TICKED_BOX_RE = /^- \[x\]\s+(.*)$/i

export type Fluency = 'native' | 'fluent'

export interface TranslationVerification {
  github: string
  githubName?: string
  showGithubName?: boolean
  did?: string
  name?: string
  fluency: Fluency
  date: string
  commit: string
  issue: number
  strings: Record<string, string>
}

export type TranslationCheck = Omit<TranslationVerification, 'strings'>

export function isGithubNameOptIn(field: string | undefined): boolean {
  return (field ?? '').split('\n').some((line) => TICKED_BOX_RE.exec(line.trim())?.[1] === GITHUB_NAME_OPT_IN)
}

export function shouldFetchGithubName(options: {
  credit: string
  existingIssue?: number
  issue: number
  optedIn: boolean
}): boolean {
  return options.optedIn && !options.credit && options.existingIssue !== options.issue
}

export async function fetchGithubName(login: string, token?: string): Promise<string | undefined> {
  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
      headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    })
    if (!response.ok) return undefined
    const { name } = (await response.json()) as { name?: string | null }
    return name?.trim() || undefined
  } catch {
    return undefined
  }
}

export interface TranslationFileStatus {
  checks: TranslationCheck[]
  pending: number
  total: number
}

export interface TranslationReview {
  language: string
  scope: string
  commit: string
  fluency?: Fluency
  part?: string
  keys?: string[]
  changes: Record<string, string>
}

export const UI_PARTS = [
  {
    id: 'basics',
    groups: ['common', 'nav', 'a11y', 'language', 'offline', 'login', 'footer', 'theme', 'install', 'errors'],
  },
  {
    id: 'tracking',
    groups: ['timer', 'fields', 'status', 'priority', 'flow', 'projects', 'tasks', 'sessions', 'calendar', 'table'],
  },
  { id: 'stats', groups: ['dashboard', 'charts', 'compare', 'notifications', 'testMode', 'signInPrompt'] },
  { id: 'settings', groups: ['settings', 'shortcuts'] },
  { id: 'translations', groups: ['translations', 'languages'] },
  { id: 'about', groups: ['welcome', 'terms', 'privacy'] },
] as const

export type UiPart = (typeof UI_PARTS)[number]['id']

export function uiPart(key: string): UiPart | undefined {
  const group = key.split('.')[0]!
  return UI_PARTS.find((p) => (p.groups as readonly string[]).includes(group))?.id
}

export function isUiPart(id: string): id is UiPart {
  return UI_PARTS.some((p) => p.id === id)
}

export const VERIFICATIONS_DIR = 'app/data/verifications'

export function verificationPath(scope: string, language: string): string {
  return `${VERIFICATIONS_DIR}/${scope}/${language}.json`
}

export function parseVerificationPath(path: string): { scope: string; language: string } | undefined {
  const match = /(?:^|\/)ui\/([^/]+)\.json$/.exec(path)
  return match ? { scope: 'ui', language: match[1]! } : undefined
}

export function englishLanguageName(
  code: string,
  locales: readonly { code: string; englishName: string }[],
  languageNames: Record<string, string>,
): string {
  return locales.find((l) => l.code === code)?.englishName ?? languageNames[code] ?? code
}

export function filePath(_scope: string, language: string): string {
  return `i18n/${language}.json`
}

export function reviewUrl(language?: string, scope?: string): string {
  const params = new URLSearchParams()
  if (language) params.set('lang', language)
  if (scope) params.set('file', scope)
  const query = params.toString()
  return `${SITE_URL}${REVIEW_PATH}${query ? `?${query}` : ''}`
}

export function issueUrl(template: string, fields: Record<string, string | undefined> = {}): string {
  const query = Object.entries({ template, ...fields })
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&')
  return `${REPO_URL}/issues/new?${query}`
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

function flatten(value: Json, prefix: string, out: Map<string, string>): Map<string, string> {
  if (typeof value === 'string') out.set(prefix, value)
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out)
  }
  return out
}

export function translatableStrings(data: unknown): Map<string, string> {
  return flatten(data as Json, '', new Map<string, string>())
}

export function sourceText(english: Map<string, string>, key: string): string | undefined {
  return english.get(key)
}

export interface ReviewableString {
  source: string
  value: string
}

export function reviewableStrings(
  english: Map<string, string>,
  target: Map<string, string>,
): Map<string, ReviewableString> {
  const strings = new Map<string, ReviewableString>()
  for (const [key, value] of target) {
    const source = sourceText(english, key)
    if (source !== undefined) strings.set(key, { source, value })
  }
  return strings
}

export function stringFingerprint({ source, value }: ReviewableString): string {
  let hash = 0x811c9dc5
  for (const char of `${source}\u0000${value}`) {
    hash ^= char.codePointAt(0)!
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

export function pendingKeys(
  strings: Map<string, ReviewableString>,
  checks: readonly Pick<TranslationVerification, 'strings'>[],
): string[] {
  return [...strings]
    .filter(([key, string]) => {
      const fingerprint = stringFingerprint(string)
      return !checks.some((check) => check.strings?.[key] === fingerprint)
    })
    .map(([key]) => key)
}

export function placeholders(text: string): string[] {
  return [...new Set(text.match(/\{[^{}]+\}/g) ?? [])].sort()
}

export function samePlaceholders(source: string, translation: string): boolean {
  return placeholders(source).join() === placeholders(translation).join()
}

export function pluralFormCount(text: string): number {
  return text.split('|').length
}

export function formatReview(review: TranslationReview): string {
  return JSON.stringify(review, null, 2)
}

export function parseReview(text: string): TranslationReview | undefined {
  const json = text
    .trim()
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/\s*```$/, '')
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return undefined
  }
  if (!data || typeof data !== 'object') return undefined
  const r = data as Record<string, unknown>
  const changes = r.changes ?? {}
  if (
    typeof r.language !== 'string' ||
    typeof r.scope !== 'string' ||
    typeof r.commit !== 'string' ||
    (r.fluency !== undefined && r.fluency !== 'native' && r.fluency !== 'fluent') ||
    !changes ||
    typeof changes !== 'object' ||
    Array.isArray(changes) ||
    !Object.values(changes).every((v) => typeof v === 'string') ||
    (r.part !== undefined && typeof r.part !== 'string') ||
    (r.keys !== undefined && (!Array.isArray(r.keys) || !r.keys.every((k) => typeof k === 'string')))
  ) {
    return undefined
  }
  return {
    language: r.language,
    scope: r.scope,
    commit: r.commit,
    ...(r.fluency ? { fluency: r.fluency as Fluency } : {}),
    ...(r.part ? { part: r.part } : {}),
    ...(r.keys ? { keys: r.keys as string[] } : {}),
    changes: changes as Record<string, string>,
  }
}
