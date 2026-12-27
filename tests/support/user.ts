import { createStoreValues, type StoreValues, type User } from '~/utils/user'
import { buildUser } from '~/utils/user'

export function createTestStore(): StoreValues {
  const createdAt = '2026-01-01T00:00:00.000Z'
  return {
    ...createStoreValues(),
    preferences: { self: { lastExportedAt: '2026-01-07T00:00:00.000Z', updatedAt: createdAt, username: 'tester' } },
    project: {
      'project-a': {
        createdAt,
        description: 'First project',
        name: 'Alpha',
        order: 0,
        priority: 'high',
        status: 'in progress',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    },
    session: {
      'session-a': {
        createdAt: '2026-01-05T09:00:00.000Z',
        end: '2026-01-05T10:00:00.000Z',
        flow: 'smooth',
        start: '2026-01-05T09:00:00.000Z',
        task: 'task-a',
      },
      'session-b': {
        createdAt: '2026-01-06T09:00:00.000Z',
        flow: 'good',
        start: '2026-01-06T09:00:00.000Z',
        task: 'task-a',
      },
    },
    task: {
      'task-a': {
        createdAt,
        description: 'Build it, with commas',
        name: 'Build',
        order: 0,
        priority: 'high',
        project: 'project-a',
        status: 'in progress',
      },
      'task-b': { createdAt, name: 'Plan', order: 1, priority: 'low', project: 'project-a', status: 'backlog' },
    },
    visit: { 'visit-a': { time: '2026-01-05T12:00:00.000Z' } },
  }
}

export function createTestUser(): User {
  return buildUser(createTestStore(), 'tester')
}
