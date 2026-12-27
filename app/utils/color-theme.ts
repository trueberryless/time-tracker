export const THEMES = [
  'default',
  'palette',
  'amethyst',
  'sapphire',
  'emerald',
  'ruby',
  'coral',
  'amber',
  'daylight',
  'midnight',
] as const

export function useColorTheme() {
  return useState<Theme>('time-tracker-theme', () => 'default')
}

export function applyColorTheme(theme: Theme) {
  useColorTheme().value = theme
  const { classList } = document.documentElement
  for (const name of THEMES) classList.remove(name)
  if (theme !== 'default') classList.add(theme)

  try {
    localStorage.setItem(COLOR_THEME_KEY, theme)
  } catch {}
}

export function getColorThemeBootScript(): string {
  return `try{var t=localStorage.getItem(${JSON.stringify(COLOR_THEME_KEY)});if(t&&t!=='default'&&${JSON.stringify(THEMES)}.includes(t))document.documentElement.classList.add(t)}catch(e){}`
}

export type Theme = (typeof THEMES)[number]
