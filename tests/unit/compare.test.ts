import { describe, expect, it } from 'vitest'

import { compareDuration, compareFlow, comparePriority, compareStatus } from '~/utils/compare'

describe('comparePriority', () => {
  it('counts everything with a lower or higher priority', () => {
    const values = ['high', 'medium', 'low'] as const

    expect(comparePriority([...values], 'high', 'task')).toEqual({ count: 2, key: 'compare.higherPriority.task' })
    expect(comparePriority([...values], 'medium', 'task')).toEqual({ count: 1, key: 'compare.higherPriority.task' })
    expect(comparePriority([...values], 'low', 'project')).toEqual({ count: 2, key: 'compare.lowerPriority.project' })
  })
})

describe('compareStatus', () => {
  it('does not count the item itself', () => {
    expect(compareStatus(['todo', 'todo', 'done'], 'todo', 'task')).toEqual({
      count: 1,
      key: 'compare.sameStatus.task',
    })
  })
})

describe('compareFlow', () => {
  it('compares good flow with worse sessions and bad flow with better ones', () => {
    expect(compareFlow(['good', 'neutral', 'disrupted'], 'smooth')).toEqual({ count: 3, key: 'compare.betterFlow' })
    expect(compareFlow(['good', 'neutral', 'disrupted'], 'good')).toEqual({ count: 2, key: 'compare.betterFlow' })
    expect(compareFlow(['good', 'neutral'], 'disrupted')).toEqual({ count: 2, key: 'compare.worseFlow' })
  })
})

describe('compareDuration', () => {
  it('names the larger group', () => {
    expect(compareDuration([1, 2, 9], 5)).toEqual({ count: 2, key: 'compare.longer' })
    expect(compareDuration([7, 8, 1], 5)).toEqual({ count: 2, key: 'compare.shorter' })
  })
})
