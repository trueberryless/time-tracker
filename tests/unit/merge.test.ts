import { describe, expect, it } from 'vitest'

import type { OutboxOp } from '~/utils/db'
import { outboxKey } from '~/utils/db'
import type { RemoteMaps, RowMaps, SyncPlan } from '~/utils/merge'
import { createRowMaps, mergeRecord, planSync } from '~/utils/merge'
import type { CollectionName, ProjectValue, RecordValue, SessionValue, TaskValue } from '~/utils/records'

const T = (hour: number) => `2026-01-05T${String(hour).padStart(2, '0')}:00:00.000Z`
const NOW = T(23)

const PROJECT: ProjectValue = { createdAt: T(1), name: 'Alpha', priority: 'medium', status: 'planned' }
const TASK: TaskValue = { createdAt: T(1), name: 'Build', priority: 'medium', project: 'p', status: 'todo' }
const SESSION: SessionValue = { createdAt: T(2), end: T(3), flow: 'good', start: T(2), task: 't' }

let storages = 0

class Device {
  local: RowMaps = createRowMaps()
  queued = new Map<string, OutboxOp>()

  put(collection: CollectionName, rkey: string, value: RecordValue, queuedAt = NOW) {
    const key = outboxKey(collection, rkey)
    this.local[collection].set(rkey, { ...this.local[collection].get(rkey), rkey, value })
    this.queued.set(key, { collection, key, op: 'put', queuedAt, rkey })
  }

  remove(collection: CollectionName, rkey: string, queuedAt = NOW) {
    const key = outboxKey(collection, rkey)
    this.local[collection].delete(rkey)
    this.queued.set(key, { collection, key, op: 'delete', queuedAt, rkey })
  }

  sync(remote: RemoteMaps): SyncPlan {
    const plan = planSync({
      local: this.local,
      newStorageId: `storage-${++storages}`,
      now: NOW,
      queued: this.queued,
      remote,
    })
    for (const { collection, op, rkey, value } of plan.pushes) {
      if (op === 'delete') remote[collection].delete(rkey)
      else {
        expect(remote[collection].has(rkey) || collection === 'preferences').toBe(op === 'put')
        remote[collection].set(rkey, value!)
      }
      const row = plan.rows[collection].get(rkey)
      if (row) row.base = value
    }
    this.local = plan.rows
    this.queued.clear()
    return plan
  }

  names(collection: 'project' | 'task') {
    return [...this.local[collection].values()].map((row) => (row.value as ProjectValue).name)
  }
}

function createRemote(): RemoteMaps {
  return { preferences: new Map(), project: new Map(), session: new Map(), task: new Map(), visit: new Map() }
}

function createSyncedDevices() {
  const remote = createRemote()
  const a = new Device()
  const b = new Device()
  a.put('project', 'p', PROJECT)
  a.put('task', 't', TASK)
  a.put('session', 's', SESSION)
  a.sync(remote)
  b.sync(remote)
  return { a, b, remote }
}

function expectSame(a: Device, b: Device, remote: RemoteMaps) {
  const plain = (device: Device) =>
    Object.fromEntries(
      Object.entries(device.local).map(([collection, rows]) => [
        collection,
        Object.fromEntries([...rows.values()].map((row) => [row.rkey, row.value])),
      ]),
    )
  expect(plain(a)).toEqual(plain(b))
  expect(plain(a)).toEqual(
    Object.fromEntries(Object.entries(remote).map(([collection, rows]) => [collection, Object.fromEntries(rows)])),
  )
}

describe('mergeRecord', () => {
  it('keeps changes to different fields from both sides', () => {
    const mine = { ...SESSION, description: 'Notes', updatedAt: T(9) }
    const theirs = { ...SESSION, end: T(5), updatedAt: T(8) }

    expect(mergeRecord(SESSION, mine, theirs)).toEqual({
      ...SESSION,
      description: 'Notes',
      end: T(5),
      updatedAt: T(9),
    })
  })

  it('lets the newer side win when both changed the same field', () => {
    const mine = { ...PROJECT, name: 'Mine', updatedAt: T(8) }
    const theirs = { ...PROJECT, name: 'Theirs', updatedAt: T(9) }

    expect(mergeRecord(PROJECT, mine, theirs).name).toBe('Theirs')
    expect(mergeRecord(PROJECT, theirs, mine).name).toBe('Theirs')
  })

  it('keeps a removed field removed', () => {
    const base = { ...PROJECT, archivedAt: T(4) }

    expect(mergeRecord(base, { ...PROJECT, updatedAt: T(9) }, { ...base, name: 'New' })).toEqual({
      ...PROJECT,
      name: 'New',
      updatedAt: T(9),
    })
  })

  it('takes the newer record without a common base', () => {
    const mine = { ...PROJECT, name: 'Mine', updatedAt: T(8) }

    expect(mergeRecord(undefined, mine, PROJECT)).toBe(mine)
    expect(mergeRecord(undefined, PROJECT, mine)).toBe(mine)
  })
})

describe('planSync', () => {
  it('brings two devices to the same data', () => {
    const { a, b, remote } = createSyncedDevices()
    a.put('project', 'p', { ...PROJECT, name: 'Renamed', updatedAt: T(10) })
    b.put('project', 'p', { ...PROJECT, status: 'completed', updatedAt: T(11) })
    b.put('session', 's2', { ...SESSION, end: T(12), start: T(11) })

    a.sync(remote)
    b.sync(remote)
    a.sync(remote)

    expectSame(a, b, remote)
    expect(remote.project.get('p')).toMatchObject({ name: 'Renamed', status: 'completed' })
    expect(remote.session.size).toBe(2)
  })

  it('does not write anything when nothing changed', () => {
    const { a, b, remote } = createSyncedDevices()

    expect(a.sync(remote).pushes).toEqual([])
    expect(b.sync(remote).pushes).toEqual([])
  })

  it('does not let an old offline edit replace a newer one', () => {
    const { a, b, remote } = createSyncedDevices()
    a.put('project', 'p', { ...PROJECT, name: 'Old', updatedAt: T(5) }, T(5))
    b.put('project', 'p', { ...PROJECT, name: 'Newer', updatedAt: T(6) }, T(6))
    b.sync(remote)
    a.sync(remote)

    expect(remote.project.get('p')).toMatchObject({ name: 'Newer' })
  })

  it('removes records another device deleted', () => {
    const { a, b, remote } = createSyncedDevices()
    for (const [collection, rkey] of [
      ['session', 's'],
      ['task', 't'],
      ['project', 'p'],
    ] as const)
      a.remove(collection, rkey)
    a.sync(remote)
    b.sync(remote)

    expect(remote.project.size).toBe(0)
    expectSame(a, b, remote)
  })

  it('drops a deletion when the record was edited later', () => {
    const { a, b, remote } = createSyncedDevices()
    a.remove('session', 's', T(5))
    b.put('session', 's', { ...SESSION, description: 'Important', updatedAt: T(6) }, T(6))
    b.sync(remote)
    a.sync(remote)

    expect(a.local.session.get('s')?.value).toMatchObject({ description: 'Important' })
    expectSame(a, b, remote)
  })

  it('brings a deleted project back when another device tracked time in it', () => {
    const { a, b, remote } = createSyncedDevices()
    b.put('session', 's2', { ...SESSION, end: T(12), start: T(11) })
    a.remove('session', 's')
    a.remove('task', 't')
    a.remove('project', 'p')
    a.sync(remote)
    b.sync(remote)
    a.sync(remote)

    expect(a.names('project')).toEqual(['Alpha'])
    expect(a.names('task')).toEqual(['Build'])
    expect([...remote.session.keys()]).toEqual(['s2'])
    expectSame(a, b, remote)
  })

  it('cancels a deletion when unknown time shows up in the project', () => {
    const { a, b, remote } = createSyncedDevices()
    a.remove('session', 's')
    a.remove('task', 't')
    a.remove('project', 'p')
    b.put('session', 's2', { ...SESSION, end: T(12), start: T(11) })
    b.sync(remote)
    a.sync(remote)
    b.sync(remote)

    expect(a.names('project')).toEqual(['Alpha'])
    expect([...remote.session.keys()]).toEqual(['s2'])
    expectSame(a, b, remote)
  })

  it('uploads everything again when the storage was replaced', () => {
    const { a, b } = createSyncedDevices()
    const remote = createRemote()
    b.local = createRowMaps()
    b.sync(remote)
    a.sync(remote)
    b.sync(remote)

    expect(b.names('project')).toEqual(['Alpha'])
    expectSame(a, b, remote)
  })

  it('syncs the deletion of the only project', () => {
    const remote = createRemote()
    const a = new Device()
    const b = new Device()
    a.put('project', 'p', PROJECT)
    a.sync(remote)
    b.sync(remote)
    a.remove('project', 'p')
    a.sync(remote)
    b.sync(remote)

    expect(b.names('project')).toEqual([])
  })

  it('keeps only the newest timer running and ends the other one when it started', () => {
    const { a, b, remote } = createSyncedDevices()
    const { end: _end, ...running } = SESSION
    a.put('session', 'a', { ...running, start: T(9) })
    b.put('session', 'b', { ...running, start: T(10) })
    a.sync(remote)
    const plan = b.sync(remote)
    a.sync(remote)

    expect(plan.stopped).toEqual(['a'])
    expect(remote.session.get('a')).toMatchObject({ end: T(10) })
    expect(remote.session.get('b')).not.toHaveProperty('end')
    expectSame(a, b, remote)
  })
})
