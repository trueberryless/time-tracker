<script setup lang="ts">
const LABELS = {
  device: 'offline.deviceShort',
  failed: 'offline.failedShort',
  offline: 'offline.short',
  syncing: 'offline.syncing',
} as const
const DETAILS = {
  device: 'offline.device',
  failed: 'offline.retrying',
  offline: 'offline.message',
  syncing: 'offline.syncing',
} as const
const ICONS = {
  device: 'i-lucide-hard-drive',
  failed: 'i-lucide-cloud-alert',
  offline: 'i-lucide-cloud-off',
  syncing: 'i-lucide-refresh-cw',
} as const

const { status } = useSync()
const settled = refDebounced(status, 800)
const shown = computed(() => (settled.value === 'guest' || settled.value === 'saved' ? null : settled.value))

function retry(open: boolean) {
  if (open && shown.value === 'failed') void syncNow()
}
</script>

<template>
  <ClientOnly>
    <UPopover v-if="shown" :content="{ side: 'bottom', sideOffset: 6 }" @update:open="retry">
      <button
        type="button"
        class="text-muted hover:text-highlighted inline-flex size-8 shrink-0 items-center justify-center rounded-md"
        :class="{ 'text-warning': shown === 'failed' }"
        :aria-label="$t(LABELS[shown])"
      >
        <UIcon
          :name="ICONS[shown]"
          class="size-4"
          :class="{ 'motion-safe:animate-spin': shown === 'syncing' }"
          aria-hidden="true"
        />
      </button>
      <template #content>
        <p class="max-w-64 p-3 text-sm">{{ $t(DETAILS[shown]) }}</p>
      </template>
    </UPopover>
  </ClientOnly>
</template>
