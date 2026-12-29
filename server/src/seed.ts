import { GENDERS, PAYMENT_METHODS, STUDENT_STATUSES } from '../../shared/constants'
import { record } from './activity'
import type { Db, Query } from './db'
import { insertPayment, insertStudent } from './students'

/* Made-up people only. Sample records are stored data, so they are not translated. */

const PROGRAMS = [
  ['SE', 'Software Engineering', 450_000, 12],
  ['BM', 'Business Management', 320_000, 8],
  ['GD', 'Graphic Design', 280_000, 6],
  ['AC', 'Accounting', 300_000, 10],
] as const

const FIRST_NAMES = ['Amara', 'Bilal', 'Chen', 'Dana', 'Elif', 'Farid', 'Grace', 'Hugo', 'Ines', 'Jonas', 'Kavya', 'Leo']
const LAST_NAMES = ['Adeyemi', 'Bennett', 'Costa', 'Dubois', 'Eriksen', 'Fernando', 'Gomez', 'Haddad', 'Ito', 'Jansen', 'Khan']
const NATIONALITIES = ['Sri Lankan', 'Indian', 'Emirati', 'Filipino', 'British']
const USERS = [
  ['registrar@example.com', 'Sara Malik', 'admin'],
  ['accounts@example.com', 'Omar Perera', 'viewer'],
] as const
const SAMPLE_SIZE = 42
const DEMO_KEY = 'demo'

const pick = <T>(list: readonly T[], index: number) => list[index % list.length]!

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)

/** Shown on the users screen. The stored value is not a hash, so nobody can sign in with them. */
async function insertSampleUsers(query: Query) {
  await query("DELETE FROM users WHERE password_hash = 'disabled'")
  for (const [email, name, role] of USERS) {
    await query(
      `INSERT INTO users (email, name, role, password_hash) VALUES ($1, $2, $3, 'disabled')
       ON CONFLICT (email) DO NOTHING`,
      [email, name, role],
    )
  }
}

async function insertSample(query: Query) {
  await query('TRUNCATE payments, students, programs, activity RESTART IDENTITY CASCADE')
  await insertSampleUsers(query)
  for (const program of PROGRAMS) {
    await query('INSERT INTO programs (code, name, fee_cents, instalments) VALUES ($1, $2, $3, $4)', [...program])
  }

  for (let index = 0; index < SAMPLE_SIZE; index += 1) {
    const [programCode] = pick(PROGRAMS, index + Math.floor(index / 7))
    const firstName = pick(FIRST_NAMES, index * 5)
    const lastName = pick(LAST_NAMES, index * 3)
    const startedDaysAgo = 20 + ((index * 17) % 300)

    const id = await insertStudent(query, {
      firstName,
      lastName,
      idNumber: `DEMO${String(100_000 + index * 37)}`,
      email: `${firstName}.${lastName}${index}@example.com`.toLowerCase(),
      phone: `+000 555 ${String(1000 + index)}`,
      emergencyPhone: `+000 555 ${String(5000 + index)}`,
      dateOfBirth: daysAgo(365 * 19 + index * 61),
      gender: pick(GENDERS, index),
      nationality: pick(NATIONALITIES, index),
      address: `${index + 1} Sample Street`,
      programCode,
      status: index % 5 === 2 ? pick(STUDENT_STATUSES, Math.floor(index / 5)) : 'enrolled',
      startDate: daysAgo(startedDaysAgo),
      endDate: daysAgo(startedDaysAgo - 730),
    })

    // Most pay each instalment as it falls due. A few are behind, so there is someone to chase.
    const due = await query<{ dueOn: string; amountCents: number }>(
      `SELECT due_on::text AS "dueOn", amount AS "amountCents"
       FROM students s, instalment_schedule(s.fee_cents, s.instalments, s.start_date)
       WHERE s.id = $1 AND s.status <> 'applied' AND due_on < CURRENT_DATE ORDER BY due_on`,
      [id],
    )
    const missed = index % 11 === 0 ? due.length : index % 6 === 0 ? 2 : 0

    for (const [number, instalment] of due.slice(0, Math.max(0, due.length - missed)).entries()) {
      const late = (index % 7) * 86_400_000
      const paidOn = new Date(Date.parse(instalment.dueOn) + late).toISOString().slice(0, 10)
      await insertPayment(query, id, {
        amountCents: instalment.amountCents,
        paidOn: paidOn < daysAgo(0) ? paidOn : daysAgo(0),
        method: pick(PAYMENT_METHODS, index + number),
        reference: `RCPT-${1000 + index * 24 + number}`,
        note: '',
      })
    }

    if (index >= SAMPLE_SIZE - 8) {
      await record(query, { id: '', name: USERS[0][1], role: USERS[0][2] }, {
        action: 'studentAdded',
        subject: `${firstName} ${lastName}`,
        studentId: id,
      })
    }
  }
}

/**
 * Loads sample data, but only into an empty database or one this function filled before.
 * Returns false, changing nothing, when the database already holds real records.
 */
export function seedDemo(db: Db): Promise<boolean> {
  return db.transaction(async (query) => {
    const [marker] = await query('SELECT 1 FROM app_meta WHERE key = $1', [DEMO_KEY])
    if (!marker) {
      const [existing] = await query('SELECT 1 FROM students UNION ALL SELECT 1 FROM programs LIMIT 1')
      if (existing) return false
      await query('INSERT INTO app_meta (key, value) VALUES ($1, $2)', [DEMO_KEY, 'true'])
    }
    await insertSample(query)
    return true
  })
}
