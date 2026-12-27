<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { MAX_USERNAME_LENGTH } from '~~/shared/atproto/lexicons'

const { t } = useI18n()
const toast = useToast()
const { user } = useTracker()
const { preferences, save } = usePreferences()
const shortcutsEnabled = useShortcutsEnabled()
const shortcutHelp = useShortcutHelp()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')

async function choosePicture(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await save({ picture: await resizeImageToDataUrl(file) })
  } catch {
    toast.add({ color: 'error', icon: 'i-lucide-image-off', title: t('settings.pictureError') })
  }
}
</script>

<template>
  <div class="settings-panel">
    <SettingsAccount />

    <section class="settings-section" aria-labelledby="settings-profile">
      <h2 id="settings-profile" class="settings-heading">{{ $t('settings.profile') }}</h2>
      <ClientOnly>
        <div v-if="user" class="settings-group">
          <SettingsRow :title="$t('settings.username')" :description="$t('settings.usernameHint')">
            <UInput
              :model-value="preferences.username ?? ''"
              :placeholder="user.username"
              :aria-label="$t('settings.username')"
              :maxlength="MAX_USERNAME_LENGTH"
              autocomplete="nickname"
              class="w-44"
              @change="save({ username: ($event.target as HTMLInputElement).value.trim() || undefined })"
            />
          </SettingsRow>
          <SettingsRow :title="$t('settings.picture')" :description="$t('settings.pictureHint')">
            <div class="flex items-center gap-2">
              <UAvatar :src="user.profilePicture ?? undefined" :alt="user.username" icon="i-lucide-user" size="lg" />
              <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="choosePicture" />
              <UButton
                color="neutral"
                variant="subtle"
                icon="i-lucide-image-up"
                :aria-label="$t('settings.pictureChoose')"
                @click="fileInput?.click()"
              />
              <UButton
                v-if="user.profilePicture"
                color="neutral"
                variant="ghost"
                icon="i-lucide-x"
                :aria-label="$t('settings.pictureRemove')"
                @click="save({ picture: undefined })"
              />
            </div>
          </SettingsRow>
        </div>
        <template #fallback>
          <div class="settings-group settings-group-skeleton" style="--rows: 2" aria-hidden="true" />
        </template>
      </ClientOnly>
    </section>

    <section class="settings-section" aria-labelledby="settings-language">
      <h2 id="settings-language" class="settings-heading">{{ $t('settings.language') }}</h2>
      <div class="settings-group">
        <SettingsRow>
          <template #description>
            <p class="text-muted text-sm text-pretty">
              {{ $t('settings.languageHint') }}
              <NuxtLink to="/translations" class="text-(--accent) underline underline-offset-4 hover:opacity-80">
                {{ $t('translations.settingsLink') }}
              </NuxtLink>
            </p>
          </template>
          <LocaleSwitcher />
        </SettingsRow>
      </div>
    </section>

    <section class="settings-section settings-keyboard" aria-labelledby="settings-keyboard">
      <h2 id="settings-keyboard" class="settings-heading">{{ $t('settings.keyboard') }}<DeviceOnly /></h2>
      <div class="settings-group">
        <SettingsRow
          v-model="shortcutsEnabled"
          :title="$t('shortcuts.singleKey')"
          :description="$t('shortcuts.singleKeyHint')"
        />
        <SettingsRow :title="$t('shortcuts.title')" :description="$t('shortcuts.description')">
          <UButton
            icon="i-lucide-keyboard"
            color="neutral"
            variant="subtle"
            :label="$t('settings.showShortcuts')"
            @click="shortcutHelp = true"
          />
        </SettingsRow>
      </div>
    </section>
  </div>
</template>
