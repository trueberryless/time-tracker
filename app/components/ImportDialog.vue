<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { ImportMode } from '~/utils/backup'

const file = defineModel<File | null>('file', { required: true })
const { t } = useI18n()
const toast = useToast()
const { importJson } = useBackup()
const counts = ref<Record<'projects' | 'sessions' | 'tasks', number> | null>(null)
const isInvalid = ref(false)

watch(file, async (value) => {
  counts.value = null
  isInvalid.value = false
  if (!value) return
  const parsed = parseBackup(await value.text())
  isInvalid.value = !parsed
  if (!parsed) return
  counts.value = {
    projects: Object.keys(parsed.project).length,
    sessions: Object.keys(parsed.session).length,
    tasks: Object.keys(parsed.task).length,
  }
})

async function run(mode: ImportMode) {
  const chosen = file.value
  file.value = null
  if (!chosen) return
  await importJson(chosen, mode)
  toast.add({ color: 'success', icon: 'i-lucide-circle-check', title: t('settings.importDone') })
}
</script>

<template>
  <UModal
    :open="file !== null"
    :title="$t('settings.importConfirm', { file: file?.name ?? '' })"
    :description="
      isInvalid ? $t('settings.importError') : counts ? $t('settings.importCounts', counts) : $t('common.loading')
    "
    :ui="{ footer: 'justify-end flex-wrap' }"
    @update:open="file = null"
  >
    <template v-if="counts" #body>
      <p class="text-muted text-sm">{{ $t('settings.importReplaceHint') }}</p>
    </template>
    <template #footer>
      <UButton color="neutral" variant="ghost" :label="$t('common.cancel')" @click="file = null" />
      <template v-if="counts">
        <UButton color="error" variant="subtle" :label="$t('settings.importReplace')" @click="run('replace')" />
        <UButton :label="$t('settings.importMerge')" @click="run('merge')" />
      </template>
    </template>
  </UModal>
</template>
