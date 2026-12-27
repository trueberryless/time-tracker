<script setup lang="ts" generic="T extends { id: string; name: string }">
import { useI18n } from 'vue-i18n'

const {
  disabled = false,
  items,
  onMove,
} = defineProps<{
  disabled?: boolean
  items: T[]
  onMove: (id: string, index: number) => Promise<void>
}>()
defineSlots<{
  default: (props: {
    item: T
    moveItems: { disabled: boolean; icon: string; label: string; onSelect: () => void }[]
  }) => unknown
}>()

const { t } = useI18n()
const announcement = ref('')
const { cancelDrag, dragged, endDrag, handleKey, move, moveDrag, shownIds, startDrag } = useReorder({
  ids: () => items.map((item) => item.id),
  onMove: async (id, index) => {
    await onMove(id, index)
    const name = items.find((item) => item.id === id)?.name ?? ''
    announcement.value = t('tasks.moved', { name, position: index + 1 })
  },
})
const shown = computed(() => shownIds.value.flatMap((id) => items.find((item) => item.id === id) ?? []))

function getMoveItems(id: string) {
  const index = items.findIndex((item) => item.id === id)
  return [
    {
      disabled: index === 0,
      icon: 'i-lucide-arrow-up',
      label: t('tasks.moveUp'),
      onSelect: () => void move(id, index - 1),
    },
    {
      disabled: index === items.length - 1,
      icon: 'i-lucide-arrow-down',
      label: t('tasks.moveDown'),
      onSelect: () => void move(id, index + 1),
    },
  ]
}
</script>

<template>
  <div>
    <ul ref="list" class="divide-default divide-y" role="list">
      <li v-for="item in shown" :key="item.id" class="work-row" :class="{ 'work-row-lifted': dragged === item.id }">
        <button
          v-if="!disabled && items.length > 1"
          type="button"
          class="drag-handle"
          :aria-label="$t('tasks.drag', { name: item.name })"
          @pointerdown="startDrag($event, item.id)"
          @pointermove="moveDrag"
          @pointerup="endDrag"
          @pointercancel="cancelDrag"
          @keydown="handleKey($event, item.id)"
        >
          <UIcon name="i-lucide-grip-vertical" class="size-4" aria-hidden="true" />
        </button>
        <slot :item="item" :move-items="disabled ? [] : getMoveItems(item.id)" />
      </li>
    </ul>
    <p class="sr-only" role="status">{{ announcement }}</p>
  </div>
</template>
