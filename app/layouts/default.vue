<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const centered = computed(() => route.meta.centered === true)
const main = useTemplateRef<HTMLElement>('main')
const toast = useToast()
const { t } = useI18n()
const { isTestMode, user } = useTracker()
const storeError = useStoreError()

useStoppedTimerNotice()

const hasTimer = computed(() => Boolean(user.value && getTrackableTasks(user.value).length > 0))

function skipToContent(event: MouseEvent) {
  event.preventDefault()
  main.value?.focus()
  main.value?.scrollIntoView({ block: 'start' })
}

watch(storeError, (failed) => {
  if (failed) toast.add({ color: 'error', icon: 'i-lucide-hard-drive', id: 'store', title: t('offline.saveFailed') })
})

onMounted(() => {
  if (readSessionValue(DATA_DELETED_KEY) !== '1') return
  removeSessionValue(DATA_DELETED_KEY)
  toast.add({
    color: 'success',
    description: t('settings.deleteAllDoneBody'),
    duration: 10_000,
    icon: 'i-lucide-circle-check',
    title: t('settings.deleteAllDone'),
  })
})
</script>

<template>
  <div
    class="bg-default isolate flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    :class="{ 'has-timer': hasTimer }"
  >
    <a href="#main-content" class="skip-link" @click="skipToContent">{{ $t('a11y.skipToContent') }}</a>
    <AppHeader />
    <InstallBanner />
    <TranslationBanner />
    <ClientOnly><TestModeBanner v-if="isTestMode" /></ClientOnly>

    <main
      id="main-content"
      ref="main"
      tabindex="-1"
      class="page-main flex flex-1 flex-col px-(--page-pad) pt-6 focus:outline-none"
    >
      <div class="page-content page-gutter" :class="{ 'my-auto': centered }">
        <slot />
      </div>
    </main>

    <AppFooter />
    <TimerBar docked class="lg:hidden" />
    <AppBottomNav />
    <ClientOnly>
      <TaskSwitcher />
      <EditorDialogs />
      <KeyboardShortcuts />
    </ClientOnly>
  </div>
</template>
