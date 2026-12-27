export function useEditorState() {
  return useState<EditorState>('time-tracker-editor', () => shallowRef({ kind: null }))
}

export function useSwitcherOpen() {
  return useState('time-tracker-switcher', () => false)
}

export function useEditor() {
  const state = useEditorState()
  const switcherOpen = useSwitcherOpen()

  function openProject(project?: Project) {
    state.value = { kind: 'project', project }
  }

  function openTask(options: { projectId?: string; task?: Task } = {}) {
    state.value = { kind: 'task', ...options }
  }

  function openSession(draft: Partial<SessionDraft> = {}) {
    state.value = { draft, kind: 'session' }
  }

  function openSwitcher() {
    switcherOpen.value = true
  }

  function close() {
    state.value = { kind: null }
  }

  return { close, openProject, openSession, openSwitcher, openTask, state }
}

export interface SessionDraft {
  end: Date | null
  session?: Session
  start: Date
  taskId?: string
}

export type EditorState =
  | { draft: Partial<SessionDraft>; kind: 'session' }
  | { kind: 'project'; project?: Project }
  | { kind: 'task'; projectId?: string; task?: Task }
  | { kind: null }
