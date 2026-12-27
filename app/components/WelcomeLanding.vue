<script setup lang="ts">
const { markVisited } = useVisited()
const { openProject } = useEditor()
const loading = ref(false)

const features = [
  { icon: 'i-lucide-timer', id: 'f1' },
  { icon: 'i-lucide-calendar-days', id: 'f2' },
  { icon: 'i-lucide-lock', id: 'f3' },
  { icon: 'i-lucide-wifi-off', id: 'f4' },
] as const

function begin() {
  markVisited()
  openProject()
}

async function showExample() {
  loading.value = true
  await startTestMode()
  markVisited()
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-16 py-6 sm:py-12">
    <section class="space-y-6 text-center">
      <Logo :size="64" class="mx-auto" decorative />
      <h1 class="text-highlighted text-4xl font-bold tracking-tight text-balance sm:text-5xl">
        {{ $t('welcome.tagline') }}
      </h1>
      <p class="text-muted mx-auto max-w-xl text-lg text-balance">{{ $t('welcome.subtitle') }}</p>
      <div class="flex flex-col items-center gap-3">
        <div class="flex flex-wrap justify-center gap-3">
          <UButton size="xl" :label="$t('welcome.open')" @click="begin" />
          <UButton
            size="xl"
            color="neutral"
            variant="outline"
            :loading="loading"
            :label="$t('welcome.example')"
            @click="showExample"
          />
        </div>
        <p class="text-muted text-sm">{{ $t('welcome.noAccount') }}</p>
      </div>
    </section>

    <section :aria-label="$t('welcome.how')">
      <ul class="border-default grid gap-x-10 border-t pt-4 sm:grid-cols-2" role="list">
        <li v-for="feature in features" :key="feature.id" class="flex gap-4 py-4">
          <UIcon :name="feature.icon" class="text-accent mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div class="space-y-1">
            <h2 class="text-highlighted font-semibold">{{ $t(`welcome.${feature.id}Title`) }}</h2>
            <p class="text-muted text-sm text-pretty">{{ $t(`welcome.${feature.id}Body`) }}</p>
          </div>
        </li>
      </ul>
    </section>

    <LegalLinks class="md:hidden" />
  </div>
</template>
