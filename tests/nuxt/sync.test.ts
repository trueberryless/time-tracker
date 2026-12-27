import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createTestUser } from '../support/user'

describe('connectAccount', () => {
  beforeEach(() => {
    localStorage.clear()
    useTrackerUser().value = null
  })

  afterEach(() => {
    vi.useRealTimers()
    setAirspaceClient(null)
  })

  it('loads the remote data into the app', async () => {
    const remote = userToRecordSet({ ...createTestUser(), username: 'remote-name' })
    const identity = useSignedIn('did:plc:load')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)

    await connectAccount(identity)

    expect(useTrackerUser().value?.username).toBe('remote-name')
    expect(useTrackerUser().value?.projects.map((project) => project.name)).toEqual(['Alpha'])
  })

  it('keeps the remote settings when the first load fails', async () => {
    vi.useFakeTimers()
    const remote = userToRecordSet({ ...createTestUser(), username: 'remote-name' })
    const identity = useSignedIn('did:plc:retry')
    setAirspaceClient(createFakeAirspace(remote, { failingLoads: 1 }) as unknown as TrackerAirspace)

    await connectAccount(identity)
    expect(useSyncState().status.value).toBe('failed')

    await vi.advanceTimersByTimeAsync(5000)

    expect(remote.settings.self?.username).toBe('remote-name')
    expect(useTrackerUser().value?.username).toBe('remote-name')
    expect(useTrackerUser().value?.projects.map((project) => project.name)).toEqual(['Alpha'])
  })

  it('keeps changes made while the remote data is loading', async () => {
    const remote = userToRecordSet({ ...createTestUser(), username: 'remote-name' })
    const identity = useSignedIn('did:plc:race')
    let releaseLoad!: () => void
    const loadGate = new Promise<void>((resolve) => (releaseLoad = resolve))
    writeLocalJson(getAccountDataKey(identity.did), {
      synced: remote,
      user: { ...createTestUser(), id: identity.did, username: 'remote-name' },
    })
    showCachedAccount(identity.did)
    setAirspaceClient(createFakeAirspace(remote, { loadGate }) as unknown as TrackerAirspace)

    const connecting = connectAccount(identity)
    await Promise.resolve()
    updateUser((draft) => {
      draft.projects.push({ ...createProject(), id: 'project-new', name: 'Added while loading' })
    })
    releaseLoad()
    await connecting

    expect(useTrackerUser().value?.projects.map((project) => project.name)).toContain('Added while loading')
    expect(remote.project['project-new']).toMatchObject({ name: 'Added while loading' })
  })
})

describe('switching where an account stores its data', () => {
  afterEach(() => {
    vi.useRealTimers()
    setAirspaceClient(null)
  })

  it('uploads the local data again when the private space is empty', async () => {
    const remote = createEmptyRecordSet()
    const identity = useCachedAccount('did:plc:empty')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)

    await connectAccount(identity)

    expect(getShownProjects()).toEqual(['Alpha'])
    expect(readStoredProjects(identity.did)).toEqual(['Alpha'])
    expect(remote).toEqual(syncedRecordsOf(identity.did))
    expect(Object.keys(remote.session)).toEqual(['session-a', 'session-b'])
  })

  it('keeps the local data when another device already set up the new space', async () => {
    const remote = createEmptyRecordSet()
    remote.settings.self = userToRecordSet(createTestUser()).settings.self!
    remote.visit['visit-other'] = { time: '2026-02-01T00:00:00.000Z' }
    const identity = useCachedAccount('did:plc:second')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)

    await connectAccount(identity)

    expect(getShownProjects()).toEqual(['Alpha'])
    expect(Object.keys(remote.project)).toEqual(['project-a'])
    expect(Object.keys(remote.visit)).toContain('visit-other')
  })

  it('keeps public data that an outdated private space does not have', async () => {
    const remote = userToRecordSet(createTestUser())
    remote.project = {}
    remote.task = {}
    remote.session = {}
    const identity = useCachedAccount('did:plc:outdated', { syncedTarget: 'public' })
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)

    await connectAccount(identity)

    expect(getShownProjects()).toEqual(['Alpha'])
    expect(Object.keys(remote.project)).toEqual(['project-a'])
  })

  it('still removes projects that another device deleted', async () => {
    const remote = userToRecordSet(createTestUser())
    remote.project = {}
    remote.task = {}
    remote.session = {}
    const identity = useCachedAccount('did:plc:deleted', { syncedTarget: 'vault' })
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)

    await connectAccount(identity)

    expect(getShownProjects()).toEqual([])
    expect(remote.project).toEqual({})
  })
})

describe('flushChanges', () => {
  afterEach(() => {
    vi.useRealTimers()
    setAirspaceClient(null)
  })

  it('creates, updates and deletes records', async () => {
    const remote = userToRecordSet(createTestUser())
    const identity = useCachedAccount('did:plc:write')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)
    await connectAccount(identity)

    updateUser((draft) => {
      draft.projects[0]!.name = 'Renamed'
      draft.projects[0]!.tasks.pop()
      draft.projects.push({ ...createProject(), id: 'project-new', name: 'New' })
    })
    await flushChanges()

    expect(useSyncState().status.value).toBe('idle')
    expect(remote.project['project-a']).toMatchObject({ name: 'Renamed' })
    expect(remote.project['project-new']).toMatchObject({ name: 'New' })
    expect(Object.keys(remote.task)).toEqual(['task-a'])
  })

  it('stores the data as public records after the opt-in', async () => {
    const remote = createEmptyRecordSet()
    const identity = useCachedAccount('did:plc:public')
    setAirspaceClient(createFakeAirspace(remote, { supportsSpaces: false }) as unknown as TrackerAirspace)
    await connectAccount(identity)
    expect(useSyncState().target.value).toBe('device')
    expect(remote).toEqual(createEmptyRecordSet())

    await enablePublicStorage(identity.did)

    expect(useSyncState().status.value).toBe('idle')
    expect(Object.keys(remote.project)).toEqual(['project-a'])
    expect(remote.settings.self).toMatchObject({ username: 'tester' })
  })

  it('recovers when another device created the same record first', async () => {
    vi.useFakeTimers()
    const remote = userToRecordSet(createTestUser())
    const identity = useCachedAccount('did:plc:conflict')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)
    await connectAccount(identity)

    remote.project['project-new'] = { name: 'Remote', position: 1, priority: 'low', status: 'planned' }
    updateUser((draft) => {
      draft.projects.push({ ...createProject(), id: 'project-new', name: 'Local' })
    })
    await vi.waitFor(() => expect(useSyncState().status.value).toBe('failed'))

    await vi.advanceTimersByTimeAsync(5000)

    expect(useSyncState().status.value).toBe('idle')
    expect(remote.project['project-new']).toMatchObject({ name: 'Local' })
  })
})

describe('refreshFromRemote', () => {
  afterEach(() => {
    vi.useRealTimers()
    setAirspaceClient(null)
  })

  it('picks up changes made on another device', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    localStorage.clear()
    useTrackerUser().value = null
    const remote = userToRecordSet({ ...createTestUser(), username: 'remote-name' })
    const identity = useSignedIn('did:plc:refresh')
    setAirspaceClient(createFakeAirspace(remote) as unknown as TrackerAirspace)
    await connectAccount(identity)

    remote.project['project-other'] = { name: 'From another device', position: 5, priority: 'low', status: 'planned' }
    vi.advanceTimersByTime(2 * 60 * 1000)
    await refreshFromRemote(identity)

    expect(useTrackerUser().value?.projects.map((project) => project.name)).toContain('From another device')
    expect(useTrackerUser().value?.projects.map((project) => project.name)).toContain('Alpha')
  })
})

describe('adoptAccountCacheFromOtherTab', () => {
  it('shows the data another tab stored', () => {
    const identity = useSignedIn('did:plc:tabs')
    writeLocalJson(getAccountDataKey(identity.did), {
      synced: createEmptyRecordSet(),
      user: { ...createTestUser(), id: identity.did, username: 'other-tab' },
    })

    adoptAccountCacheFromOtherTab(identity.did)

    expect(useTrackerUser().value?.username).toBe('other-tab')
  })
})

function useSignedIn(did: string): AuthUser {
  const identity = { did, handle: 'tester.test' }
  useAuthUser().value = identity
  return identity
}

function useCachedAccount(did: string, cache: { syncedTarget?: SyncTarget } = {}): AuthUser {
  localStorage.clear()
  useTrackerUser().value = null
  const user = { ...createTestUser(), id: did }
  writeLocalJson(getAccountDataKey(did), { ...cache, synced: userToRecordSet(user), user })
  showCachedAccount(did)
  return useSignedIn(did)
}

function getShownProjects() {
  return useTrackerUser().value?.projects.map((project) => project.name)
}

function readStoredCache(did: string) {
  return readLocalJson(getAccountDataKey(did)) as { synced: RecordSet; user: User }
}

function readStoredProjects(did: string) {
  return readStoredCache(did).user.projects.map((project) => project.name)
}

function syncedRecordsOf(did: string) {
  return readStoredCache(did).synced
}

function createFakeAirspace(remote: RecordSet, options: FakeAirspaceOptions = {}) {
  let failingLoads = options.failingLoads ?? 0

  function createCollection(name: Exclude<RecordCollection, 'settings'>) {
    return {
      list: async () => {
        await options.loadGate
        if (name === 'project' && failingLoads > 0) {
          failingLoads--
          throw new Error('The network is unreachable.')
        }
        return Object.entries(remote[name]).map(([rkey, value]) => ({ rkey, value: { ...value } }))
      },
    }
  }

  const settings = {
    get: async () => (remote.settings.self ? { value: { ...remote.settings.self } } : null),
    put: async (value: RecordValue) => {
      remote.settings.self = value
    },
  }

  function assertExists(collection: RecordCollection, rkey: string) {
    if (!(rkey in remote[collection])) throw new Error(`Could not find a record with key: ${collection}/${rkey}`)
  }

  function createBuilder(writes: (() => void)[]) {
    return new Proxy(
      {},
      {
        get: (_, collection: RecordCollection) => ({
          create: (value: RecordValue, { rkey }: { rkey: string }) =>
            writes.push(() => {
              if (rkey in remote[collection]) throw new Error(`Record already exists: ${collection}/${rkey}`)
              remote[collection][rkey] = value
            }),
          delete: (rkey = SETTINGS_RKEY) =>
            writes.push(() => {
              assertExists(collection, rkey)
              delete remote[collection][rkey]
            }),
          put: (...args: [string, RecordValue] | [RecordValue]) =>
            writes.push(() => {
              const [rkey, value] = args.length === 2 ? args : [SETTINGS_RKEY, args[0]]
              assertExists(collection, rkey)
              remote[collection][rkey] = value
            }),
        }),
      },
    )
  }

  async function batch(build: (value: unknown) => void) {
    const writes: (() => void)[] = []
    build(createBuilder(writes))
    const before = cloneRecordSet(remote)
    try {
      for (const write of writes) write()
    } catch (error) {
      Object.assign(remote, before)
      throw error
    }
  }

  const collections = {
    project: createCollection('project'),
    session: createCollection('session'),
    settings,
    task: createCollection('task'),
    visit: createCollection('visit'),
  }

  return {
    ...collections,
    batch,
    blobs: { upload: async () => ({ blob: {} }), url: async () => null },
    identity: async () => ({ did: 'did:plc:fake', handle: 'tester.test', service: 'https://pds.test' }),
    vault: {
      ...collections,
      batch,
      blobs: { url: async () => null },
      manage: { ensure: async () => ({}) },
      supported: async () => options.supportsSpaces ?? true,
    },
  }
}

interface FakeAirspaceOptions {
  failingLoads?: number
  loadGate?: Promise<void>
  supportsSpaces?: boolean
}
