<script setup lang="ts">
const { accent, setAccent } = useAccent()
const { save } = usePreferences()

const accentModel = computed({
  get: () => accent.value,
  set: (value: string) => {
    setAccent(value)
    void save({ accent: value })
  },
})
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-theme">
      <h2 id="settings-theme" class="settings-heading">{{ $t('settings.theme') }}<DeviceOnly /></h2>
      <ClientOnly>
        <ThemePicker aria-labelledby="settings-theme" />
        <template #fallback><USkeleton class="h-10 w-full sm:max-w-sm" /></template>
      </ClientOnly>
    </section>

    <section class="settings-section" aria-labelledby="settings-accent">
      <div class="space-y-1">
        <h2 id="settings-accent" class="settings-heading">{{ $t('settings.accentColor') }}</h2>
        <p class="text-muted text-sm text-pretty">{{ $t('settings.accentHint') }}</p>
      </div>
      <AccentPicker v-model="accentModel" role="group" aria-labelledby="settings-accent" />
    </section>
  </div>
</template>
