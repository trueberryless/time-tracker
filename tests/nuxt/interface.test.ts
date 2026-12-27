import { describe, expect, it, onTestFinished, vi } from 'vitest'

import { stubNavigator } from '../support/navigator'
import { inSetup } from '../support/nuxt'
import '../support/reset'
import { createTestStore } from '../support/user'

async function fillStore() {
  await commitChanges(toChanges(createTestStore()))
  return useTrackerUser().value
}

function getAccentStyle() {
  return document.documentElement.style.getPropertyValue('--accent-light')
}

describe('useAccent', () => {
  it('applies, stores and restores the color', () => {
    const { accent, previewAccent, restoreAccent, setAccent } = useAccent()
    setAccent('#f43f5e')
    const rose = getAccentStyle()
    expect(rose).not.toBe('')

    previewAccent('#10b981')
    expect(getAccentStyle()).not.toBe(rose)
    previewAccent(null)
    expect(getAccentStyle()).toBe(rose)

    accent.value = '#3b82f6'
    restoreAccent()
    expect(accent.value).toBe('#f43f5e')
  })

  it('ignores invalid colors', () => {
    const { setAccent } = useAccent()
    setAccent('#f43f5e')
    const rose = getAccentStyle()
    setAccent('nope', false)

    expect(getAccentStyle()).toBe(rose)
  })
})

describe('useLocale', () => {
  it('switches to a supported language', async () => {
    const { applyLocale, current, dir, setLocale } = await inSetup(() => useLocale())
    setLocale('xx')
    expect(current.value).toBe('en')
    await applyLocale('de')
    expect(current.value).toBe('de')
    expect(dir.value).toBe('ltr')
    await applyLocale('en')
  })
})

describe('useDataTable', () => {
  const COLUMNS = [
    {
      accessor: (row: { id: string; name: string }) => row.name,
      breakpoints: ['mobile', 'xl'],
      id: 'name',
      title: 'x',
    },
  ] as TableColumn<{ id: string; name: string }>[]
  const ROWS = Array.from({ length: 25 }, (_, index) => ({ id: String(index), name: `Row ${index}` }))

  it('pages, sorts and filters', async () => {
    const table = await inSetup(() => useDataTable({ columns: COLUMNS, data: ROWS }))
    expect(table.pageCount.value).toBe(3)
    table.pageIndex.value = 2
    expect(table.pageRows.value).toHaveLength(5)

    table.sorting.value = { desc: true, id: 'name' }
    table.setFilter('name', 'Row 2')
    await nextTick()
    expect(table.pageIndex.value).toBe(0)
    expect(table.pageRows.value[0]!.name).toBe('Row 24')
    expect(table.isFiltered.value).toBe(true)
    expect(table.getFacets('name').size).toBe(25)
    table.resetFilters()
    expect(table.sortedRows.value).toHaveLength(25)
  })

  it('hides columns', async () => {
    const table = await inSetup(() => useDataTable({ columns: COLUMNS, data: ROWS, paginate: false }))
    table.setColumnVisible('name', false)
    expect(table.visibleColumns.value).toEqual([])
    table.setColumnVisible('name', true)
    expect(table.pageRows.value).toHaveLength(25)
  })
})

describe('useEditor', () => {
  it('opens one dialog at a time', () => {
    const { close, openProject, openSession, openTask, state } = useEditor()
    openProject()
    expect(state.value.kind).toBe('project')
    openTask({ projectId: 'a' })
    expect(state.value).toEqual({ kind: 'task', projectId: 'a' })
    openSession()
    expect(state.value).toEqual({ draft: {}, kind: 'session' })
    close()
    expect(state.value.kind).toBeNull()
  })
})

describe('useActions', () => {
  it('archives with an undo and deletes', async () => {
    const { projects } = await fillStore()
    const { archive, removeProject, removeTask } = await inSetup(() => useActions())
    await archive(projects[0]!)
    expect(useTrackerUser().value.projects[0]!.archivedAt).not.toBeNull()
    const [action] = useToast().toasts.value.at(-1)!.actions!
    await (action!.onClick as () => unknown)()
    await vi.waitFor(() => expect(useTrackerUser().value.projects[0]!.archivedAt).toBeNull())

    await removeTask(projects[0]!.tasks[0]!, 'project-a')
    expect(useTrackerUser().value.projects[0]!.tasks).toHaveLength(1)
    await removeProject(projects[0]!)
    expect(useTrackerUser().value.projects).toEqual([])
  })
})

describe('useReorder', () => {
  it('follows the pointer and drops at the nearest row', async () => {
    const onMove = vi.fn(async () => {})
    const { cancelDrag, dragged, endDrag, moveDrag, shownIds, startDrag } = await inSetup(() =>
      useReorder({ ids: ['a', 'b', 'c'], onMove }),
    )
    const handle = document.createElement('button')
    handle.setPointerCapture = vi.fn()
    const press = (button: number) => {
      const event = new PointerEvent('pointerdown', { button, pointerId: 1 })
      Object.defineProperty(event, 'currentTarget', { value: handle })
      startDrag(event, 'a')
    }
    press(2)
    expect(dragged.value).toBeNull()
    press(0)
    expect(shownIds.value).toEqual(['a', 'b', 'c'])
    moveDrag(new PointerEvent('pointermove', { clientY: 10 }))
    endDrag()
    expect(onMove).not.toHaveBeenCalled()
    press(0)
    cancelDrag()
    expect(dragged.value).toBeNull()
  })
})

describe('useDismissed', () => {
  it('hides a notice for a while', async () => {
    const { dismiss, isDismissed } = await inSetup(() => useDismissed('test', 1))
    expect(isDismissed.value).toBe(false)
    dismiss()
    expect(isDismissed.value).toBe(true)
  })
})

describe('useVisited', () => {
  it('remembers that the welcome page was seen', async () => {
    const { markVisited, visited } = await inSetup(() => useVisited())
    markVisited()
    expect(visited.value).toBe(true)
  })
})

describe('labels', () => {
  it('describe options and calendar events', async () => {
    const user = await fillStore()
    const { flows, priorities, projectStatuses, taskStatuses } = await inSetup(() => useOptions())
    expect([flows.value.length, priorities.value.length]).toEqual([4, 3])
    expect(projectStatuses.value[1]).toMatchObject({ label: 'In progress', value: 'in progress' })
    expect(taskStatuses.value[1]!.label).toBe('To do')

    const { getEventLabel } = await inSetup(() => useEventLabel())
    const [event] = getCalendarEvents(user, { taskId: 'task-a' })
    expect(getEventLabel(event!)).toContain('Build, Alpha, Monday, January 5, 2026')
  })
})

describe('useInstallApp', () => {
  it('prompts, and shows steps on iOS', async () => {
    const prompt = vi.fn(async () => {})
    useInstallPrompt().value = { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) } as never
    const { available, dismiss, install, showBanner } = await inSetup(() => useInstallApp())
    expect(available.value).toBe(true)
    dismiss()
    expect(showBanner.value).toBe(false)
    expect(await install()).toBe(true)
    expect(prompt).toHaveBeenCalled()
    expect(await install()).toBe(false)

    clearNuxtState()
    stubNavigator({ userAgent: 'iPhone' })
    const ios = await inSetup(() => useInstallApp())
    expect(ios.needsIosSteps.value).toBe(true)
  })
})

describe('resizeImageToDataUrl', () => {
  it('shrinks a picture to a small square', async () => {
    const drawImage = vi.fn()
    vi.stubGlobal('createImageBitmap', async () => ({ close: vi.fn(), height: 400, width: 800 }))
    const canvas = {
      getContext: () => ({ drawImage }),
      height: 0,
      toDataURL: () => 'data:image/webp;base64,x',
      width: 0,
    }
    const create = document.createElement.bind(document)
    const spy = vi.spyOn(document, 'createElement')
    spy.mockImplementation(((tag: string) => (tag === 'canvas' ? canvas : create(tag))) as never)
    onTestFinished(() => spy.mockRestore())

    expect(await resizeImageToDataUrl(new File([], 'a.png'))).toBe('data:image/webp;base64,x')
    expect([canvas.width, canvas.height]).toEqual([192, 96])
  })
})
