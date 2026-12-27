<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { SessionDraft } from '~/composables/useEditor'
import { MAX_DESCRIPTION_LENGTH } from '~~/shared/atproto/lexicons'

const HOUR_MS = 60 * 60 * 1000

const { draft } = defineProps<{ draft: Partial<SessionDraft> }>()
const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const formId = useId()
const toast = useToast()
const { t } = useI18n()
const { user } = useTracker()
const { flows } = useOptions()

const { session } = draft
const end = session ? (session.end ?? new Date()) : (draft.end ?? new Date())
const start = session?.start ?? draft.start ?? new Date(end.getTime() - HOUR_MS)
const taskId = ref(draft.taskId)
const flow = ref<Flow>(session?.flow ?? 'good')
const description = ref(session?.description ?? '')
const times = reactive({
  date: toDateInput(start),
  end: toTimeInput(end),
  endDate: toDateInput(end),
  isRunning: Boolean(session && !session.end),
  start: toTimeInput(start),
})
const taskMissing = ref(false)
const timeError = ref<string>()

const tasks = computed(() =>
  (user.value ? getTrackableTasks(user.value) : []).map(({ project, task }) => ({
    description: project.name,
    label: task.name,
    value: task.id,
  })),
)

watch(
  () => times.date,
  (date, previous) => {
    if (times.endDate === previous) times.endDate = date
  },
)

async function save() {
  const result = parseSessionTimes({ ...times, original: session })
  taskMissing.value = !taskId.value
  timeError.value = 'error' in result ? result.error : undefined
  if (!taskId.value || 'error' in result) return

  emit('update:open', false)
  await saveSession(
    { ...result, description: description.value, flow: flow.value, id: session?.id ?? nextTid() },
    taskId.value,
  )
}

async function remove() {
  emit('update:open', false)
  await deleteSession(session!.id)
  toast.add({ icon: 'i-lucide-trash-2', title: t('sessions.deletedToast') })
}
</script>

<template>
  <UModal
    open
    :title="session ? $t('sessions.edit') : $t('sessions.new')"
    :description="$t('sessions.emptyBody')"
    :ui="{ description: 'sr-only', footer: 'justify-end' }"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <form :id="formId" class="space-y-4" data-draft novalidate @submit.prevent="save">
        <UFormField :label="$t('fields.task')" :error="taskMissing ? $t('sessions.taskRequired') : undefined" required>
          <USelectMenu
            v-model="taskId"
            :items="tasks"
            value-key="value"
            :placeholder="$t('sessions.selectTask')"
            class="w-full"
          />
        </UFormField>
        <div class="grid grid-cols-2 gap-4">
          <UFormField :label="$t('fields.date')">
            <UInput v-model="times.date" type="date" class="w-full" required />
          </UFormField>
          <UFormField :label="$t('fields.start')">
            <UInput v-model="times.start" type="time" class="w-full" required />
          </UFormField>
          <template v-if="!times.isRunning">
            <UFormField :label="$t('fields.endDate')">
              <UInput v-model="times.endDate" type="date" class="w-full" required />
            </UFormField>
            <UFormField :label="$t('fields.end')">
              <UInput v-model="times.end" type="time" class="w-full" required />
            </UFormField>
          </template>
        </div>
        <p v-if="timeError" class="text-error text-sm" role="alert">{{ $t(timeError) }}</p>
        <USwitch v-if="session && !session.end" v-model="times.isRunning" :label="$t('sessions.stillRunning')" />
        <UFormField :label="$t('fields.flow')">
          <USelect v-model="flow" :items="flows" class="w-full" />
        </UFormField>
        <UFormField :label="$t('fields.description')" :hint="$t('fields.optional')">
          <UTextarea v-model="description" class="w-full" autoresize :rows="2" :maxlength="MAX_DESCRIPTION_LENGTH" />
        </UFormField>
      </form>
    </template>
    <template #footer>
      <ConfirmPopover
        v-if="session"
        :title="$t('sessions.deleteConfirm')"
        :description="$t('sessions.deleteBody')"
        @confirm="remove"
      >
        <UButton class="me-auto" color="error" variant="ghost" :label="$t('common.delete')" />
      </ConfirmPopover>
      <UButton color="neutral" variant="ghost" :label="$t('common.cancel')" @click="emit('update:open', false)" />
      <UButton type="submit" :form="formId" :label="$t('common.save')" />
    </template>
  </UModal>
</template>
