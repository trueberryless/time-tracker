export interface Ordered {
  rkey: string
  order: number
}

export function planReorder(items: Ordered[], rkey: string, targetIndex: number): Ordered[] {
  const from = items.findIndex((item) => item.rkey === rkey)
  if (from < 0) return []

  const to = Math.min(Math.max(targetIndex, 0), items.length - 1)
  if (from === to) return []

  const moved = [...items]
  const [item] = moved.splice(from, 1)
  moved.splice(to, 0, item!)

  const order = orderBetween(moved[to - 1]?.order, moved[to + 1]?.order)
  if (order !== null) return [{ rkey, order }]

  const before = new Map(items.map((x) => [x.rkey, x.order]))
  return renumber(moved).filter((x) => before.get(x.rkey) !== x.order)
}

function orderBetween(previous: number | undefined, next: number | undefined): number | null {
  if (previous === undefined && next === undefined) return null
  if (previous !== undefined && !Number.isInteger(previous)) return null
  if (next !== undefined && !Number.isInteger(next)) return null
  if (previous === undefined) return next! - 1
  if (next === undefined) return previous + 1

  return next - previous >= 2 ? Math.floor((previous + next) / 2) : null
}

function hasFractionalOrder(items: Ordered[]): boolean {
  return items.some((item) => !Number.isInteger(item.order))
}

export function repairOrders(items: Ordered[]): Ordered[] {
  return hasFractionalOrder(items) ? renumber(items).filter((item, index) => items[index]!.order !== item.order) : []
}

function renumber(items: Ordered[]): Ordered[] {
  return items.map((item, index) => ({ rkey: item.rkey, order: index }))
}
