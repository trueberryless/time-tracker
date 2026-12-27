import status from 'virtual:translation-status'
import {
  REVIEW_PATH,
  SOURCE_LANGUAGE,
  type Fluency,
  type TranslationCheck,
  type TranslationFileStatus,
} from '~~/shared/translations'

export const TRANSLATION_NOTICE_KEY = 'time-tracker-translation-notice-dismissed'

export interface TranslationCredit {
  did?: string
  github: string
  githubName?: string
  name?: string
  languages: { code: string; fluency: Fluency }[]
  files: number
  since: string
}

export function translationCredits(): TranslationCredit[] {
  const people = new Map<string, TranslationCredit>()
  for (const [key, file] of Object.entries(status)) {
    const code = key.split('/')[1] ?? ''
    for (const check of file.checks) {
      const person = people.get(check.github) ?? { github: check.github, languages: [], files: 0, since: check.date }
      if (check.name) person.name = check.name
      if (check.showGithubName && check.githubName) person.githubName = check.githubName
      if (check.did) person.did = check.did
      if (check.date < person.since) person.since = check.date
      let language = person.languages.find((l) => l.code === code)
      if (!language) person.languages.push((language = { code, fluency: check.fluency }))
      if (check.fluency === 'native') language.fluency = 'native'
      person.files++
      people.set(check.github, person)
    }
  }
  return [...people.values()].sort((a, b) => b.files - a.files || a.since.localeCompare(b.since))
}

export function creditName(person: TranslationCredit): string | undefined {
  return person.name ?? person.githubName
}

export function translationFileStatus(scope: string, locale: string): TranslationFileStatus | undefined {
  return status[`${scope}/${locale}`]
}

export function uiVerifications(locale: string): TranslationCheck[] {
  return translationFileStatus('ui', locale)?.checks ?? []
}

export type ReviewState = 'none' | 'partly' | 'full'

export interface ReviewShare {
  checked: number
  total: number
  state: ReviewState
}

export function reviewShare(scopes: string[], locale: string): ReviewShare {
  let checked = 0
  let total = 0
  for (const scope of scopes) {
    const file = translationFileStatus(scope, locale)
    if (!file) continue
    checked += file.total - file.pending
    total += file.total
  }
  const state = total > 0 && checked === total ? 'full' : checked > 0 ? 'partly' : 'none'
  return { checked, total, state }
}

export function isOriginalLanguage(locale: string): boolean {
  return locale === SOURCE_LANGUAGE
}

function isFileChecked(scope: string, locale: string): boolean {
  const file = translationFileStatus(scope, locale)
  return isOriginalLanguage(locale) || Boolean(file?.checks.length && file.pending === 0)
}

export function isUiChecked(locale: string): boolean {
  return isFileChecked('ui', locale)
}

export function reviewRoute(locale?: string, file?: string) {
  return { path: REVIEW_PATH, query: { ...(locale ? { lang: locale } : {}), ...(file ? { file } : {}) } }
}
