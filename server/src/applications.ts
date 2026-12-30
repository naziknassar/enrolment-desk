import type { ApplicationInput } from '../../shared/schemas'
import type { PublicProgram } from '../../shared/types'
import { record } from './activity'
import type { Db } from './db'
import { ApiError } from './errors'
import { fullName, insertStudent } from './students'

export const listPublicPrograms = (db: Db) =>
  db.query<PublicProgram>(
    'SELECT code, name, fee_cents AS "feeCents", instalments FROM programs ORDER BY name',
  )

/**
 * Saves an application. A repeat with the same ID number is quietly ignored, so the public
 * form cannot be used to find out who is already on record.
 */
export function submitApplication(db: Db, { website, captchaToken: _checked, ...input }: ApplicationInput): Promise<void> {
  return db.transaction(async (query) => {
    if (website) return
    const [known] = await query('SELECT 1 FROM students WHERE id_number = $1', [input.idNumber])
    if (known) return

    const [plan] = await query<{ endDate: string }>(
      `SELECT ($2::date + make_interval(months => instalments))::date::text AS "endDate"
       FROM programs WHERE code = $1`,
      [input.programCode, input.startDate],
    )
    if (!plan) throw new ApiError(422, 'validation', { programCode: 'unknownProgram' })

    const id = await insertStudent(query, { ...input, status: 'applied', endDate: plan.endDate })
    await record(
      query,
      { id: '', name: 'applicant', role: 'viewer' },
      { action: 'studentApplied', subject: fullName(input), studentId: id },
    )
  })
}
