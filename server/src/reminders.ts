import { REMINDER_BATCH, REMINDER_COOLDOWN_DAYS } from '../../shared/constants'
import type { ReminderPreview, ReminderResult, User } from '../../shared/types'
import { record } from './activity'
import type { Db } from './db'
import { ApiError, notFound } from './errors'
import en from './i18n/en'
import type { Email, Mailer } from './mailer'
import { fullName, STUDENT_VIEW } from './students'

export interface ReminderSettings {
  /** Null means preview only: nothing leaves the server. */
  mailer: Mailer | null
  instituteName: string
  currency: string
  /** Pause between real emails, to stay inside the email service's rate limit. */
  pauseMs: number
}

interface Debtor {
  id: number
  email: string
  firstName: string
  lastName: string
  studentNo: string
  programName: string
  overdueCents: number
  overdueSince: string
}

const DEBTOR_COLUMNS = `
  id, email, first_name AS "firstName", last_name AS "lastName", "studentNo", "programName",
  "overdueCents", "overdueSince"
`

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

function writeEmail(student: Debtor, settings: ReminderSettings): Email {
  const values = {
    firstName: student.firstName,
    studentNo: student.studentNo,
    programme: student.programName,
    institute: settings.instituteName,
    amount: new Intl.NumberFormat('en', { style: 'currency', currency: settings.currency }).format(
      student.overdueCents / 100,
    ),
    date: new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
      new Date(`${student.overdueSince}T00:00:00Z`),
    ),
  }
  return {
    to: student.email,
    subject: fill(en.reminder.subject, values),
    text: fill(en.reminder.body, values),
  }
}

/** A reminder that still counts. Previews stop counting once email works. */
const recent = (studentId: string, statuses: string) => `
  SELECT 1 FROM reminders r
  WHERE r.student_id = ${studentId}
    AND r.created_at > now() - make_interval(days => ${REMINDER_COOLDOWN_DAYS})
    AND r.status = ANY (string_to_array(${statuses}, ','))
`
const counted = (settings: ReminderSettings) =>
  settings.mailer ? 'sending,sent' : 'sending,sent,preview'

async function findDebtor(db: Db, id: number) {
  const [student] = await db.query<Debtor & { lastRemindedAt: Date | null }>(
    `SELECT ${DEBTOR_COLUMNS}, "lastRemindedAt" FROM (${STUDENT_VIEW}) v WHERE id = $1`,
    [id],
  )
  if (!student) throw notFound()
  if (!student.overdueCents) throw new ApiError(409, 'notOverdue')
  return student
}

export async function previewReminder(
  db: Db,
  id: number,
  settings: ReminderSettings,
): Promise<ReminderPreview> {
  const student = await findDebtor(db, id)
  const { to, subject, text } = writeEmail(student, settings)
  return {
    to,
    subject,
    body: text,
    canSend: Boolean(settings.mailer),
    lastRemindedAt: student.lastRemindedAt ? new Date(student.lastRemindedAt).toISOString() : null,
  }
}

type Outcome = 'done' | 'skipped' | 'failed'

async function remind(
  db: Db,
  student: Debtor,
  settings: ReminderSettings,
  actor: User,
): Promise<Outcome> {
  // Claimed under a lock first, so two clicks at once cannot email the same person twice.
  const claim = await db.transaction(async (query) => {
    await query('SELECT 1 FROM students WHERE id = $1 FOR UPDATE', [student.id])
    const earlier = await query(recent('$1', '$2'), [student.id, counted(settings)])
    if (earlier.length) return null
    const [row] = await query<{ id: number }>(
      'INSERT INTO reminders (student_id, amount_cents, status) VALUES ($1, $2, $3) RETURNING id',
      [student.id, student.overdueCents, settings.mailer ? 'sending' : 'preview'],
    )
    return row!.id
  })
  if (claim === null) return 'skipped'

  if (settings.mailer) {
    try {
      await settings.mailer(writeEmail(student, settings))
    } catch (error) {
      process.stderr.write(`Reminder ${claim} failed: ${error}\n`)
      await db.query("UPDATE reminders SET status = 'failed' WHERE id = $1", [claim])
      return 'failed'
    }
  }

  await db.transaction(async (query) => {
    if (settings.mailer) await query("UPDATE reminders SET status = 'sent' WHERE id = $1", [claim])
    await record(query, actor, {
      action: settings.mailer ? 'reminderSent' : 'reminderPreviewed',
      subject: fullName(student),
      studentId: student.id,
      amountCents: student.overdueCents,
    })
  })
  return 'done'
}

/** One student, or everyone overdue who has not been reminded lately, most overdue first. */
export async function sendReminders(
  db: Db,
  settings: ReminderSettings,
  actor: User,
  studentId?: number,
): Promise<ReminderResult> {
  const students = studentId
    ? [await findDebtor(db, studentId)]
    : await db.query<Debtor>(
        `SELECT ${DEBTOR_COLUMNS} FROM (${STUDENT_VIEW}) v
         WHERE "overdueCents" > 0 AND NOT EXISTS (${recent('v.id', '$1')})
         ORDER BY "overdueCents" DESC, id LIMIT ${REMINDER_BATCH}`,
        [counted(settings)],
      )

  const result: ReminderResult = {
    canSend: Boolean(settings.mailer),
    done: 0,
    skipped: 0,
    failed: 0,
  }
  for (const [index, student] of students.entries()) {
    if (index && settings.mailer) await new Promise((r) => setTimeout(r, settings.pauseMs))
    result[await remind(db, student, settings, actor)] += 1
  }
  return result
}
