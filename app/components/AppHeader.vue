<script setup lang="ts">
const route = useRoute()
const isLoggedIn = useIsLoggedIn()
</script>

<template>
  <header class="border-default sticky top-0 z-40 border-b bg-(--ui-bg)/80 pt-[env(safe-area-inset-top)] backdrop-blur">
    <div class="bar-width flex h-14 items-center gap-2">
      <NuxtLink to="/" class="brand flex shrink-0 items-center rounded-md font-semibold tracking-tight">
        <Logo :size="26" decorative />
        <span class="whitespace-nowrap">Time Tracker</span>
      </NuxtLink>

      <nav class="ms-3 hidden items-center gap-1 md:flex" :aria-label="$t('a11y.mainNav')">
        <UButton
          v-for="item in NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          :label="$t(item.label)"
          size="sm"
          color="neutral"
          :variant="isNavActive(item.to, route.path) ? 'soft' : 'ghost'"
          :aria-current="isNavActive(item.to, route.path) ? 'page' : undefined"
        />
      </nav>

      <div class="flex-1" />

      <TimerBar class="hidden lg:flex" />
      <ConnectionStatus />
      <UButton
        v-if="!isLoggedIn"
        to="/login"
        :label="$t('common.signIn')"
        icon="i-lucide-log-in"
        size="sm"
        color="neutral"
        :variant="route.path === '/login' ? 'soft' : 'ghost'"
        :aria-current="route.path === '/login' ? 'page' : undefined"
        :ui="{ label: 'max-xl:sr-only' }"
      />
      <UButton
        to="/settings"
        icon="i-lucide-settings"
        size="sm"
        color="neutral"
        :variant="route.path.startsWith('/settings') ? 'soft' : 'ghost'"
        :aria-label="$t('nav.settings')"
        :aria-current="route.path.startsWith('/settings') ? 'page' : undefined"
      />
      <ThemeToggle />
    </div>
  </header>
</template>
