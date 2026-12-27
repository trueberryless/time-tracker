<script setup lang="ts">
import { useI18n } from 'vue-i18n'

definePageMeta({ centered: true })
const { t } = useI18n()
useHead(() => ({ title: `${t('login.title')} · Time Tracker` }))

const { markVisited } = useVisited()
const route = useRoute()
const user = useAuthUser()
const { online } = useSync()
const identifier = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

watchEffect(() => {
  if (user.value) navigateTo(isLocalPath(String(route.query.redirect ?? '')) ? String(route.query.redirect) : '/')
})

async function signIn() {
  const value = identifier.value.trim()
  if (!value) return

  loading.value = true
  error.value = null
  try {
    markVisited()
    await signInWithAtproto(value, { redirect: String(route.query.redirect ?? '/') })
  } catch {
    error.value = t('login.error')
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-sm space-y-6 py-12">
    <div class="space-y-2 text-center">
      <Logo :size="44" class="mx-auto" decorative />
      <h1 class="text-2xl font-bold tracking-tight">{{ $t('login.title') }}</h1>
      <p class="text-muted text-sm">{{ $t('login.subtitle') }}</p>
    </div>

    <form class="space-y-3" @submit.prevent="signIn">
      <UFormField :label="$t('login.handleLabel')" name="identifier">
        <UInput
          v-model="identifier"
          placeholder="alice.bsky.social"
          autocomplete="username"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          icon="i-lucide-at-sign"
          size="lg"
          class="w-full"
          :disabled="loading"
        />
      </UFormField>

      <UAlert
        v-if="!online"
        role="status"
        :description="$t('offline.signIn')"
        color="neutral"
        variant="subtle"
        icon="i-lucide-cloud-off"
      />

      <UAlert
        v-if="error"
        role="alert"
        :description="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
      />

      <UButton
        type="submit"
        :label="$t('common.continue')"
        size="lg"
        block
        :loading="loading"
        :disabled="!identifier.trim() || !online"
        trailing-icon="i-lucide-arrow-right"
      />
    </form>

    <i18n-t keypath="login.agree" tag="p" class="text-muted text-center text-xs">
      <template #terms>
        <NuxtLink to="/terms" class="hover:text-accent underline">{{ $t('login.terms') }}</NuxtLink>
      </template>
      <template #privacy>
        <NuxtLink to="/privacy" class="hover:text-accent underline">{{ $t('login.privacyPolicy') }}</NuxtLink>
      </template>
    </i18n-t>
  </div>
</template>
