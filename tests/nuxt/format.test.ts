import { describe, expect, it } from 'vitest'

import { inSetup } from '../support/nuxt'
import '../support/reset'

describe('useFormat', () => {
  it('formats dates, ranges and durations in the language of the interface', async () => {
    const format = await inSetup(() => useFormat())
    const start = new Date('2026-01-05T09:00:00Z')

    expect(format.date(start)).toBe('Jan 5, 2026')
    expect(format.timeRange(start, null)).toMatch(/9:00\sAM – now/)
    expect(format.range()).toBe('All time')
    expect(format.range({ from: start })).toBe('Jan 5, 2026')
    expect(format.duration(3_600_000)).toBe('1h')
    expect(format.percent(0.256)).toBe('26%')
  })

  it('describes how long ago something was', async () => {
    const { relative } = await inSetup(() => useFormat())
    const now = Date.parse('2026-01-05T12:00:00Z')

    expect(relative(new Date('2026-01-04T12:00:00Z'), now)).toBe('yesterday')
    expect(relative(new Date('2026-01-05T10:00:00Z'), now)).toBe('2 hours ago')
    expect(relative(new Date(now), now)).toBe('now')
  })

  it('picks the plural form', async () => {
    const { message } = await inSetup(() => useFormat())

    expect(message({ count: 1, key: 'projects.taskCount' })).toBe('1 task')
    expect(message({ count: 3, key: 'projects.taskCount' })).toBe('3 tasks')
    expect(message({ key: 'timer.stop' })).toBe('Stop')
  })
})
