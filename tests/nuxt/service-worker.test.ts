import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'
import installPromptPlugin from '~/plugins/install-prompt.client'
import serviceWorkerPlugin from '~/plugins/service-worker.client'
import { stubNavigator } from '../support/navigator'
import '../support/reset'

function run(plugin: unknown) {
  const app = useNuxtApp()
  const definition = plugin as { setup?: (a: unknown) => unknown } | ((a: unknown) => unknown)
  return app.runWithContext(() => (typeof definition === 'function' ? definition(app) : definition.setup!(app)))
}

afterEach(() => vi.useRealTimers())

describe('service worker plugin', () => {
  type Guard = (to: { fullPath: string; path: string }, from: { path: string }) => unknown

  function createContainer(registration: EventTarget, controller: unknown = {}) {
    const container = Object.assign(new EventTarget(), {
      controller,
      register: vi.fn(async () => registration),
    })
    stubNavigator({ onLine: true, serviceWorker: container })
    return container
  }

  function createRegistration(waiting: unknown = null) {
    return Object.assign(new EventTarget(), {
      waiting,
      installing: null as unknown,
      update: vi.fn(async () => undefined),
    })
  }

  function createWorker() {
    return Object.assign(new EventTarget(), { state: 'installing', postMessage: vi.fn() })
  }

  function serveBuild(id: string | null) {
    const fetch = vi.fn(async () =>
      id === null ? Promise.reject(new TypeError('offline')) : { ok: true, json: async () => ({ id }) },
    )
    vi.stubGlobal('fetch', fetch)
    return fetch
  }

  function currentBuild() {
    return useRuntimeConfig().app.buildId
  }

  function stubLocation() {
    const location = { ...window.location, assign: vi.fn(), reload: vi.fn() }
    vi.stubGlobal('location', location)
    return location
  }

  function hide() {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  }

  async function start() {
    const app = useNuxtApp()
    let guard: Guard = () => undefined
    vi.spyOn(useRouter(), 'beforeResolve').mockImplementation(((fn: Guard) => {
      guard = fn
      return () => undefined
    }) as never)
    const scope = effectScope()
    onTestFinished(() => scope.stop())
    await scope.run(() => run(serviceWorkerPlugin))
    await app.callHook('app:mounted', app.vueApp)
    await new Promise((r) => setTimeout(r, 0))
    return (to: string, from = '/') => guard({ fullPath: to, path: to.split('?')[0]! }, { path: from })
  }

  it('registers the service worker without caching its script', async () => {
    const container = createContainer(createRegistration())
    await start()
    expect(container.register).toHaveBeenCalledWith('/sw.js', { scope: '/', updateViaCache: 'none' })
  })

  it('checks for a new version when the app returns to the foreground, goes online or on a timer', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const registration = createRegistration()
    createContainer(registration)
    await start()

    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalledTimes(1))

    window.dispatchEvent(new Event('online'))
    await new Promise((r) => setTimeout(r, 20))
    expect(registration.update).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(31 * 60 * 1000)
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalledTimes(2))
  })

  it('skips the check while offline', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const registration = createRegistration()
    createContainer(registration)
    stubNavigator({ onLine: false })
    await start()
    await vi.advanceTimersByTimeAsync(31 * 60 * 1000)
    expect(registration.update).not.toHaveBeenCalled()
  })

  it('activates a waiting version at once when the page already runs it', async () => {
    serveBuild(currentBuild())
    const location = stubLocation()
    const waiting = createWorker()
    createContainer(createRegistration(waiting))
    const navigate = await start()

    await vi.waitFor(() => expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' }, []))
    expect(navigate('/settings')).toBeUndefined()
    expect(location.assign).not.toHaveBeenCalled()
    expect(location.reload).not.toHaveBeenCalled()
  })

  it('switches to a new version on the next page change, once it has taken over', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const registration = createRegistration()
    const container = createContainer(registration)
    const navigate = await start()

    const worker = createWorker()
    registration.installing = worker
    registration.dispatchEvent(new Event('updatefound'))
    worker.state = 'installed'
    registration.waiting = worker
    worker.dispatchEvent(new Event('statechange'))
    await new Promise((r) => setTimeout(r, 0))
    expect(worker.postMessage).not.toHaveBeenCalled()

    expect(navigate('/?list=abc')).toBeUndefined()
    expect(navigate('/settings?tab=data')).toBe(false)
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' }, [])
    expect(location.assign).not.toHaveBeenCalled()

    container.dispatchEvent(new Event('controllerchange'))
    expect(location.assign).toHaveBeenCalledExactlyOnceWith('/settings?tab=data')
  })

  it('moves on anyway when the new version never takes over', async () => {
    serveBuild('newer')
    const location = stubLocation()
    createContainer(createRegistration(createWorker()))
    const navigate = await start()
    await new Promise((r) => setTimeout(r, 0))

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    expect(navigate('/settings')).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(location.assign).toHaveBeenCalledExactlyOnceWith('/settings')
  })

  it('switches while the app is in the background unless someone is typing', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const waiting = createWorker()
    const container = createContainer(createRegistration(waiting))
    await start()
    await new Promise((r) => setTimeout(r, 0))

    const input = document.createElement('input')
    document.body.append(input)
    onTestFinished(() => input.remove())
    input.focus()
    hide()
    expect(waiting.postMessage).not.toHaveBeenCalled()

    input.blur()
    hide()
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' }, [])
    container.dispatchEvent(new Event('controllerchange'))
    expect(location.reload).toHaveBeenCalledOnce()
  })

  it('does not treat the first install as an update', async () => {
    const fetch = serveBuild('newer')
    const registration = createRegistration()
    createContainer(registration, null)
    const navigate = await start()

    const worker = createWorker()
    registration.installing = worker
    registration.dispatchEvent(new Event('updatefound'))
    worker.state = 'installed'
    worker.dispatchEvent(new Event('statechange'))
    await new Promise((r) => setTimeout(r, 0))

    expect(fetch).not.toHaveBeenCalled()
    expect(navigate('/settings')).toBeUndefined()
  })

  it('follows a new version that another tab activated', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const container = createContainer(createRegistration())
    const navigate = await start()

    container.dispatchEvent(new Event('controllerchange'))
    await new Promise((r) => setTimeout(r, 0))
    expect(navigate('/settings')).toBe(false)
    expect(location.assign).toHaveBeenCalledExactlyOnceWith('/settings')
  })

  it('stays put when a new worker takes over and the build cannot be checked', async () => {
    serveBuild(null)
    const container = createContainer(createRegistration())
    const navigate = await start()
    container.dispatchEvent(new Event('controllerchange'))
    await new Promise((r) => setTimeout(r, 0))
    expect(navigate('/settings')).toBeUndefined()
  })

  it('stays on the page when someone comes back before the new version takes over', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const waiting = createWorker()
    const container = createContainer(createRegistration(waiting))
    await start()
    await new Promise((r) => setTimeout(r, 0))

    hide()
    expect(waiting.postMessage).toHaveBeenCalledOnce()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    container.dispatchEvent(new Event('controllerchange'))
    expect(location.reload).not.toHaveBeenCalled()

    hide()
    expect(waiting.postMessage).toHaveBeenCalledTimes(2)
    container.dispatchEvent(new Event('controllerchange'))
    expect(location.reload).toHaveBeenCalledOnce()
  })

  it('keeps a task draft that is no longer focused', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const waiting = createWorker()
    createContainer(createRegistration(waiting))
    const navigate = await start()
    await new Promise((r) => setTimeout(r, 0))

    const draft = document.createElement('input')
    draft.dataset.draft = ''
    draft.value = 'Water the plants'
    document.body.append(draft)
    onTestFinished(() => draft.remove())
    hide()
    expect(waiting.postMessage).not.toHaveBeenCalled()
    expect(location.reload).not.toHaveBeenCalled()

    draft.value = ' '
    hide()
    expect(waiting.postMessage).toHaveBeenCalledOnce()
    expect(navigate('/settings')).toBeUndefined()
  })

  it('leaves a form alone in the background and lets running work finish before a page change', async () => {
    serveBuild('newer')
    const location = stubLocation()
    const waiting = createWorker()
    createContainer(createRegistration(waiting))
    const navigate = await start()
    await new Promise((r) => setTimeout(r, 0))

    const form = document.createElement('form')
    form.dataset.draft = ''
    document.body.append(form)
    onTestFinished(() => form.remove())
    hide()
    expect(waiting.postMessage).not.toHaveBeenCalled()

    delete form.dataset.draft
    form.dataset.working = ''
    hide()
    expect(waiting.postMessage).not.toHaveBeenCalled()
    expect(navigate('/settings')).toBeUndefined()

    delete form.dataset.working
    expect(navigate('/settings')).toBe(false)
    expect(waiting.postMessage).toHaveBeenCalledOnce()
    expect(location.reload).not.toHaveBeenCalled()
  })

  it('checks the build again later when it could not be checked on takeover', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const fetch = serveBuild(null)
    const location = stubLocation()
    const registration = createRegistration()
    const container = createContainer(registration)
    const navigate = await start()

    container.dispatchEvent(new Event('controllerchange'))
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    await new Promise((r) => setTimeout(r, 0))
    expect(navigate('/settings')).toBeUndefined()

    serveBuild('newer')
    vi.setSystemTime(Date.now() + 2 * 60 * 1000)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(navigate('/settings')).toBe(false))
    expect(registration.update).toHaveBeenCalled()
    expect(location.assign).toHaveBeenCalledExactlyOnceWith('/settings')
  })

  it('asks the server for the latest build when there is no service worker', async () => {
    serveBuild('newer')
    const location = stubLocation()
    stubNavigator({ onLine: true, serviceWorker: undefined })
    Reflect.deleteProperty(navigator, 'serviceWorker')
    const navigate = await start()

    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(navigate('/settings')).toBe(false))
    expect(location.assign).toHaveBeenCalledExactlyOnceWith('/settings')
  })
})

describe('install prompt plugin', () => {
  it('keeps the browser prompt for later and forgets it once the app is installed', async () => {
    const scope = effectScope()
    onTestFinished(() => scope.stop())
    scope.run(() => run(installPromptPlugin))

    const event = new Event('beforeinstallprompt', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(useInstallPrompt().value).toBe(event)

    window.dispatchEvent(new Event('appinstalled'))
    expect(useInstallPrompt().value).toBeNull()
    expect(useState('time-tracker-install-done').value).toBe(true)
  })
})
