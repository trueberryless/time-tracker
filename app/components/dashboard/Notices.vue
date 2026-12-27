<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { isTestMode, user } = useTracker()
const { t } = useI18n()
const { relative } = useFormat()
const { exportJson } = useBackup()
const loggedIn = useIsLoggedIn()
const guestProjects = useGuestData()
const access = useVaultAccess()
const { supported } = useSpacesSupport()
const exportNotice = useDismissed('export', 1)
const projectNotice = useDismissed('retire-projects', 30)
const taskNotice = useDismissed('retire-tasks', 14)
const signInNotice = useDismissed('sign-in', 60)

const notices = computed<Notice[]>(() => {
  if (!user.value) return []
  const { lastExported } = user.value.settings
  const projects = getRestingProjects(user.value)
  const tasks = getRestingTasks(user.value)

  return [
    {
      action: { label: t('notifications.guestAction'), run: adoptGuestData },
      body: t('notifications.guestBody', { count: guestProjects.value }, guestProjects.value),
      dismiss: { label: t('notifications.guestLater'), run: () => (guestProjects.value = 0) },
      icon: 'i-lucide-folder-input',
      id: 'guest',
      show: guestProjects.value > 0,
      title: t('notifications.guestTitle'),
    },
    {
      action: { label: t('notifications.vaultAction'), run: requestVaultAccess },
      body: t('notifications.vaultBody'),
      icon: 'i-lucide-lock',
      id: 'vault',
      show: loggedIn.value && supported.value === true && access.value === 'missing',
      title: t('notifications.vaultTitle'),
    },
    {
      action: { label: t('common.signIn'), run: () => navigateTo('/login') },
      body: t('signInPrompt.body'),
      dismiss: { label: t('signInPrompt.dismiss'), run: signInNotice.dismiss },
      icon: 'i-lucide-cloud',
      id: 'sign-in',
      show:
        !loggedIn.value &&
        !isTestMode.value &&
        getAllSessions(user.value).length >= 3 &&
        !signInNotice.isDismissed.value,
      title: t('signInPrompt.title'),
    },
    {
      action: { label: t('notifications.exportAction'), run: exportJson },
      body: lastExported
        ? t('notifications.exportBody', { when: relative(lastExported) })
        : t('notifications.exportNever'),
      dismiss: { label: t('notifications.retireLater'), run: exportNotice.dismiss },
      icon: 'i-lucide-download',
      id: 'export',
      show: isExportDue(user.value) && !exportNotice.isDismissed.value,
      title: t('notifications.exportTitle'),
    },
    {
      action: { label: t('notifications.retireAction'), run: () => finishProjects(projects.map(({ id }) => id)) },
      body: t('notifications.retireProjectsBody', { count: projects.length }, projects.length),
      details: projects.map(({ name }) => name).join(', '),
      dismiss: { label: t('notifications.retireLater'), run: projectNotice.dismiss },
      icon: 'i-lucide-circle-check',
      id: 'projects',
      show: projects.length > 0 && !projectNotice.isDismissed.value,
      title: t('notifications.retireProjects'),
    },
    {
      action: { label: t('notifications.retireAction'), run: () => finishTasks(tasks.map(({ id }) => id)) },
      body: t('notifications.retireTasksBody', { count: tasks.length }, tasks.length),
      details: tasks.map(({ name }) => name).join(', '),
      dismiss: { label: t('notifications.retireLater'), run: taskNotice.dismiss },
      icon: 'i-lucide-circle-check',
      id: 'tasks',
      show: tasks.length > 0 && !taskNotice.isDismissed.value,
      title: t('notifications.retireTasks'),
    },
  ].filter((notice) => notice.show)
})

interface Notice {
  action: { label: string; run: () => unknown }
  body: string
  details?: string
  dismiss?: { label: string; run: () => unknown }
  icon: string
  id: string
  show: boolean
  title: string
}
</script>

<template>
  <ul v-if="notices.length" class="space-y-3" role="list">
    <li v-for="notice in notices" :key="notice.id" class="panel bg-muted flex items-start gap-3">
      <UIcon :name="notice.icon" class="text-muted mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3">
        <div class="min-w-0 flex-1 basis-64">
          <p class="text-highlighted text-sm font-medium">{{ notice.title }}</p>
          <p class="text-muted text-sm text-pretty">{{ notice.body }}</p>
          <p v-if="notice.details" class="text-toned mt-1 line-clamp-2 text-sm">{{ notice.details }}</p>
        </div>
        <div class="flex gap-2">
          <UButton size="sm" :label="notice.action.label" @click="notice.action.run()" />
          <UButton
            v-if="notice.dismiss"
            size="sm"
            color="neutral"
            variant="ghost"
            :label="notice.dismiss.label"
            @click="notice.dismiss.run()"
          />
        </div>
      </div>
    </li>
  </ul>
</template>
