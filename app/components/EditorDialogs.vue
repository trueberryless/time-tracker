<script setup lang="ts">
const { close, state } = useEditor()

function setOpen(open: boolean) {
  if (!open) close()
}
</script>

<template>
  <ProjectDialog
    v-if="state.kind === 'project'"
    :key="state.project?.id"
    :project="state.project"
    @update:open="setOpen"
  />
  <TaskDialog
    v-else-if="state.kind === 'task'"
    :key="state.task?.id"
    :project-id="state.projectId"
    :task="state.task"
    @update:open="setOpen"
  />
  <SessionDialog
    v-else-if="state.kind === 'session'"
    :key="state.draft.session?.id"
    :draft="state.draft"
    @update:open="setOpen"
  />
</template>
