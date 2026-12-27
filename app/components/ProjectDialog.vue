<script setup lang="ts">
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '~~/shared/atproto/lexicons'

const { project } = defineProps<{ project?: Project }>()
const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const formId = useId()
const { priorities, projectStatuses } = useOptions()
const draft = reactive({ description: '', ...(project ?? createProject()) })
const nameMissing = ref(false)

async function save() {
  nameMissing.value = !draft.name.trim()
  if (nameMissing.value) return

  emit('update:open', false)
  if (project) {
    await updateProject(draft)
    return
  }
  await addProject(draft)
  await navigateTo(`/projects/${draft.id}`)
}
</script>

<template>
  <UModal
    open
    :title="project ? $t('projects.edit') : $t('projects.new')"
    :description="$t('projects.emptyBody')"
    :ui="{ description: 'sr-only', footer: 'justify-end' }"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <form :id="formId" class="space-y-4" data-draft novalidate @submit.prevent="save">
        <UFormField :label="$t('fields.name')" :error="nameMissing ? $t('tasks.nameRequired') : undefined" required>
          <UInput v-model="draft.name" class="w-full" autofocus :maxlength="MAX_NAME_LENGTH" />
        </UFormField>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField :label="$t('fields.status')">
            <USelect v-model="draft.status" :items="projectStatuses" class="w-full" />
          </UFormField>
          <UFormField :label="$t('fields.priority')">
            <USelect v-model="draft.priority" :items="priorities" class="w-full" />
          </UFormField>
        </div>
        <UFormField :label="$t('fields.description')" :hint="$t('fields.optional')">
          <UTextarea
            v-model="draft.description"
            class="w-full"
            autoresize
            :rows="3"
            :maxlength="MAX_DESCRIPTION_LENGTH"
          />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <UButton color="neutral" variant="ghost" :label="$t('common.cancel')" @click="emit('update:open', false)" />
      <UButton type="submit" :form="formId" :label="$t('common.save')" />
    </template>
  </UModal>
</template>
