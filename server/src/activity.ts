import { ACTIVITY_PAGE_SIZE } from '../../shared/constants'
import type { Activity, Paged, User } from '../../shared/types'
import type { Db, Query } from './db'

interface Entry {
  action: Activity['action']
  subject: string
  studentId?: number
  amountCents?: number
  fields?: string[]
}

/** Call inside the same transaction as the change, so one cannot be saved without the other. */
export async function record(query: Query, actor: User, entry: Entry): Promise<void> {
  await query(
    `INSERT INTO activity (actor_name, actor_role, action, subject, student_id, amount_cents, fields)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      actor.name,
      actor.role,
      entry.action,
      entry.subject,
      entry.studentId ?? null,
      entry.amountCents ?? null,
      entry.fields?.join(',') ?? '',
    ],
  )
}

export async function listActivity(
  db: Db,
  page: number,
  studentId?: number,
): Promise<Paged<Activity>> {
  const params: unknown[] = studentId ? [studentId] : []
  const where = studentId ? 'WHERE student_id = $1' : ''
  const [count] = await db.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM activity ${where}`,
    params,
  )
  const rows = await db.query<Omit<Activity, 'at' | 'fields'> & { at: Date; fields: string }>(
    `SELECT id, at, actor_name AS "actorName", actor_role AS "actorRole", action, subject,
            student_id AS "studentId", amount_cents AS "amountCents", fields
     FROM activity ${where} ORDER BY id DESC
     LIMIT ${ACTIVITY_PAGE_SIZE} OFFSET $${params.length + 1}`,
    [...params, (page - 1) * ACTIVITY_PAGE_SIZE],
  )

  return {
    items: rows.map((row) => ({
      ...row,
      at: new Date(row.at).toISOString(),
      fields: row.fields ? row.fields.split(',') : [],
    })),
    total: count?.total ?? 0,
    page,
    pageSize: ACTIVITY_PAGE_SIZE,
  }
}
