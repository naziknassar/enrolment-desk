import { createPinia } from 'pinia'
import { i18n } from '@/i18n'

// The shared components expect the same translations and toast store as the dashboard.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createPinia()).use(i18n)
})
