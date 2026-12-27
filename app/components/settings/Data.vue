<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const toast = useToast()
const loggedIn = useIsLoggedIn()
const { user } = useTracker()
const { save } = usePreferences()
const { exportJson } = useBackup()
const { relative } = useFormat()
const { deleteAll, running: deleting } = useDeleteAllData()
const { available: installAvailable, installed } = useInstallApp()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const importFile = shallowRef<File | null>(null)

const reminders = computed(() => EXPORT_REMINDERS.map((value) => ({ label: t(`settings.reminders.${value}`), value })))
const lastExport = computed(() => {
  const when = user.value?.settings.lastExported
  return t('settings.lastExport', { when: when ? relative(when) : t('settings.never') })
})

function chooseFile(event: Event) {
  const input = event.target as HTMLInputElement
  importFile.value = input.files?.[0] ?? null
  input.value = ''
}

async function removeProjects() {
  await deleteAllProjects()
  toast.add({ icon: 'i-lucide-trash-2', title: t('settings.deleteProjectsDone') })
}

async function removeEverything() {
  try {
    await deleteAll()
    if (!loggedIn.value) toast.add({ icon: 'i-lucide-trash-2', title: t('settings.deleteAllDone') })
  } catch (error) {
    toast.add({ color: 'error', description: String(error), title: t('settings.deleteAllError') })
  }
}
</script>

<template>
  <div class="settings-panel">
    <ClientOnly>
      <section v-if="installAvailable && !installed" class="settings-section" aria-labelledby="settings-install">
        <h2 id="settings-install" class="settings-heading">{{ $t('install.section') }}</h2>
        <div class="settings-group">
          <SettingsRow :title="$t('install.title')" :description="$t('install.body')"><InstallAppButton /></SettingsRow>
        </div>
      </section>
    </ClientOnly>

    <section class="settings-section" aria-labelledby="settings-transfer">
      <h2 id="settings-transfer" class="settings-heading">{{ $t('settings.transfer') }}</h2>
      <ClientOnly>
        <div v-if="user" class="settings-group">
          <SettingsRow :title="$t('settings.exportJson')" :description="`${$t('settings.exportHint')} ${lastExport}.`">
            <UButton
              icon="i-lucide-download"
              color="neutral"
              variant="subtle"
              :label="$t('settings.exportJson')"
              @click="exportJson"
            />
          </SettingsRow>
          <SettingsRow :title="$t('settings.reminder')">
            <USelect
              :model-value="user.settings.exportReminder"
              :items="reminders"
              :aria-label="$t('settings.reminder')"
              class="w-36"
              @update:model-value="save({ exportReminder: $event as ExportReminder })"
            />
          </SettingsRow>
          <SettingsRow :title="$t('settings.importTitle')" :description="$t('settings.importHint')">
            <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="chooseFile" />
            <UButton
              icon="i-lucide-upload"
              color="neutral"
              variant="subtle"
              :label="$t('settings.importChoose')"
              @click="fileInput?.click()"
            />
          </SettingsRow>
          <SettingsRow
            :model-value="user.settings.recordVisits"
            :title="$t('settings.visits')"
            :description="$t('settings.visitsHint')"
            @update:model-value="save({ recordVisits: $event })"
          />
        </div>
        <ImportDialog v-model:file="importFile" />
        <template #fallback>
          <div class="settings-group settings-group-skeleton" style="--rows: 4" aria-hidden="true" />
        </template>
      </ClientOnly>
    </section>

    <section class="settings-section" aria-labelledby="settings-danger">
      <h2 id="settings-danger" class="settings-heading">{{ $t('settings.dangerZone') }}</h2>
      <ClientOnly>
        <div class="settings-group settings-group-danger" :data-working="deleting ? '' : undefined">
          <SettingsRow :title="$t('settings.deleteProjectsTitle')" :description="$t('settings.deleteProjectsBody')">
            <ConfirmPopover
              :title="$t('settings.deleteProjectsConfirm')"
              :description="$t('settings.deleteAllConfirmBody')"
              @confirm="removeProjects"
            >
              <UButton color="error" variant="subtle" icon="i-lucide-folder-x" :label="$t('common.delete')" />
            </ConfirmPopover>
          </SettingsRow>
          <SettingsRow
            :title="$t('settings.deleteTitle')"
            :description="loggedIn ? $t('settings.deleteAllBody') : $t('settings.deleteLocalBody')"
          >
            <ConfirmPopover
              :title="loggedIn ? $t('settings.deleteAllConfirm') : $t('settings.deleteLocalConfirm')"
              :description="$t('settings.deleteAllConfirmBody')"
              :confirm-label="loggedIn ? $t('settings.deleteAll') : $t('settings.deleteLocal')"
              @confirm="removeEverything"
            >
              <UButton
                color="error"
                variant="subtle"
                icon="i-lucide-trash-2"
                :loading="deleting"
                :label="loggedIn ? $t('settings.deleteAll') : $t('settings.deleteLocal')"
              />
            </ConfirmPopover>
          </SettingsRow>
        </div>
        <template #fallback>
          <div class="settings-group settings-group-skeleton" style="--rows: 2" aria-hidden="true" />
        </template>
      </ClientOnly>
    </section>
  </div>
</template>
