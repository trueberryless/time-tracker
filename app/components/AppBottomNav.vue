<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <nav
    data-bottom-nav
    class="border-default fixed inset-x-0 bottom-0 z-40 border-t bg-(--ui-bg)/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur md:hidden"
    :aria-label="$t('a11y.mainNav')"
  >
    <ul class="mx-auto flex h-14 max-w-lg items-stretch justify-around">
      <li v-for="item in NAV_ITEMS" :key="item.to" class="min-w-0 flex-1">
        <NuxtLink
          :to="item.to"
          class="flex h-full flex-col items-center justify-center gap-1 text-xs transition-colors"
          :class="isNavActive(item.to, route.path) ? 'text-accent' : 'text-muted'"
          :aria-current="isNavActive(item.to, route.path) ? 'page' : undefined"
        >
          <UIcon :name="item.icon" class="size-5" aria-hidden="true" />
          <span class="max-w-full truncate">{{ $t(item.label) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
