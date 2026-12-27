import type { Change } from '~/composables/useStore'
import type { SessionValue } from '~/utils/records'
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '~~/shared/atproto/lexicons'

export function useTrackerUser() {
  const values = useStoreValues()
  const authUser = useAuthUser()
  return computed(() => buildUser(values.value, authUser.value?.handle ?? ''))
}

export function useTracker() {
  const authUser = useAuthUser()
  const profile = useProfile()
  const loaded = useStoreReady()
  const trackerUser = useTrackerUser()
  const isAccount = computed(() => Boolean(authUser.value))
  const isTestMode = computed(() => profile.value === TEST_PROFILE)
  const user = computed(() => (loaded.value ? trackerUser.value : null))
  const runningSession = computed(() => (user.value ? findRunningSession(user.value) : undefined))

  return { isAccount, isTestMode, loaded, runningSession, user }
}

/** Starts a timer and returns the message key of the automation that ran, if any. */
export async function startTask(taskId: string): Promise<string | null> {
  const { project, session, task } = useStoreValues().value
  const current = task[taskId]
  if (!current || project[current.project]?.archivedAt) return null

  const now = stamp()
  let kickoff: string | null = null
  const changes: Change[] = stopRunningSessions(now)
  const isFirstSession = !Object.values(session).some((value) => value.task === taskId)
  if (isFirstSession && (current.status === 'backlog' || current.status === 'todo')) {
    const { projectStatusKickoff, taskStatusKickoff } = useTrackerUser().value.settings.automation
    const owner = project[current.project]
    if (taskStatusKickoff) {
      changes.push({ collection: 'task', rkey: taskId, value: touch({ ...current, status: 'in progress' as const }) })
    }
    if (projectStatusKickoff && owner) {
      changes.push({
        collection: 'project',
        rkey: current.project,
        value: touch({ ...owner, status: 'in progress' as const }),
      })
    }
    if (taskStatusKickoff && projectStatusKickoff) kickoff = 'timer.kickoffBoth'
    else if (taskStatusKickoff) kickoff = 'timer.kickoffTask'
    else if (projectStatusKickoff) kickoff = 'timer.kickoffProject'
  }

  changes.push({
    collection: 'session',
    rkey: nextTid(),
    value: { createdAt: now, flow: 'good', start: now, task: taskId },
  })
  await commitChanges(changes)
  return kickoff
}

export async function stopTimer(): Promise<void> {
  await commitChanges(stopRunningSessions(stamp()))
}

export async function addProject(project: ProjectInput): Promise<void> {
  const projects = Object.values(useStoreValues().value.project)
  await commitChanges([
    {
      collection: 'project',
      rkey: project.id,
      value: { ...pickDetails(project), createdAt: stamp(), order: nextOrder(projects), status: project.status },
    },
  ])
}

export async function updateProject(project: ProjectInput): Promise<void> {
  const current = useStoreValues().value.project[project.id]
  if (!current) return
  await commitChanges([
    {
      collection: 'project',
      rkey: project.id,
      value: touch({ ...current, ...pickDetails(project), status: project.status }),
    },
  ])
}

export async function deleteProject(projectId: string): Promise<void> {
  const { task } = useStoreValues().value
  const taskIds = Object.keys(task).filter((id) => task[id]!.project === projectId)
  await commitChanges([
    ...taskIds.flatMap((id) => getTaskDeletions(id)),
    { collection: 'project', rkey: projectId, value: null },
  ])
}

export async function deleteAllProjects(): Promise<void> {
  const { project, session, task } = useStoreValues().value
  await commitChanges([
    ...Object.keys(session).map((rkey): Change => ({ collection: 'session', rkey, value: null })),
    ...Object.keys(task).map((rkey): Change => ({ collection: 'task', rkey, value: null })),
    ...Object.keys(project).map((rkey): Change => ({ collection: 'project', rkey, value: null })),
  ])
}

export async function archiveProject(projectId: string): Promise<void> {
  const { project, session, task } = useStoreValues().value
  const current = project[projectId]
  if (!current) return

  const { archiveProjectStatusRetirement, archiveStopSessions, archiveTaskStatusRetirement } =
    useTrackerUser().value.settings.automation
  const now = stamp()
  const tasks = Object.entries(task).filter(([, value]) => value.project === projectId)
  const taskIds = new Set(tasks.map(([id]) => id))
  const changes: Change[] = [
    {
      collection: 'project',
      rkey: projectId,
      value: touch({
        ...current,
        archivedAt: now,
        ...(archiveProjectStatusRetirement ? { status: 'completed' as const } : {}),
      }),
    },
  ]

  if (archiveStopSessions) {
    for (const [rkey, value] of Object.entries(session)) {
      if (!value.end && taskIds.has(value.task)) {
        changes.push({ collection: 'session', rkey, value: touch({ ...value, end: now }) })
      }
    }
  }
  if (archiveTaskStatusRetirement) {
    for (const [rkey, value] of tasks) {
      if (value.status !== 'done')
        changes.push({ collection: 'task', rkey, value: touch({ ...value, status: 'done' as const }) })
    }
  }
  await commitChanges(changes)
}

export async function unarchiveProject(projectId: string): Promise<void> {
  const current = useStoreValues().value.project[projectId]
  if (!current) return
  const { archivedAt: _archivedAt, ...value } = current
  await commitChanges([{ collection: 'project', rkey: projectId, value: touch(value) }])
}

export async function finishProjects(projectIds: string[]): Promise<void> {
  const { project } = useStoreValues().value
  await commitChanges(
    projectIds.map((rkey) => ({
      collection: 'project',
      rkey,
      value: touch({ ...project[rkey]!, status: 'completed' as const }),
    })),
  )
}

export async function finishTasks(taskIds: string[]): Promise<void> {
  const { task } = useStoreValues().value
  await commitChanges(
    taskIds.map((rkey) => ({ collection: 'task', rkey, value: touch({ ...task[rkey]!, status: 'done' as const }) })),
  )
}

export async function reorderProject(projectId: string, targetIndex: number): Promise<void> {
  const { project } = useStoreValues().value
  const items = useTrackerUser().value.projects.map(({ id }) => ({ order: project[id]!.order ?? 0, rkey: id }))
  await commitChanges(
    planReorder(repairedOrders(items), projectId, targetIndex).map(({ order, rkey }) => ({
      collection: 'project',
      rkey,
      value: touch({ ...project[rkey]!, order }),
    })),
  )
}

export async function addTask(projectId: string, task: TaskInput): Promise<void> {
  const siblings = Object.values(useStoreValues().value.task).filter((value) => value.project === projectId)
  await commitChanges([
    {
      collection: 'task',
      rkey: task.id,
      value: {
        ...pickDetails(task),
        createdAt: stamp(),
        order: nextOrder(siblings),
        project: projectId,
        status: task.status,
      },
    },
  ])
}

export async function updateTask(task: TaskInput): Promise<void> {
  const current = useStoreValues().value.task[task.id]
  if (!current) return
  await commitChanges([
    { collection: 'task', rkey: task.id, value: touch({ ...current, ...pickDetails(task), status: task.status }) },
  ])
}

export async function deleteTask(taskId: string): Promise<void> {
  await commitChanges(getTaskDeletions(taskId))
}

export async function reorderTask(taskId: string, targetIndex: number): Promise<void> {
  const { task } = useStoreValues().value
  const siblings = useTrackerUser().value.projects.find((project) => project.tasks.some(({ id }) => id === taskId))
  const items = (siblings?.tasks ?? []).map(({ id }) => ({ order: task[id]!.order ?? 0, rkey: id }))
  await commitChanges(
    planReorder(repairedOrders(items), taskId, targetIndex).map(({ order, rkey }) => ({
      collection: 'task',
      rkey,
      value: touch({ ...task[rkey]!, order }),
    })),
  )
}

export async function saveSession(session: Session, taskId?: string): Promise<void> {
  const current = useStoreValues().value.session[session.id]
  const task = taskId ?? current?.task
  if (!task) return

  const value: SessionValue = compact({
    createdAt: current?.createdAt ?? stamp(),
    description: session.description?.trim() || undefined,
    end: session.end?.toISOString(),
    flow: session.flow,
    start: session.start.toISOString(),
    task,
  })
  await commitChanges([{ collection: 'session', rkey: session.id, value: current ? touch(value, current) : value }])
}

export async function deleteSession(sessionId: string): Promise<void> {
  await commitChanges([{ collection: 'session', rkey: sessionId, value: null }])
}

export function touch<T extends object>(value: T, previous: object = value): T {
  const last = Date.parse(changedAt(previous)) || 0
  return { ...compact(value), updatedAt: stamp(new Date(Math.max(Date.now(), last + 1))) }
}

function stopRunningSessions(end: string): Change[] {
  return Object.entries(useStoreValues().value.session)
    .filter(([, value]) => !value.end)
    .map(([rkey, value]) => ({ collection: 'session', rkey, value: touch({ ...value, end }) }))
}

function getTaskDeletions(taskId: string): Change[] {
  const { session } = useStoreValues().value
  return [
    ...Object.keys(session)
      .filter((rkey) => session[rkey]!.task === taskId)
      .map((rkey): Change => ({ collection: 'session', rkey, value: null })),
    { collection: 'task', rkey: taskId, value: null },
  ]
}

function pickDetails({ description, name, priority }: Pick<ProjectInput, 'description' | 'name' | 'priority'>) {
  return {
    description: description?.trim().slice(0, MAX_DESCRIPTION_LENGTH) || undefined,
    name: name.trim().slice(0, MAX_NAME_LENGTH),
    priority,
  }
}

function nextOrder(items: { order?: number }[]) {
  return items.length ? Math.max(...items.map((item) => item.order ?? 0)) + 1 : 0
}

function repairedOrders(items: Ordered[]): Ordered[] {
  const isSorted = items.every((item, index) => index === 0 || items[index - 1]!.order < item.order)
  return isSorted ? items : items.map((item, index) => ({ ...item, order: index }))
}

export type ProjectInput = Pick<Project, 'description' | 'id' | 'name' | 'priority' | 'status'>
export type TaskInput = Pick<Task, 'description' | 'id' | 'name' | 'priority' | 'status'>
