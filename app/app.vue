<script setup lang="ts">
const { restoreAccent, setAccent } = useAccent()
const { applyLocale, current, dir } = useLocale()
const { preferences } = usePreferences()

onMounted(restoreAccent)

watch(
  () => preferences.value.accent,
  (accent) => {
    if (accent) setAccent(accent)
  },
)
watch(
  () => preferences.value.locale,
  (locale) => {
    if (locale && locale !== current.value) void applyLocale(locale)
  },
)

useHead({ htmlAttrs: { dir, lang: current } })
</script>

<template>
  <UApp
    :toaster="{
      ui: { viewport: 'max-lg:bottom-[calc(var(--bottom-nav-height)+var(--timer-height)+1rem)]' },
    }"
  >
    <NuxtPwaManifest />
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
