import { describe, expect, it } from 'vitest'

import { createBackup, parseBackup, planImport } from '~/utils/backup'
import { createStoreValues } from '~/utils/user'

import { createTestStore } from '../support/user'

describe('parseBackup', () => {
  it('restores an export', () => {
    expect(parseBackup(JSON.stringify(createBackup(createTestStore())))).toEqual(createTestStore())
  })

  it('refuses other files', () => {
    expect(parseBackup('not json')).toBeNull()
    expect(parseBackup('{"app":"skytick"}')).toBeNull()
    expect(parseBackup('{"app":"time-tracker","version":99}')).toBeNull()
  })

  it('leaves out broken records and records without a parent', () => {
    const backup = createBackup(createTestStore())
    backup.project['project-b'] = { status: 'planned' }
    backup.task['task-c'] = { name: 'Lost', project: 'missing' }

    expect(parseBackup(JSON.stringify(backup))).toEqual(createTestStore())
  })
})

describe('planImport', () => {
  it('adds missing records and keeps newer ones', () => {
    const current = createTestStore()
    delete current.session['session-a']
    current.project['project-a'] = {
      ...current.project['project-a']!,
      name: 'Newer',
      updatedAt: '2026-02-01T00:00:00.000Z',
    }

    expect(planImport(current, createTestStore(), 'merge').map(({ rkey }) => rkey)).toEqual(['session-a'])
  })

  it('replaces everything on request', () => {
    const imported = createStoreValues()
    const changes = planImport(createTestStore(), imported, 'replace')

    expect(changes.every(({ value }) => value === null)).toBe(true)
    expect(changes).toHaveLength(6)
  })
})
