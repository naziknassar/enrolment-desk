import { ref, watchEffect } from 'vue'
import { STORAGE_KEYS } from '@/config'

export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

// There is no storage while a page is rendered on the server.
const inBrowser = typeof window !== 'undefined'

const readTheme = (): Theme =>
  THEMES.find((theme) => inBrowser && theme === localStorage.getItem(STORAGE_KEYS.theme)) ??
  'system'

const theme = ref<Theme>(readTheme())
let started = false

export function useTheme() {
  if (!started && inBrowser) {
    started = true
    const system = matchMedia('(prefers-color-scheme: dark)')
    const systemDark = ref(system.matches)
    system.addEventListener('change', (event) => (systemDark.value = event.matches))

    watchEffect(() => {
      localStorage.setItem(STORAGE_KEYS.theme, theme.value)
      const dark = theme.value === 'dark' || (theme.value === 'system' && systemDark.value)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    })
  }
  return { theme }
}
