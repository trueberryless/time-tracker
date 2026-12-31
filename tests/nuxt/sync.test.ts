import { ScopeError } from 'airspace'
import { describe, expect, it, vi } from 'vitest'

import type { RecordValues } from '~/utils/records'

import { createFakeStorage, type FakeStorage } from '../support/airspace'
import { signIn } from '../support/session'
import { createTestStore } from '../support/user'

async function fillStore() {
  await commitChanges(toChanges(createTestStore()))
}

function getValues() {
  return useStoreValues().value
}

async function getPending() {
  return getDb().outbox.count()
}

describe('syncNow', () => {
  it('uploads the data of this device to the private space', async () => {
    const { storage } = await signIn()
    await fillStore()
    await syncNow()

    expect([...storage.vault.session.keys()]).toEqual(['session-a', 'session-b'])
    expect(storage.public.project.size).toBe(0)
    expect(await getPending()).toBe(0)
    expect(useSync().status.value).toBe('saved')
  })

  it('downloads the data of another device', async () => {
    const vault = createFakeStorage()
    vault.preferences.set('self', { storageId: 'x', updatedAt: '2026-01-01T00:00:00.000Z', username: 'Remote' })
    vault.project.set('project-r', createTestStore().project['project-a']!)
    await signIn({ vault })
    await syncNow()

    expect(Object.keys(getValues().project)).toEqual(['project-r'])
    expect(useTrackerUser().value.username).toBe('Remote')
  })

  it('keeps changes on the device while offline and sends them later', async () => {
    const { storage } = await signIn()
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    await fillStore()
    await syncNow()

    expect(storage.vault.project.size).toBe(0)
    expect(await getPending()).toBeGreaterThan(0)
    await reloadStore()
    expect(Object.keys(getValues().project)).toEqual(['project-a'])

    vi.restoreAllMocks()
    window.dispatchEvent(new Event('online'))
    await syncNow()
    expect(storage.vault.project.size).toBe(1)
  })

  it('retries after a failure without losing anything', async () => {
    const airspace = await signIn()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await fillStore()
    airspace.vault.batch.mockRejectedValueOnce(new Error('The network is unreachable.'))
    await syncNow()
    expect(useSync().status.value).toBe('failed')
    expect(await getPending()).toBeGreaterThan(0)

    await syncNow()
    expect(useSync().status.value).toBe('saved')
    expect(airspace.storage.vault.project.size).toBe(1)
  })

  it('sends an edit made while the previous version was on its way', async () => {
    const airspace = await signIn()
    await fillStore()
    const batch = airspace.vault.batch.getMockImplementation()!
    airspace.vault.batch.mockImplementationOnce(async (build) => {
      await updateTask({ ...useTrackerUser().value.projects[0]!.tasks[0]!, name: 'Edited meanwhile' })
      await batch(build)
    })
    await syncNow()
    await syncNow()

    expect(airspace.storage.vault.task.get('task-a')).toMatchObject({ name: 'Edited meanwhile' })
  })

  it('falls back to the device when the permission is missing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const airspace = await signIn()
    airspace.vault.manage.ensure.mockRejectedValue(
      Object.assign(Object.create(ScopeError.prototype) as Error, { message: 'scope' }),
    )
    await fillStore()
    await syncNow()

    expect(useVaultAccess().value).toBe('missing')
    expect(useSync().target.value).toBe('device')
    expect(await getPending()).toBeGreaterThan(0)
  })

  it('reports when the device can not save', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(getDb(), 'transaction').mockRejectedValueOnce(new Error('QuotaExceededError'))
    await addProject({ ...createProject(), name: 'Garden' })

    expect(useStoreError().value).toBe(true)
    expect(useTrackerUser().value.projects).toHaveLength(1)
  })

  it('stores nothing in the account without private storage or an opt-in', async () => {
    const { storage } = await signIn({ supported: false })
    await fillStore()
    await syncNow()

    expect(useSync().status.value).toBe('device')
    expect(storage.public.project.size).toBe(0)
    expect(storage.vault.project.size).toBe(0)
  })
})

describe('sync after a full comparison', () => {
  async function setUp() {
    const airspace = await signIn()
    await fillStore()
    await syncNow()
    airspace.vault.session.list.mockClear()
    return airspace
  }

  function getTask() {
    return useTrackerUser().value.projects[0]!.tasks[0]!
  }

  function editRemote<C extends 'session' | 'task'>(
    storage: FakeStorage,
    collection: C,
    rkey: string,
    changes: Partial<RecordValues[C]>,
  ) {
    const value = storage[collection].get(rkey)!
    storage[collection].set(rkey, { ...value, ...changes, updatedAt: stamp() } as RecordValues[C])
  }

  it('sends a change without downloading everything', async () => {
    const { storage, vault } = await setUp()
    await updateTask({ ...getTask(), name: 'Weeding' })
    await syncNow()

    expect(storage.vault.task.get('task-a')).toMatchObject({ name: 'Weeding' })
    expect(vault.session.list).not.toHaveBeenCalled()
    expect(await getPending()).toBe(0)
  })

  it('downloads nothing when there is nothing to send', async () => {
    const { vault } = await setUp()
    await syncNow()

    expect(vault.session.list).not.toHaveBeenCalled()
    expect(vault.task.get).not.toHaveBeenCalled()
  })

  it('compares everything again after a while', async () => {
    const { storage } = await setUp()
    editRemote(storage.vault, 'task', 'task-a', { name: 'Elsewhere' })
    vi.useFakeTimers({ now: Date.now() + 5 * 60 * 1000, toFake: ['Date'] })
    await syncNow()

    expect(getValues().task['task-a']).toMatchObject({ name: 'Elsewhere' })
  })

  it('compares everything again when asked to', async () => {
    const { storage } = await setUp()
    storage.vault.session.delete('session-a')
    requireFullSync()
    await syncNow()

    expect(getValues().session['session-a']).toBeUndefined()
  })

  it('merges an edit of the same record made on another device', async () => {
    const { storage } = await setUp()
    editRemote(storage.vault, 'task', 'task-a', { description: 'Elsewhere' })
    await updateTask({ ...getTask(), name: 'Weeding' })
    await syncNow()

    const merged = { description: 'Elsewhere', name: 'Weeding' }
    expect(storage.vault.task.get('task-a')).toMatchObject(merged)
    expect(getValues().task['task-a']).toMatchObject(merged)
  })

  it('keeps a record that was deleted elsewhere but edited here, with its task', async () => {
    const { storage } = await setUp()
    for (const collection of ['project', 'task', 'session'] as const) storage.vault[collection].clear()
    await commitChanges([
      { collection: 'session', rkey: 'session-a', value: { ...getValues().session['session-a']!, updatedAt: stamp() } },
    ])
    await syncNow()

    expect([...storage.vault.session.keys()]).toEqual(['session-a'])
    expect(storage.vault.task.has('task-a')).toBe(true)
    expect(storage.vault.project.has('project-a')).toBe(true)
    expect(getValues().session['session-b']).toBeUndefined()
  })

  it('brings back a task that was deleted elsewhere when time was added to it here', async () => {
    const { storage } = await setUp()
    storage.vault.task.delete('task-a')
    storage.vault.session.delete('session-a')
    await commitChanges([
      { collection: 'session', rkey: 'session-new', value: { ...getValues().session['session-a']! } },
    ])
    await syncNow()

    expect(storage.vault.task.has('task-a')).toBe(true)
    expect(storage.vault.session.has('session-new')).toBe(true)
    expect(storage.vault.session.has('session-a')).toBe(false)
  })

  it('keeps a task another device added time to when it is deleted here', async () => {
    const { storage } = await setUp()
    const session = storage.vault.session.get('session-a')!
    storage.vault.session.set('session-remote', { ...session })
    await commitChanges([
      { collection: 'session', rkey: 'session-a', value: null },
      { collection: 'task', rkey: 'task-a', value: null },
    ])
    await syncNow()

    expect(storage.vault.task.has('task-a')).toBe(true)
    expect(storage.vault.session.has('session-remote')).toBe(true)
    expect(storage.vault.session.has('session-a')).toBe(false)
  })

  it('deletes a session unless it was edited elsewhere since', async () => {
    const { storage, vault } = await setUp()
    await commitChanges([{ collection: 'session', rkey: 'session-a', value: null }])
    await syncNow()

    expect(storage.vault.session.has('session-a')).toBe(false)

    await commitChanges([{ collection: 'session', rkey: 'session-b', value: null }])
    vi.useFakeTimers({ now: Date.now() + 1000, toFake: ['Date'] })
    editRemote(storage.vault, 'session', 'session-b', { description: 'Elsewhere' })
    await syncNow()

    expect(getValues().session['session-b']).toMatchObject({ description: 'Elsewhere' })
    expect(storage.vault.session.has('session-b')).toBe(true)
    expect(vault.session.list).not.toHaveBeenCalled()
  })

  it('stops a timer started on another device when one starts here', async () => {
    const { storage } = await setUp()
    const session = getValues().session['session-a']!
    const start = new Date(Date.now() - 2000).toISOString()
    storage.vault.session.set('session-remote', { ...session, end: undefined, start })
    await commitChanges([
      { collection: 'session', rkey: 'session-new', value: { ...session, end: undefined, start: stamp() } },
    ])
    await syncNow()

    expect(storage.vault.session.get('session-remote')).toMatchObject({ end: expect.any(String) })
  })

  it('uploads everything after the storage was set up again elsewhere', async () => {
    const { storage } = await setUp()
    for (const records of Object.values(storage.vault)) records.clear()
    storage.vault.preferences.set('self', { storageId: 'other', updatedAt: stamp() })
    await updateTask({ ...getTask(), name: 'Weeding' })
    await syncNow()

    expect([...storage.vault.session.keys()].toSorted()).toEqual(['session-a', 'session-b'])
  })

  it('uploads public records again when public storage is turned back on', async () => {
    const { storage } = await signIn({ supported: false })
    await fillStore()
    await enablePublicStorage()
    await disablePublicStorage()
    await enablePublicStorage()

    expect(storage.public.session.size).toBe(2)
  })
})

describe('public storage', () => {
  it('writes public records after the opt-in and deletes them again', async () => {
    const { storage } = await signIn({ supported: false })
    await fillStore()
    await enablePublicStorage()
    expect(storage.public.session.size).toBe(2)
    expect(readPublicOptIn('did:plc:me')).toBe(true)

    await disablePublicStorage()
    expect(Object.values(storage.public).every((records) => records.size === 0)).toBe(true)
    expect(readPublicOptIn('did:plc:me')).toBe(false)
    expect(Object.keys(getValues().project)).toEqual(['project-a'])
  })

  it('moves to the private space once the PDS supports it', async () => {
    const { storage } = await signIn({ supported: false })
    await fillStore()
    await enablePublicStorage()
    useSpacesSupport().supported.value = true
    await syncNow()

    expect(storage.vault.session.size).toBe(2)
    expect(storage.public.session.size).toBe(0)
  })
})

describe('guest data', () => {
  it('moves into an empty account', async () => {
    await openProfile('guest')
    await fillStore()
    await signIn()
    await syncNow()
    await offerGuestData()

    expect(Object.keys(getValues().project)).toEqual(['project-a'])
    await openProfile('guest')
    expect(Object.keys(getValues().project)).toEqual([])
  })

  it('is offered when the account already has projects', async () => {
    await openProfile('guest')
    await fillStore()
    await signIn()
    await addProject({ ...createProject(), id: 'project-mine', name: 'Mine' })
    await offerGuestData()
    expect(useGuestData().value).toBe(1)

    await adoptGuestData()
    expect(Object.keys(getValues().project).toSorted()).toEqual(['project-a', 'project-mine'])
    expect(useGuestData().value).toBe(0)
  })
})

describe('useDeleteAllData', () => {
  it('deletes the private space, public records and the device copy', async () => {
    const { storage, vault } = await signIn()
    await fillStore()
    await syncNow()
    await useDeleteAllData().deleteAll()

    expect(vault.manage.delete).toHaveBeenCalled()
    expect(storage.vault.project.size).toBe(0)
    expect(Object.keys((await withDb('did:plc:me', readValues)).project)).toEqual([])
  })
})
