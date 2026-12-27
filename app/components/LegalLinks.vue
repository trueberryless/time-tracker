<script setup lang="ts">
import { REPO_URL } from '~~/shared/translations'

const { footer = false } = defineProps<{ footer?: boolean }>()
const secondary = computed(() => (footer ? 'max-lg:hidden' : ''))
</script>

<template>
  <nav
    class="text-muted flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm"
    :aria-label="$t('footer.legal')"
  >
    <NuxtLink to="/terms" class="hover:text-accent">{{ $t('footer.terms') }}</NuxtLink>
    <NuxtLink to="/privacy" class="hover:text-accent">{{ $t('footer.privacy') }}</NuxtLink>
    <NuxtLink to="/translations" class="hover:text-accent">{{ $t('footer.translations') }}</NuxtLink>
    <a :href="REPO_URL" target="_blank" rel="noopener noreferrer" class="hover:text-accent">
      {{ $t('footer.source') }}
    </a>
    <a
      :href="`${REPO_URL}/issues/new/choose`"
      target="_blank"
      rel="noopener noreferrer"
      class="hover:text-accent"
      :class="secondary"
    >
      {{ $t('footer.issue') }}
    </a>
    <a
      href="https://atproto.com"
      target="_blank"
      rel="noopener noreferrer"
      class="hover:text-accent"
      :class="secondary"
    >
      {{ $t('footer.builtOn') }}
    </a>
    <a href="https://www.netlify.com" target="_blank" rel="noopener noreferrer" class="hover:text-accent">
      {{ $t('footer.hostedOn') }}
    </a>
  </nav>
</template>
