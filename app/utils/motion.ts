const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const UNSAFE_NAME_RE = /[^\w-]/g

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION_QUERY).matches
}

export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth'
}

export async function withViewTransition(kind: string, update: () => Promise<void>): Promise<void> {
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) return update()

  const root = document.documentElement
  root.dataset.transition = kind
  const transition = document.startViewTransition(update)
  void transition.finished.finally(() => {
    if (root.dataset.transition === kind) delete root.dataset.transition
  })
  await transition.updateCallbackDone
}

export function transitionName(prefix: string, rkey: string): string {
  return `${prefix}-${rkey.replace(UNSAFE_NAME_RE, '_')}`
}
