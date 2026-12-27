<script setup lang="ts">
const { user } = useTracker()
const { save } = usePreferences()
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-automations">
      <h2 id="settings-automations" class="settings-heading">{{ $t('settings.automations') }}</h2>
      <ClientOnly>
        <div v-if="user" class="settings-group">
          <SettingsRow
            v-for="key in AUTOMATIONS"
            :key="key"
            :model-value="user.settings.automation[key]"
            :title="$t(`settings.automation.${key}.title`)"
            :description="$t(`settings.automation.${key}.body`)"
            @update:model-value="save({ [key]: $event })"
          />
        </div>
        <template #fallback>
          <div class="settings-group settings-group-skeleton" style="--rows: 7" aria-hidden="true" />
        </template>
      </ClientOnly>
    </section>
  </div>
</template>
