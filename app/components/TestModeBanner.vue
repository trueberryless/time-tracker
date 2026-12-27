<script setup lang="ts">
async function leave() {
  await exitTestMode()
  await navigateTo('/')
}
</script>

<template>
  <section class="border-default bg-muted border-b py-2" :aria-label="$t('testMode.title')">
    <div class="bar-width flex items-center gap-3">
      <UIcon name="i-lucide-flask-conical" class="text-muted size-4 shrink-0" aria-hidden="true" />
      <p class="min-w-0 flex-1 text-sm">
        <span class="font-medium">{{ $t('testMode.title') }}.</span>
        <span class="text-muted ms-1 max-sm:sr-only">{{ $t('testMode.body') }}</span>
      </p>
      <UButton size="sm" color="neutral" variant="subtle" :label="$t('testMode.exit')" @click="leave" />
    </div>
  </section>
</template>
