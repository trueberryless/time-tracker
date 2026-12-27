import { useI18n } from 'vue-i18n'

export function useActions() {
  const toast = useToast()
  const { t } = useI18n()

  async function archive(project: Project) {
    await archiveProject(project.id)
    toast.add({
      actions: [{ label: t('common.undo'), onClick: () => void unarchiveProject(project.id) }],
      icon: 'i-lucide-archive',
      title: t('projects.archivedToast'),
    })
  }

  async function removeProject(project: Project) {
    await navigateTo('/projects')
    await deleteProject(project.id)
    toast.add({ icon: 'i-lucide-trash-2', title: t('projects.deletedToast') })
  }

  async function removeTask(task: Task, projectId: string) {
    await navigateTo(`/projects/${projectId}`)
    await deleteTask(task.id)
    toast.add({ icon: 'i-lucide-trash-2', title: t('tasks.deletedToast') })
  }

  return { archive, removeProject, removeTask }
}
