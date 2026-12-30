import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createApp } from './app'
import { createTurnstileCheck } from './captcha'
import { createDb } from './db'
import { env } from './env'
import { reminderSettings } from './reminderSettings'
import { seedDemo } from './seed'

const dataDir = env.DATA_DIR ?? fileURLToPath(new URL('../../.data/db', import.meta.url))
if (!env.DATABASE_URL) await mkdir(dataDir, { recursive: true })

const db = await createDb(env.DATABASE_URL, dataDir)

if (env.DEMO_MODE) {
  const seed = async () => {
    if (!(await seedDemo(db))) {
      throw new Error('DEMO_MODE is on but the database holds real records. Turn it off.')
    }
  }
  await seed()
  setInterval(() => {
    seed().catch((error) => process.stderr.write(`Demo reset failed: ${error}\n`))
  }, env.DEMO_RESET_HOURS * 3_600_000)
}

createApp({
  db,
  demoMode: env.DEMO_MODE,
  corsOrigins: env.CORS_ORIGINS,
  reminders: reminderSettings,
  clientIpHeader: env.CLIENT_IP_HEADER,
  captcha: env.TURNSTILE_SECRET_KEY ? createTurnstileCheck(env.TURNSTILE_SECRET_KEY) : undefined,
}).listen(env.PORT, () => {
  process.stdout.write(`API listening on port ${env.PORT}\n`)
})
