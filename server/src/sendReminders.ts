import { fileURLToPath } from 'node:url'
import { createDb } from './db'
import { env } from './env'
import { sendReminders } from './reminders'
import { reminderSettings } from './reminderSettings'

/* For a scheduled job, such as a Render cron. Safe to run often: the cooldown still applies. */
if (!reminderSettings.mailer) {
  throw new Error('Set RESEND_API_KEY and EMAIL_FROM, with DEMO_MODE off, to send reminders')
}

const db = await createDb(env.DATABASE_URL, fileURLToPath(new URL('../../.data/db', import.meta.url)))
const result = await sendReminders(db, reminderSettings, {
  id: '',
  name: 'schedule',
  role: 'admin',
})
await db.close()
process.stdout.write(`Sent ${result.done}, skipped ${result.skipped}, failed ${result.failed}\n`)
