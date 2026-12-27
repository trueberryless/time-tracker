import { useI18n } from 'vue-i18n'

export function useOptions() {
  const { t } = useI18n()
  const createOptions = <T extends string>(values: readonly T[], group: string, icons: Record<string, string>) =>
    computed(() => values.map((value) => ({ icon: icons[value], label: t(`${group}.${value}`), value })))

  return {
    flows: createOptions(FLOWS, 'flow', FLOW_ICONS),
    priorities: createOptions(PRIORITIES, 'priority', PRIORITY_ICONS),
    projectStatuses: createOptions(PROJECT_STATUSES, 'status', STATUS_ICONS),
    taskStatuses: createOptions(TASK_STATUSES, 'status', STATUS_ICONS),
  }
}
