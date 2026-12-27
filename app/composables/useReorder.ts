import type { MaybeRefOrGetter } from 'vue'

export function useReorder(options: ReorderOptions) {
  const list = useTemplateRef<HTMLElement>('list')
  const dragged = ref<string | null>(null)
  const target = ref(-1)
  const shownIds = computed(() => {
    const ids = toValue(options.ids)
    if (!dragged.value) return ids
    const rest = ids.filter((id) => id !== dragged.value)
    return rest.toSpliced(target.value, 0, dragged.value)
  })

  function startDrag(event: PointerEvent, id: string) {
    if (event.button !== 0) return
    event.preventDefault()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    dragged.value = id
    target.value = toValue(options.ids).indexOf(id)
  }

  function moveDrag(event: PointerEvent) {
    if (!dragged.value || !list.value) return
    const rows = [...list.value.children] as HTMLElement[]
    const index = rows.findIndex((row) => event.clientY < row.getBoundingClientRect().bottom)
    target.value = index < 0 ? rows.length - 1 : index
  }

  function endDrag() {
    if (dragged.value) void move(dragged.value, target.value)
    dragged.value = null
  }

  function cancelDrag() {
    dragged.value = null
  }

  function handleKey(event: KeyboardEvent, id: string) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    void move(id, toValue(options.ids).indexOf(id) + step)
  }

  async function move(id: string, index: number) {
    const ids = toValue(options.ids)
    if (index < 0 || index >= ids.length || ids[index] === id) return
    await options.onMove(id, index)
  }

  return { cancelDrag, dragged, endDrag, handleKey, move, moveDrag, shownIds, startDrag }
}

interface ReorderOptions {
  ids: MaybeRefOrGetter<string[]>
  onMove: (id: string, index: number) => Promise<void>
}
