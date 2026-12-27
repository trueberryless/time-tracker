import type { Flow, Message, Priority } from '~/utils/models'

const FLOW_RANK: Record<Flow, number> = { disrupted: 0, good: 2, neutral: 1, smooth: 3 }

export function comparePriority(values: Priority[], priority: Priority, noun: 'project' | 'task'): Message {
  const lower = values.filter((value) => (priority === 'high' ? value !== 'high' : value === 'low')).length
  if (priority !== 'low') return { count: lower, key: `compare.higherPriority.${noun}` }
  return { count: values.filter((value) => value !== 'low').length, key: `compare.lowerPriority.${noun}` }
}

export function compareStatus(values: string[], status: string, noun: 'project' | 'task'): Message {
  return { count: values.filter((value) => value === status).length - 1, key: `compare.sameStatus.${noun}` }
}

export function compareFlow(values: Flow[], flow: Flow): Message {
  const isGood = FLOW_RANK[flow] >= FLOW_RANK.good
  const count = values.filter((value) =>
    isGood ? FLOW_RANK[value] < FLOW_RANK[flow] : FLOW_RANK[value] > FLOW_RANK[flow],
  ).length
  return { count, key: isGood ? 'compare.betterFlow' : 'compare.worseFlow' }
}

export function compareDuration(others: number[], duration: number): Message {
  const shorter = others.filter((other) => other < duration).length
  const longer = others.filter((other) => other > duration).length
  return shorter >= longer ? { count: shorter, key: 'compare.longer' } : { count: longer, key: 'compare.shorter' }
}
