<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const toast = useToast()
const loggedIn = useIsLoggedIn()
const user = useAuthUser()
const access = useVaultAccess()
const { online, status, target } = useSync()
const { supported } = useSpacesSupport()
const switching = ref(false)

const account = computed(() => (user.value?.handle ? `@${user.value.handle}` : (user.value?.did ?? '')))
const canForget = computed(() => status.value === 'saved')
const isMissingAccess = computed(() => supported.value === true && access.value === 'missing')
const storage = computed(() => {
  if (target.value === 'vault') return t('settings.storageVault')
  if (target.value === 'public') return t('settings.storagePublic')
  return isMissingAccess.value ? t('settings.storageMissing') : t('settings.storageDevice')
})

async function storePublicly() {
  switching.value = true
  await enablePublicStorage()
  switching.value = false
}

async function stopStoringPublicly() {
  switching.value = true
  try {
    await disablePublicStorage()
    toast.add({ color: 'success', icon: 'i-lucide-circle-check', title: t('settings.publicStopped') })
  } catch {
    toast.add({ color: 'error', icon: 'i-lucide-triangle-alert', title: t('settings.publicError') })
  } finally {
    switching.value = false
  }
}
</script>

<template>
  <section class="settings-section" aria-labelledby="settings-account">
    <h2 id="settings-account" class="settings-heading">{{ $t('settings.account') }}</h2>
    <ClientOnly>
      <div v-if="loggedIn" class="settings-group" :data-working="switching ? '' : undefined">
        <SettingsRow :title="$t('settings.signedInAs', { handle: account })">
          <UButton
            color="neutral"
            variant="subtle"
            icon="i-lucide-log-out"
            :label="$t('common.signOut')"
            @click="signOut()"
          />
        </SettingsRow>
        <SettingsRow v-if="supported !== null" :title="$t('settings.storage')" :description="storage">
          <UButton
            v-if="isMissingAccess"
            icon="i-lucide-lock"
            :disabled="!online"
            :label="$t('notifications.vaultAction')"
            @click="requestVaultAccess()"
          />
          <ConfirmPopover
            v-else-if="target === 'public'"
            :title="$t('settings.publicStopConfirm')"
            :description="$t('settings.publicStopBody')"
            :confirm-label="$t('settings.publicStop')"
            @confirm="stopStoringPublicly"
          >
            <UButton
              color="neutral"
              variant="subtle"
              :loading="switching"
              :disabled="!online"
              :label="$t('settings.publicStop')"
            />
          </ConfirmPopover>
          <span v-else />
        </SettingsRow>
        <SettingsRow
          v-if="supported === false && target === 'device'"
          :title="$t('settings.publicTitle')"
          :description="$t('settings.publicHint')"
        >
          <ConfirmPopover
            :title="$t('settings.publicConfirm')"
            :description="$t('settings.publicConfirmBody')"
            :confirm-label="$t('settings.publicAction')"
            @confirm="storePublicly"
          >
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-globe"
              :loading="switching"
              :disabled="!online"
              :label="$t('settings.publicAction')"
            />
          </ConfirmPopover>
        </SettingsRow>
        <SettingsRow
          v-if="canForget"
          :title="$t('settings.signOutRemove')"
          :description="$t('settings.signOutRemoveBody')"
        >
          <ConfirmPopover
            :title="$t('settings.signOutRemove')"
            :description="$t('settings.signOutRemoveBody')"
            :confirm-label="$t('common.signOut')"
            @confirm="signOut({ removeDeviceData: true })"
          >
            <UButton color="neutral" variant="subtle" icon="i-lucide-monitor-x" :label="$t('common.signOut')" />
          </ConfirmPopover>
        </SettingsRow>
      </div>
      <UAlert
        v-else
        color="neutral"
        variant="subtle"
        icon="i-lucide-hard-drive"
        :title="$t('settings.guestTitle')"
        :description="$t('settings.guestBody')"
      >
        <template #actions><UButton to="/login" size="sm" :label="$t('common.signIn')" /></template>
      </UAlert>
      <template #fallback>
        <div class="settings-group settings-group-skeleton" aria-hidden="true" />
      </template>
    </ClientOnly>
  </section>
</template>
