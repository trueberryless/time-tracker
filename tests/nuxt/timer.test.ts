import { beforeEach, describe, expect, it, vi } from 'vitest'

import { inSetup } from '../support/nuxt'
import '../support/reset'
import { createTestStore } from '../support/user'

beforeEach(async () => {
  await commitChanges(toChanges(createTestStore()))
})

describe('useTimer', () => {
  it('stops the running timer and continues with the same task', async () => {
    const { lastTask, runningSession, toggle } = await inSetup(() => useTimer())
    expect(runningSession.value?.task.id).toBe('task-a')
    await toggle()
    expect(runningSession.value).toBeUndefined()
    expect(lastTask.value?.task.id).toBe('task-a')
    await toggle()
    expect(runningSession.value?.task.id).toBe('task-a')
  })

  it('opens the switcher when nothing was tracked yet', async () => {
    await commitChanges([
      { collection: 'session', rkey: 'session-a', value: null },
      { collection: 'session', rkey: 'session-b', value: null },
    ])
    const { toggle } = await inSetup(() => useTimer())
    await toggle()

    expect(useSwitcherOpen().value).toBe(true)
  })

  it('does not start a timer in an archived project', async () => {
    await archiveProject('project-a')

    expect(await startTask('task-b')).toBeNull()
    expect(findRunningSession(useTrackerUser().value)).toBeUndefined()
  })
})

describe('useStoppedTimerNotice', () => {
  it('offers to switch back when another device started a later timer', async () => {
    await inSetup(() => useStoppedTimerNotice())
    useStoppedTimers().value = ['session-a']

    await vi.waitFor(() => expect(useToast().toasts.value).toHaveLength(1))
    expect(useToast().toasts.value[0]).toMatchObject({ id: 'timer-ended' })
    expect(useStoppedTimers().value).toEqual([])
  })
})

describe('useReorder', () => {
  it('moves items with the arrow keys and stays inside the list', async () => {
    const onMove = vi.fn(async () => {})
    const { handleKey } = await inSetup(() => useReorder({ ids: ['a', 'b'], onMove }))
    handleKey(new KeyboardEvent('keydown', { key: 'ArrowUp' }), 'a')
    handleKey(new KeyboardEvent('keydown', { key: 'Enter' }), 'a')
    expect(onMove).not.toHaveBeenCalled()
    handleKey(new KeyboardEvent('keydown', { key: 'ArrowDown' }), 'a')

    expect(onMove).toHaveBeenCalledWith('a', 1)
  })
})

describe('finishing suggestions', () => {
  it('completes projects and tasks after a confirmation', async () => {
    await finishProjects(['project-a'])
    await finishTasks(['task-a'])
    const [project] = useTrackerUser().value.projects

    expect(project!.status).toBe('completed')
    expect(project!.tasks[0]!.status).toBe('done')
  })
})

describe('useBackup', () => {
  it('downloads and imports the same data', async () => {
    const files: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      files.push(blob as Blob)
      return 'blob:test'
    })
    const { exportCsv, exportJson, importJson } = await inSetup(() => useBackup())
    await exportJson()
    exportCsv({})
    expect(await files[1]!.text()).toContain('Build')

    await deleteAllProjects()
    const file = new File([await files[0]!.text()], 'backup.json')
    expect(await importJson(file, 'merge')).not.toBeNull()
    expect(useTrackerUser().value.projects.map(({ name }) => name)).toEqual(['Alpha'])
    expect(await importJson(new File(['x'], 'x.json'), 'merge')).toBeNull()
  })
})
