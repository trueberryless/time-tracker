<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { REPO_URL, SOURCE_LANGUAGE } from '~~/shared/translations'

const { t, te } = useI18n()
const { current } = useLocale()
useHead(() => ({ title: `${t('translations.title')} | Time Tracker` }))

function languageName(code: string): string {
  return LOCALES.find((l) => l.code === code)?.name ?? (te(`languages.${code}`) ? t(`languages.${code}`) : code)
}

const rows = computed(() =>
  LOCALES.map(({ code }) => ({
    code,
    name: languageName(code),
    original: isOriginalLanguage(code),
    ui: reviewShare(['ui'], code),
  })).sort((a, b) =>
    a.code === SOURCE_LANGUAGE ? -1 : b.code === SOURCE_LANGUAGE ? 1 : a.name.localeCompare(b.name, current.value),
  ),
)

const columns = computed(() => [{ id: 'ui', label: t('translations.interface') }] as const)

const credits = translationCredits()

const reviewLink = computed(() => reviewRoute(isOriginalLanguage(current.value) ? undefined : current.value))
const guideUrl = `${REPO_URL}/blob/main/CONTRIBUTING.md#checking-translations`
const linkClass = 'text-(--accent) underline underline-offset-4 hover:opacity-80'
</script>

<template>
  <div class="max-w-3xl py-8">
    <h1 class="mb-4 text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.title') }}
    </h1>
    <p class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.intro') }}</p>

    <h2 class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.codeTitle') }}
    </h2>
    <i18n-t keypath="translations.codeBody" tag="p" class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">
      <template #link>
        <a :href="REPO_URL" target="_blank" rel="noopener noreferrer" :class="linkClass">GitHub</a>
      </template>
    </i18n-t>

    <h2 class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.draftTitle') }}
    </h2>
    <p class="mb-4 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.draftBody') }}</p>
    <p class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.draftBody2') }}</p>

    <section id="help" class="border-default bg-muted mt-10 rounded-lg border p-5">
      <h2 class="mb-2 text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
        {{ $t('translations.helpTitle') }}
      </h2>
      <p class="mb-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        {{ $t('translations.helpBody') }}
      </p>
      <div class="flex flex-wrap gap-2">
        <UButton :to="reviewLink" icon="i-lucide-badge-check" :label="$t('translations.reviewAction')" size="sm" />
        <UButton
          :to="guideUrl"
          target="_blank"
          icon="i-lucide-book-open"
          :label="$t('translations.guideAction')"
          color="neutral"
          variant="subtle"
          size="sm"
        />
      </div>
    </section>

    <h2 id="status" class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.statusTitle') }}
    </h2>
    <div class="border-default hidden rounded-lg border sm:block">
      <table class="w-full text-sm">
        <thead class="bg-muted text-start">
          <tr>
            <th scope="col" class="p-3 text-start font-medium">{{ $t('translations.language') }}</th>
            <th v-for="column in columns" :key="column.id" scope="col" class="p-3 text-start font-medium">
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-default divide-y">
          <tr
            v-for="row in rows"
            :key="row.code"
            :aria-current="row.code === current ? 'true' : undefined"
            :class="row.code === current ? 'bg-elevated' : ''"
          >
            <th scope="row" class="p-3 text-start font-medium">
              <span :lang="langAttr(row.code)">{{ row.name }}</span>
              <span class="text-muted ms-2 text-xs font-normal">{{ row.code }}</span>
            </th>
            <td v-for="column in columns" :key="column.id" class="p-3">
              <TranslationShare :share="row[column.id]" :original="row.original" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul class="border-default divide-default divide-y rounded-lg border sm:hidden">
      <li
        v-for="row in rows"
        :key="row.code"
        :aria-current="row.code === current ? 'true' : undefined"
        class="p-3"
        :class="row.code === current ? 'bg-elevated' : ''"
      >
        <p class="mb-2 text-sm font-medium">
          <span :lang="langAttr(row.code)">{{ row.name }}</span>
          <span class="text-muted ms-2 text-xs font-normal">{{ row.code }}</span>
        </p>
        <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm">
          <template v-for="column in columns" :key="column.id">
            <dt class="text-muted text-xs">{{ column.label }}</dt>
            <dd><TranslationShare :share="row[column.id]" :original="row.original" /></dd>
          </template>
        </dl>
      </li>
    </ul>

    <section id="credits" class="mt-10">
      <h2 class="mb-2 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
        {{ $t('translations.creditsTitle') }}
      </h2>
      <p class="mb-4 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.creditsBody') }}</p>
      <ul v-if="credits.length" class="grid gap-3 sm:grid-cols-2">
        <TranslationCredit v-for="person in credits" :key="person.github" :person="person" />
      </ul>
      <p v-else class="border-default text-muted rounded-lg border border-dashed p-4 text-sm">
        {{ $t('translations.creditsEmpty') }}
      </p>
    </section>
  </div>
</template>
