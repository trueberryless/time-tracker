<script setup lang="ts">
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '~~/shared/atproto/lexicons'

const { projectId, task } = defineProps<{ projectId?: string; task?: Task }>()
const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const formId = useId()
const { user } = useTracker()
const { priorities, taskStatuses } = useOptions()
const projects = computed(() =>
  (user.value?.projects ?? [])
    .filter((project) => !project.archivedAt)
    .map(({ id, name }) => ({ label: name, value: id })),
)
const draft = reactive({ description: '', ...(task ?? createTask()) })
const selectedProject = ref(projectId ?? (projects.value.length === 1 ? projects.value[0]!.value : undefined))
const nameMissing = ref(false)
const projectMissing = ref(false)

async function save() {
  nameMissing.value = !draft.name.trim()
  projectMissing.value = !task && !selectedProject.value
  if (nameMissing.value || projectMissing.value) return

  emit('update:open', false)
  if (task) await updateTask(draft)
  else await addTask(selectedProject.value!, draft)
}
</script>

<template>
  <UModal
    open
    :title="task ? $t('tasks.edit') : $t('tasks.new')"
    :description="$t('tasks.emptyBody')"
    :ui="{ description: 'sr-only', footer: 'justify-end' }"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <form :id="formId" class="space-y-4" data-draft novalidate @submit.prevent="save">
        <UFormField :label="$t('fields.name')" :error="nameMissing ? $t('tasks.nameRequired') : undefined" required>
          <UInput v-model="draft.name" class="w-full" autofocus :maxlength="MAX_NAME_LENGTH" />
        </UFormField>
        <UFormField
          v-if="!task"
          :label="$t('fields.project')"
          :error="projectMissing ? $t('tasks.projectRequired') : undefined"
          required
        >
          <USelectMenu
            v-model="selectedProject"
            :items="projects"
            value-key="value"
            :placeholder="$t('tasks.selectProject')"
            class="w-full"
          />
        </UFormField>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField :label="$t('fields.status')">
            <USelect v-model="draft.status" :items="taskStatuses" class="w-full" />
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
