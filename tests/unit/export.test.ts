import { describe, expect, it } from 'vitest'

import { convertToCsv, getCsvFilename } from '~/utils/export'

import { createTestUser } from '../support/user'

describe('convertToCsv', () => {
  it('escapes values and filters by start date', () => {
    const csv = convertToCsv(createTestUser(), {
      from: new Date('2026-01-05T00:00:00'),
      to: new Date('2026-01-05T00:00:00'),
    })
    const lines = csv.split('\n')

    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('"Build it, with commas"')
    expect(lines[1]).toContain('60.00,3600.00,1.00,01:00:00')
  })
})

describe('getCsvFilename', () => {
  it('names the range', () => {
    const day = new Date('2026-01-05T12:00:00Z')

    expect(getCsvFilename({ from: day, to: day })).toBe('timeTrackerData_2026-01-05_to_2026-01-05.csv')
  })
})
