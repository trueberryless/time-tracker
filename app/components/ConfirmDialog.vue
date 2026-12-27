<script setup lang="ts">
const {
  color = 'error',
  confirmLabel,
  description,
  title,
} = defineProps<{
  color?: 'error' | 'primary'
  confirmLabel: string
  description: string
  title: string
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ confirm: [] }>()
</script>

<template>
  <UModal v-model:open="open" :title="title" :description="description" :ui="{ footer: 'justify-end' }">
    <template #footer>
      <UButton color="neutral" variant="ghost" :label="$t('common.cancel')" @click="open = false" />
      <UButton :color="color" :label="confirmLabel" @click="emit('confirm')" />
    </template>
  </UModal>
</template>
