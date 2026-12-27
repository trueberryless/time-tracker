import { describe, expect, it } from 'vitest'
import { planReorder, repairOrders } from '~/utils/order'

const items = (...orders: number[]) => orders.map((order, index) => ({ rkey: `t${index}`, order }))

describe('planReorder', () => {
  it('changes only the moved task when there is room between its neighbours', () => {
    expect(planReorder(items(0, 1, 2), 't2', 0)).toEqual([{ rkey: 't2', order: -1 }])
    expect(planReorder(items(0, 1, 2), 't0', 2)).toEqual([{ rkey: 't0', order: 3 }])
    expect(planReorder(items(0, 4, 8), 't0', 1)).toEqual([{ rkey: 't0', order: 6 }])
  })

  it('only ever produces whole numbers', () => {
    const plan = planReorder(items(-3, -2, 0, 1, 7), 't4', 2)
    expect(plan.every((x) => Number.isInteger(x.order))).toBe(true)
    expect(planReorder(items(0, 1, 2), 't0', 1).every((x) => Number.isInteger(x.order))).toBe(true)
  })

  it('does nothing when the task stays where it is or is unknown', () => {
    expect(planReorder(items(0, 1, 2), 't1', 1)).toEqual([])
    expect(planReorder(items(0, 1, 2), 'missing', 0)).toEqual([])
  })

  it('clamps the target index to the list', () => {
    expect(planReorder(items(0, 1, 2), 't0', 99)).toEqual([{ rkey: 't0', order: 3 }])
    expect(planReorder(items(0, 1, 2), 't2', -5)).toEqual([{ rkey: 't2', order: -1 }])
  })

  it('renumbers the changed tasks when the neighbours share an order', () => {
    expect(planReorder(items(0, 0, 0), 't2', 1)).toEqual([
      { rkey: 't2', order: 1 },
      { rkey: 't1', order: 2 },
    ])
  })

  it('renumbers when the gap is too small to split', () => {
    expect(planReorder(items(0, 1, 2), 't0', 1)).toEqual([
      { rkey: 't1', order: 0 },
      { rkey: 't0', order: 1 },
    ])
  })

  it('renumbers when a neighbour has a fractional order', () => {
    expect(planReorder(items(0, -2.5, 3), 't2', 1)).toEqual([
      { rkey: 't2', order: 1 },
      { rkey: 't1', order: 2 },
    ])
  })
})

describe('repairOrders', () => {
  it('leaves whole numbers alone', () => {
    expect(repairOrders(items(-2, 0, 5))).toEqual([])
  })

  it('renumbers a list that has a fractional order, keeping its sequence', () => {
    expect(repairOrders(items(-2.5, 0, 1))).toEqual([
      { rkey: 't0', order: 0 },
      { rkey: 't1', order: 1 },
      { rkey: 't2', order: 2 },
    ])
  })
})
