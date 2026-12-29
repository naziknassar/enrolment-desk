import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { themeScript } from '../shared/themeScript'

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))

// The public application site. Rendered on the server so it loads fast and can be found by search.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  telemetry: false,
  devtools: { enabled: false },
  // "@" points at the dashboard's source, so both sites share components, styles and wording.
  alias: { '@': root('src'), '@shared': root('shared') },
  css: ['~/assets/apply.css'],
  vite: { plugins: [tailwindcss()] },
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
      script: [{ innerHTML: themeScript, tagPosition: 'head' }],
    },
  },
})
