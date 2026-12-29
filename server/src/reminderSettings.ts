import { env } from './env'
import { createResendMailer } from './mailer'
import type { ReminderSettings } from './reminders'

/** The demo never sends: anyone can use it, so it must not be able to email people. */
export const reminderSettings: ReminderSettings = {
  mailer:
    !env.DEMO_MODE && env.RESEND_API_KEY && env.EMAIL_FROM
      ? createResendMailer(env.RESEND_API_KEY, env.EMAIL_FROM)
      : null,
  instituteName: env.INSTITUTE_NAME,
  currency: env.CURRENCY,
  pauseMs: 600,
}
