<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { TranslationCredit } from '~/utils/translations'

const props = defineProps<{ person: TranslationCredit }>()
const { te, t } = useI18n()

const displayName = computed(() => creditName(props.person))

function languageName(code: string): string {
  return LOCALES.find((l) => l.code === code)?.name ?? (te(`languages.${code}`) ? t(`languages.${code}`) : code)
}
</script>

<template>
  <li class="border-default rounded-lg border p-4">
    <div class="flex items-center gap-3">
      <UAvatar
        :src="`https://github.com/${person.github}.png?size=96`"
        :alt="displayName ?? person.github"
        loading="lazy"
        size="lg"
      />
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold text-neutral-900 dark:text-white">
          {{ displayName ?? `@${person.github}` }}
        </p>
        <a
          v-if="displayName"
          :href="`https://github.com/${person.github}`"
          target="_blank"
          rel="noopener noreferrer"
          class="text-muted block truncate text-sm hover:underline"
          >@{{ person.github }}</a
        >
      </div>
      <a
        v-if="person.did"
        :href="`https://bsky.app/profile/${person.did}`"
        target="_blank"
        rel="noopener noreferrer"
        class="text-muted hover:text-highlighted -me-2 grid size-8 shrink-0 place-items-center rounded-md transition-colors"
        :aria-label="$t('translations.onBluesky', { name: displayName ?? person.github })"
        :title="$t('translations.onBluesky', { name: displayName ?? person.github })"
      >
        <UIcon name="i-time-tracker-bluesky" class="size-4" aria-hidden="true" />
      </a>
    </div>
    <ul class="mt-4 space-y-3">
      <li v-for="language in person.languages" :key="language.code">
        <p class="text-sm">
          <span :lang="langAttr(language.code)" class="font-medium">{{ languageName(language.code) }}</span>
          <span class="text-muted">
            ·
            {{ language.fluency === 'native' ? $t('translations.review.native') : $t('translations.fluentSpeaker') }}
          </span>
        </p>
      </li>
    </ul>
  </li>
</template>
