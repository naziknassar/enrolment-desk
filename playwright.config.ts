import { defineConfig, devices } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Separate ports and a throwaway database, so tests never touch a running copy.
const API = 'http://localhost:8788'
const WEB = 'http://localhost:4173'
const APPLY = 'http://localhost:4200'

export default defineConfig({
  testDir: './e2e',
  // The tests share one database.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: WEB, trace: 'retain-on-failure' },
  // Uses the installed Chrome locally. CI downloads Playwright's own browser.
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } },
  ],
  webServer: [
    {
      command: 'npx tsx server/src/index.ts',
      url: `${API}/health`,
      env: {
        PORT: '8788',
        DEMO_MODE: 'true',
        DATABASE_URL: '',
        DATA_DIR: mkdtempSync(join(tmpdir(), 'enrolment-e2e-')),
        CORS_ORIGIN: `${WEB},${APPLY}`,
      },
    },
    {
      command: 'npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
      url: WEB,
      env: { VITE_API_URL: API },
      timeout: 120_000,
    },
    {
      command: 'npm run build -w apply && node apply/.output/server/index.mjs',
      url: APPLY,
      env: { VITE_API_URL: API, PORT: '4200' },
      timeout: 180_000,
    },
  ],
})
