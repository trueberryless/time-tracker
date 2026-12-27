<script setup lang="ts">
const loggedIn = useIsLoggedIn()
const { target } = useSync()
const syncs = computed(() => loggedIn.value && (target.value === 'vault' || target.value === 'public'))
</script>

<template>
  <ClientOnly>
    <span v-if="syncs" class="device-only">
      <UIcon name="i-lucide-monitor-smartphone" class="size-3.5 shrink-0" aria-hidden="true" />
      {{ $t('settings.thisDevice') }}
    </span>
  </ClientOnly>
</template>
