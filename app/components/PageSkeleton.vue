<template>
  <div class="space-y-6" aria-busy="true">
    <span class="sr-only" role="status">{{ $t('common.loading') }}</span>
    <USkeleton class="h-8 w-48" />
    <USkeleton class="h-44 w-full rounded-lg lg:h-24" />
    <USkeleton class="h-80 w-full rounded-lg" />
  </div>
</template>
