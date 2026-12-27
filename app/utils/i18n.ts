export type TextDirection = 'ltr' | 'rtl'

export interface LocaleMeta {
  code: string
  name: string
  englishName: string
  dir: TextDirection
}

export const LOCALES: LocaleMeta[] = [
  { code: 'en', name: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', englishName: 'German', dir: 'ltr' },
]

export const DEFAULT_LOCALE = 'en'

export const LOCALE_COOKIE = 'time-tracker-locale'

export function isSupportedLocale(code: string | null | undefined): code is string {
  return Boolean(code) && LOCALES.some((l) => l.code === code)
}

export function localeDir(code: string): TextDirection {
  return LOCALES.find((l) => l.code === code)?.dir ?? 'ltr'
}

let composer: { locale: { value: string } } | null = null
let loadMessages: (code: string) => Promise<void> = () => Promise.resolve()

export function bindI18n(instance: { locale: { value: string } }, loader: (code: string) => Promise<void>) {
  composer = instance
  loadMessages = loader
}

export async function switchLocale(code: string): Promise<void> {
  if (!isSupportedLocale(code)) return
  await loadMessages(code)
  if (composer) composer.locale.value = code
}

export async function applyLocaleGlobally(code: string) {
  if (!isSupportedLocale(code)) return
  await switchLocale(code)
  if (import.meta.client) {
    try {
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`
    } catch {}
  }
}

export function langAttr(code: string | null | undefined): string | undefined {
  const value = code?.trim()
  if (!value || !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(value)) return undefined
  try {
    return Intl.getCanonicalLocales(value)[0]
  } catch {
    return undefined
  }
}
