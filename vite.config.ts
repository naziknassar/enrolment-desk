/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { themeScript } from './shared/themeScript.ts'
import en from './src/i18n/en.ts'

// The install screen is drawn by the system, which cannot read the CSS tokens.
const BRAND = '#4f46e5'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    // Makes the dashboard installable and lets it open without a connection. Only the app's own
    // files are cached: student records are never stored on the device.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: en.app.name,
        short_name: en.app.name,
        description: en.app.description,
        display: 'standalone',
        start_url: '/',
        theme_color: BRAND,
        background_color: BRAND,
        icons: [192, 512].map((size) => ({
          src: `/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: 'image/png',
        })),
      },
      workbox: { navigateFallback: '/index.html' },
    }),
    {
      name: 'html-titles',
      transformIndexHtml: (html) =>
        html
          .replace('%THEME_SCRIPT%', () => themeScript)
          .replace('%APP_TITLE%', en.app.name)
          .replace('%APP_DESCRIPTION%', en.app.description),
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: { port: 5173, strictPort: true },
  test: { environment: 'jsdom', include: ['test/**/*.test.ts'] },
})
