<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const open = useShortcutHelp()
const enabled = useShortcutsEnabled()
const { openProject, openSession, openTask, openSwitcher } = useEditor()
const { toggle } = useTimer()
const groups = useShortcutGroups()
const colorMode = useColorMode()
const switchId = useId()

useShortcutDispatcher()

function go(path: string) {
  return () => navigateTo(path)
}

useShortcuts(
  'general',
  () => t('shortcuts.groups.general'),
  () => [
    { keys: ['?', 'mod+/'], label: t('shortcuts.open'), run: () => (open.value = !open.value) },
    {
      keys: ['shift+d'],
      label: t('shortcuts.toggleTheme'),
      run: () => (colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'),
    },
  ],
)

useShortcuts(
  'navigation',
  () => t('shortcuts.groups.navigation'),
  () => [
    { keys: ['g d'], label: t('shortcuts.goHome'), run: go('/') },
    { keys: ['g p'], label: t('shortcuts.goProjects'), run: go('/projects') },
    { keys: ['g t'], label: t('shortcuts.goTasks'), run: go('/tasks') },
    { keys: ['g s'], label: t('shortcuts.goSessions'), run: go('/sessions') },
    { keys: [',', '.'], label: t('shortcuts.goSettings'), run: go('/settings') },
  ],
)

useShortcuts(
  'timer',
  () => t('shortcuts.groups.timer'),
  () => [
    { keys: ['s'], label: t('shortcuts.toggleTimer'), run: () => void toggle() },
    { keys: ['t', 'mod+k'], label: t('shortcuts.switchTask'), run: () => openSwitcher() },
    { keys: ['n'], label: t('shortcuts.newTask'), run: () => openTask() },
    { keys: ['shift+n'], label: t('shortcuts.newProject'), run: () => openProject() },
    { keys: ['a'], label: t('shortcuts.newSession'), run: () => openSession() },
  ],
)

const orderedGroups = computed(() => {
  const order = ['timer', 'navigation', 'general']
  const sorted = [...groups.value].sort((a, b) => {
    const ia = order.indexOf(a.id)
    const ib = order.indexOf(b.id)
    return (ia === -1 ? -1 : ia) - (ib === -1 ? -1 : ib)
  })
  const merged = new Map<string, (typeof sorted)[number]>()
  for (const group of sorted) {
    const existing = merged.get(group.title)
    if (existing) existing.shortcuts = [...existing.shortcuts, ...group.shortcuts]
    else merged.set(group.title, { ...group })
  }
  return [...merged.values()]
})

function parts(sequence: string): string[][] {
  return sequence.split(' ').map((token) =>
    token.split('+').map((part) => {
      if (part === 'mod') return 'meta'
      if (part === 'space') return t('shortcuts.space')
      if (part === 'home' || part === 'end') return part[0]!.toUpperCase() + part.slice(1)
      return part
    }),
  )
}

function dimmed(sequence: string): boolean {
  return !enabled.value && sequence.split(' ').some(isSingleKey)
}
</script>

<template>
  <UModal v-model:open="open" :title="$t('shortcuts.title')" :description="$t('shortcuts.description')">
    <template #body>
      <div class="space-y-6">
        <div class="border-default flex items-start justify-between gap-4 rounded-lg border p-3">
          <div class="min-w-0">
            <label :for="switchId" class="text-sm font-medium">{{ $t('shortcuts.singleKey') }}</label>
            <p :id="`${switchId}-hint`" class="text-muted text-xs">{{ $t('shortcuts.singleKeyHint') }}</p>
          </div>
          <USwitch :id="switchId" v-model="enabled" :aria-describedby="`${switchId}-hint`" />
        </div>

        <section v-for="group in orderedGroups" :key="group.id" class="space-y-2">
          <h3 class="text-muted text-xs font-semibold tracking-wide uppercase">{{ group.title }}</h3>
          <dl class="divide-default divide-y">
            <div
              v-for="shortcut in group.shortcuts"
              :key="shortcut.label"
              class="flex items-center justify-between gap-4 py-2 text-sm"
            >
              <dt>{{ shortcut.label }}</dt>
              <dd class="flex shrink-0 flex-wrap items-center justify-end gap-1">
                <template v-for="(sequence, si) in shortcut.keys" :key="sequence">
                  <span v-if="si > 0" class="text-muted text-xs">{{ $t('shortcuts.or') }}</span>
                  <span class="inline-flex items-center gap-1" :class="dimmed(sequence) && 'line-through opacity-60'">
                    <template v-for="(token, ti) in parts(sequence)" :key="ti">
                      <span v-if="ti > 0" class="text-muted text-xs">{{ $t('shortcuts.then') }}</span>
                      <span class="inline-flex items-center gap-0.5">
                        <UKbd v-for="part in token" :key="part" :value="part" />
                      </span>
                    </template>
                  </span>
                </template>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </template>
  </UModal>
</template>
