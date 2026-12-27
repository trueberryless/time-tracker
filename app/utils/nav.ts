export const NAV_ITEMS = [
  { icon: 'i-lucide-layout-dashboard', label: 'nav.dashboard', to: '/' },
  { icon: 'i-lucide-folder', label: 'nav.projects', to: '/projects' },
  { icon: 'i-lucide-list-checks', label: 'nav.tasks', to: '/tasks' },
  { icon: 'i-lucide-calendar-clock', label: 'nav.sessions', to: '/sessions' },
] as const

export function isNavActive(to: string, path: string): boolean {
  return to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`)
}
