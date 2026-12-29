import type { ProgramInput, UserInput } from '../../shared/schemas'
import type { Account, Program, User } from '../../shared/types'
import { record } from './activity'
import { hashPassword } from './auth'
import type { Db, Query } from './db'
import { ApiError, notFound } from './errors'

export const listPrograms = (db: Db) =>
  db.query<Program>(
    `SELECT p.code, p.name, p.fee_cents AS "feeCents", p.instalments, count(s.id)::int AS students
     FROM programs p LEFT JOIN students s ON s.program_code = p.code
     GROUP BY p.code ORDER BY p.name`,
  )

const exists = async (query: Query, sql: string, value: unknown) =>
  (await query(sql, [value])).length > 0

export function createProgram(db: Db, input: ProgramInput, actor: User): Promise<void> {
  return db.transaction(async (query) => {
    if (await exists(query, 'SELECT 1 FROM programs WHERE code = $1', input.code)) {
      throw new ApiError(422, 'validation', { code: 'codeTaken' })
    }
    await query(
      'INSERT INTO programs (code, name, fee_cents, instalments) VALUES ($1, $2, $3, $4)',
      [input.code, input.name, input.feeCents, input.instalments],
    )
    await record(query, actor, { action: 'programAdded', subject: input.name })
  })
}

/** The code is the key, so it cannot change. Enrolled students keep their fee and plan. */
export function updateProgram(db: Db, code: string, input: ProgramInput, actor: User) {
  return db.transaction(async (query) => {
    const rows = await query(
      'UPDATE programs SET name = $1, fee_cents = $2, instalments = $3 WHERE code = $4 RETURNING code',
      [input.name, input.feeCents, input.instalments, code],
    )
    if (!rows.length) throw notFound()
    await record(query, actor, { action: 'programUpdated', subject: input.name })
  })
}

export function deleteProgram(db: Db, code: string, actor: User): Promise<void> {
  return db.transaction(async (query) => {
    if (await exists(query, 'SELECT 1 FROM students WHERE program_code = $1 LIMIT 1', code)) {
      throw new ApiError(409, 'programInUse')
    }
    const [program] = await query<{ name: string }>(
      'DELETE FROM programs WHERE code = $1 RETURNING name',
      [code],
    )
    if (!program) throw notFound()
    await record(query, actor, { action: 'programDeleted', subject: program.name })
  })
}

export const listUsers = (db: Db) =>
  db.query<Account>('SELECT id::text AS id, name, email, role FROM users ORDER BY name')

export async function createUser(db: Db, input: UserInput, actor: User): Promise<void> {
  const email = input.email.toLowerCase()
  const hash = await hashPassword(input.password)
  await db.transaction(async (query) => {
    if (await exists(query, 'SELECT 1 FROM users WHERE email = $1', email)) {
      throw new ApiError(422, 'validation', { email: 'emailTaken' })
    }
    await query('INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4)', [
      email,
      input.name,
      hash,
      input.role,
    ])
    await record(query, actor, { action: 'userAdded', subject: input.name })
  })
}

export function deleteUser(db: Db, id: number, actor: User): Promise<void> {
  // Stopping self-removal also means there is always at least one administrator.
  if (String(id) === actor.id) throw new ApiError(409, 'cannotRemoveSelf')
  return db.transaction(async (query) => {
    const [user] = await query<{ name: string }>('DELETE FROM users WHERE id = $1 RETURNING name', [
      id,
    ])
    if (!user) throw notFound()
    await record(query, actor, { action: 'userRemoved', subject: user.name })
  })
}
