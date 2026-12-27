<script setup lang="ts">
const model = defineModel<boolean>()
const {
  description,
  disabled = false,
  title,
} = defineProps<{
  description?: string
  disabled?: boolean
  title?: string
}>()
const slots = useSlots()
const id = useId()
</script>

<template>
  <div class="settings-row">
    <div class="min-w-0 flex-1">
      <label v-if="!slots.default" :for="id" class="font-medium">{{ title }}</label>
      <p v-else-if="title" class="font-medium">{{ title }}</p>
      <p v-if="description" :id="`${id}-description`" class="text-muted text-sm text-pretty">{{ description }}</p>
      <slot name="description" />
    </div>
    <div class="settings-row-control">
      <slot>
        <USwitch
          :id="id"
          v-model="model"
          :disabled="disabled"
          :aria-describedby="description ? `${id}-description` : undefined"
        />
      </slot>
    </div>
  </div>
</template>
