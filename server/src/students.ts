import { SORT_FIELDS } from '../../shared/constants'
import { fieldErrors, studentSchema, type ListQuery, type PaymentInput, type StudentInput } from '../../shared/schemas'
import type {
  Instalment,
  Paged,
  Payment,
  Role,
  Stats,
  Student,
  StudentSummary,
  User,
} from '../../shared/types'
import { record } from './activity'
import type { Db, Query } from './db'
import { ApiError, notFound } from './errors'

/** Request field to column. The only source of column names used in writes. */
const COLUMNS = {
  firstName: 'first_name',
  lastName: 'last_name',
  idNumber: 'id_number',
  email: 'email',
  phone: 'phone',
  emergencyPhone: 'emergency_phone',
  dateOfBirth: 'date_of_birth',
  gender: 'gender',
  nationality: 'nationality',
  address: 'address',
  programCode: 'program_code',
  status: 'status',
  startDate: 'start_date',
  endDate: 'end_date',
} as const satisfies Record<keyof StudentInput, string>

const FIELDS = Object.keys(COLUMNS) as (keyof StudentInput)[]

const ORDER_BY: Record<(typeof SORT_FIELDS)[number], string> = {
  name: 'lower(first_name), lower(last_name)',
  studentNo: 'id',
  startDate: 'start_date',
  balance: '"balanceCents"',
  overdue: '"overdueCents"',
}

export const STUDENT_VIEW = `
  SELECT s.*,
         'STU-' || lpad(s.id::text, 4, '0') AS "studentNo",
         p.name AS "programName",
         COALESCE(paid.total, 0)::int AS "paidCents",
         (s.fee_cents - COALESCE(paid.total, 0))::int AS "balanceCents",
         CASE
           WHEN COALESCE(paid.total, 0) >= s.fee_cents THEN 'paid'
           WHEN COALESCE(paid.total, 0) > 0 THEN 'partial'
           ELSE 'unpaid'
         END AS "feeStatus",
         GREATEST(COALESCE(due.total, 0) - COALESCE(paid.total, 0), 0)::int AS "overdueCents",
         (SELECT min(due_on)::text FROM instalment_schedule(s.fee_cents, s.instalments, s.start_date)
          WHERE s.status IN ('enrolled', 'completed') AND due_on < CURRENT_DATE
            AND cumulative > COALESCE(paid.total, 0)) AS "overdueSince",
         (SELECT max(created_at) FROM reminders r
          WHERE r.student_id = s.id AND r.status IN ('sent', 'preview')) AS "lastRemindedAt"
  FROM students s
  JOIN programs p ON p.code = s.program_code
  LEFT JOIN (SELECT student_id, SUM(amount_cents) AS total FROM payments GROUP BY student_id) paid
    ON paid.student_id = s.id
  -- Only students who took up their place can fall behind.
  LEFT JOIN LATERAL (
    SELECT max(cumulative) AS total
    FROM instalment_schedule(s.fee_cents, s.instalments, s.start_date)
    WHERE s.status IN ('enrolled', 'completed') AND due_on < CURRENT_DATE
  ) due ON true
`

const SUMMARY_COLUMNS = `
  id, "studentNo", first_name AS "firstName", last_name AS "lastName", email,
  program_code AS "programCode", "programName", status, start_date::text AS "startDate",
  fee_cents AS "feeCents", "paidCents", "balanceCents", "feeStatus", "overdueCents", "overdueSince", "lastRemindedAt"
`

const DETAIL_COLUMNS = `
  ${SUMMARY_COLUMNS}, id_number AS "idNumber", phone, emergency_phone AS "emergencyPhone",
  date_of_birth::text AS "dateOfBirth", gender, nationality, address, end_date::text AS "endDate"
`

const receiptNo = (id: string) => `'RCT-' || lpad(${id}::text, 6, '0') AS "receiptNo"`

const PAYMENT_COLUMNS = `
  id, ${receiptNo('id')}, amount_cents AS "amountCents", paid_on::text AS "paidOn", method, reference, note
`

const mask = (value: string) => value.replace(/.(?=.{3})/g, '•')

/** Viewers can follow progress but do not need identity numbers or contact details. */
function forRole(student: Student, role: Role): Student {
  if (role === 'admin') return student
  return {
    ...student,
    idNumber: mask(student.idNumber),
    phone: mask(student.phone),
    emergencyPhone: mask(student.emergencyPhone),
    address: mask(student.address),
  }
}

export async function listStudents(
  db: Db,
  filters: ListQuery,
  role: Role,
): Promise<Paged<StudentSummary>> {
  const params: unknown[] = []
  const where: string[] = []
  const param = (value: unknown) => `$${params.push(value)}`

  if (filters.q) {
    const term = param(`%${filters.q.replace(/[\\%_]/g, '\\$&')}%`)
    const searched = [`first_name || ' ' || last_name`, 'email', '"studentNo"']
    // Searching a hidden field would let a viewer guess it, so only admins can.
    if (role === 'admin') searched.push('id_number')
    where.push(`(${searched.map((column) => `${column} ILIKE ${term}`).join(' OR ')})`)
  }
  if (filters.status) where.push(`status = ${param(filters.status)}`)
  if (filters.program) where.push(`program_code = ${param(filters.program)}`)
  if (filters.fee === 'overdue') where.push('"overdueCents" > 0')
  else if (filters.fee) where.push(`"feeStatus" = ${param(filters.fee)}`)

  const from = `FROM (${STUDENT_VIEW}) v ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`
  const [count] = await db.query<{ total: number }>(`SELECT count(*)::int AS total ${from}`, params)

  const direction = filters.dir === 'desc' ? 'DESC' : 'ASC'
  const order = ORDER_BY[filters.sort]
    .split(', ')
    .map((column) => `${column} ${direction}`)
    .join(', ')

  const items = await db.query<StudentSummary>(
    `SELECT ${SUMMARY_COLUMNS} ${from} ORDER BY ${order}, id
     LIMIT ${param(filters.pageSize)} OFFSET ${param((filters.page - 1) * filters.pageSize)}`,
    params,
  )

  return { items, total: count?.total ?? 0, page: filters.page, pageSize: filters.pageSize }
}

export async function getStudent(db: Db, id: number, role: Role): Promise<Student> {
  const [student] = await db.query<Student>(
    `SELECT ${DETAIL_COLUMNS} FROM (${STUDENT_VIEW}) v WHERE id = $1`,
    [id],
  )
  if (!student) throw notFound()

  const payments = await db.query<Payment>(
    `SELECT ${PAYMENT_COLUMNS} FROM payments WHERE student_id = $1 ORDER BY paid_on DESC, id DESC`,
    [id],
  )

  const schedule = await db.query<Instalment>(
    `SELECT i.due_on::text AS "dueOn", i.amount AS "amountCents",
            LEAST(GREATEST($2 - (i.cumulative - i.amount), 0), i.amount)::int AS "paidCents",
            (s.status IN ('enrolled', 'completed') AND i.due_on < CURRENT_DATE
              AND i.cumulative > $2) AS overdue
     FROM students s, instalment_schedule(s.fee_cents, s.instalments, s.start_date) i
     WHERE s.id = $1 ORDER BY i.due_on`,
    [id, student.paidCents],
  )

  return forRole({ ...student, payments, schedule }, role)
}

async function programPlan(query: Query, code: string) {
  const [program] = await query<{ fee: number; instalments: number }>(
    'SELECT fee_cents AS fee, instalments FROM programs WHERE code = $1',
    [code],
  )
  if (!program) throw new ApiError(422, 'validation', { programCode: 'unknownProgram' })
  return program
}

async function assertUniqueIdNumber(query: Query, idNumber: string, ownId = 0) {
  const [clash] = await query('SELECT 1 FROM students WHERE id_number = $1 AND id <> $2', [
    idNumber,
    ownId,
  ])
  if (clash) throw new ApiError(422, 'validation', { idNumber: 'duplicate' })
}

export const fullName = (student: { firstName: string; lastName: string }) =>
  `${student.firstName} ${student.lastName}`

export async function insertStudent(query: Query, input: StudentInput): Promise<number> {
  await assertUniqueIdNumber(query, input.idNumber)
  const plan = await programPlan(query, input.programCode)
  const columns = [...FIELDS.map((field) => COLUMNS[field]), 'fee_cents', 'instalments']
  const values = [...FIELDS.map((field) => input[field]), plan.fee, plan.instalments]
  const [row] = await query<{ id: number }>(
    `INSERT INTO students (${columns.join(', ')})
     VALUES (${values.map((_, index) => `$${index + 1}`).join(', ')}) RETURNING id`,
    values,
  )
  return row!.id
}

export function createStudent(db: Db, input: StudentInput, actor: User): Promise<number> {
  return db.transaction(async (query) => {
    const id = await insertStudent(query, input)
    await record(query, actor, { action: 'studentAdded', subject: fullName(input), studentId: id })
    return id
  })
}

export interface RowError {
  row: number
  fields: Record<string, string>
}

/** All rows are saved, or none, so a file can be fixed and sent again. */
export function importStudents(db: Db, rows: unknown[], actor: User): Promise<number> {
  return db.transaction(async (query) => {
    const failures: RowError[] = []
    const valid: StudentInput[] = []
    const seen = new Set<string>()

    for (const [index, raw] of rows.entries()) {
      const result = studentSchema.safeParse(raw)
      if (!result.success) {
        failures.push({ row: index, fields: fieldErrors(result.error) })
        continue
      }
      const student = result.data
      const [clash] = await query('SELECT 1 FROM students WHERE id_number = $1', [student.idNumber])
      const [program] = await query('SELECT 1 FROM programs WHERE code = $1', [student.programCode])
      const fields: Record<string, string> = {}
      if (clash || seen.has(student.idNumber)) fields.idNumber = 'duplicate'
      if (!program) fields.programCode = 'unknownProgram'
      seen.add(student.idNumber)
      if (Object.keys(fields).length) failures.push({ row: index, fields })
      else valid.push(student)
    }

    if (failures.length) throw new ApiError(422, 'importRejected', undefined, failures)

    for (const student of valid) await insertStudent(query, student)
    await record(query, actor, { action: 'studentsImported', subject: String(valid.length) })
    return valid.length
  })
}

export function updateStudent(db: Db, id: number, input: StudentInput, actor: User): Promise<void> {
  return db.transaction(async (query) => {
    const before = FIELDS.map((field) => `${COLUMNS[field]}::text AS "${field}"`).join(', ')
    const [current] = await query<
      Record<keyof StudentInput, string> & { fee: number; instalments: number; paid: number }
    >(
      `SELECT ${before}, fee_cents AS fee, instalments,
              (SELECT COALESCE(SUM(amount_cents), 0)::int FROM payments WHERE student_id = $1) AS paid
       FROM students WHERE id = $1 FOR UPDATE`,
      [id],
    )
    if (!current) throw notFound()
    await assertUniqueIdNumber(query, input.idNumber, id)

    const plan =
      current.programCode === input.programCode
        ? current
        : await programPlan(query, input.programCode)
    if (current.paid > plan.fee) {
      throw new ApiError(422, 'validation', { programCode: 'paidExceedsFee' })
    }

    const assignments = FIELDS.map((field, index) => `${COLUMNS[field]} = $${index + 1}`)
    await query(
      `UPDATE students SET ${assignments.join(', ')}, fee_cents = $${FIELDS.length + 1},
              instalments = $${FIELDS.length + 2}, updated_at = now()
       WHERE id = $${FIELDS.length + 3}`,
      [...FIELDS.map((field) => input[field]), plan.fee, plan.instalments, id],
    )

    const changed = FIELDS.filter((field) => current[field] !== input[field])
    if (changed.length) {
      await record(query, actor, {
        action: 'studentUpdated',
        subject: fullName(input),
        studentId: id,
        fields: changed,
      })
    }
  })
}

export function deleteStudent(db: Db, id: number, actor: User): Promise<void> {
  return db.transaction(async (query) => {
    const [student] = await query<{ firstName: string; lastName: string }>(
      `DELETE FROM students WHERE id = $1
       RETURNING first_name AS "firstName", last_name AS "lastName"`,
      [id],
    )
    if (!student) throw notFound()
    await record(query, actor, {
      action: 'studentDeleted',
      subject: fullName(student),
      studentId: id,
    })
  })
}

export async function insertPayment(query: Query, studentId: number, input: PaymentInput) {
  await query(
    `INSERT INTO payments (student_id, amount_cents, paid_on, method, reference, note)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [studentId, input.amountCents, input.paidOn, input.method, input.reference, input.note],
  )
}

async function lockStudent(query: Query, id: number) {
  const [student] = await query<{ fee: number; firstName: string; lastName: string }>(
    `SELECT fee_cents AS fee, first_name AS "firstName", last_name AS "lastName"
     FROM students WHERE id = $1 FOR UPDATE`,
    [id],
  )
  if (!student) throw notFound()
  return student
}

export function addPayment(db: Db, studentId: number, input: PaymentInput, actor: User) {
  return db.transaction(async (query) => {
    // The row lock stops two payments at once from going over the fee.
    const student = await lockStudent(query, studentId)
    const [sum] = await query<{ paid: number }>(
      'SELECT COALESCE(SUM(amount_cents), 0)::int AS paid FROM payments WHERE student_id = $1',
      [studentId],
    )
    if (input.amountCents > student.fee - (sum?.paid ?? 0)) {
      throw new ApiError(422, 'validation', { amountCents: 'exceedsBalance' })
    }

    await insertPayment(query, studentId, input)
    await record(query, actor, {
      action: 'paymentAdded',
      subject: fullName(student),
      studentId,
      amountCents: input.amountCents,
    })
  })
}

export function deletePayment(db: Db, studentId: number, paymentId: number, actor: User) {
  return db.transaction(async (query) => {
    const student = await lockStudent(query, studentId)
    const [payment] = await query<{ amount: number }>(
      'DELETE FROM payments WHERE id = $1 AND student_id = $2 RETURNING amount_cents AS amount',
      [paymentId, studentId],
    )
    if (!payment) throw notFound()
    await record(query, actor, {
      action: 'paymentRemoved',
      subject: fullName(student),
      studentId,
      amountCents: payment.amount,
    })
  })
}

export async function getStats(db: Db): Promise<Stats> {
  const statuses = await db.query<{ status: keyof Stats['byStatus']; count: number }>(
    'SELECT status, count(*)::int AS count FROM students GROUP BY status',
  )
  const byStatus: Stats['byStatus'] = { applied: 0, enrolled: 0, completed: 0, withdrawn: 0 }
  for (const row of statuses) byStatus[row.status] = row.count

  const [money] = await db.query<{
    collected: number
    outstanding: number
    overdue: number
    behind: number
  }>(
    `SELECT COALESCE(SUM("paidCents"), 0)::float8 AS collected,
            COALESCE(SUM("balanceCents") FILTER (WHERE status <> 'withdrawn'), 0)::float8 AS outstanding,
            COALESCE(SUM("overdueCents"), 0)::float8 AS overdue,
            count(*) FILTER (WHERE "overdueCents" > 0)::int AS behind
     FROM (${STUDENT_VIEW}) v`,
  )

  // Every month of the last year, including those with nothing in them.
  const monthly = await db.query<Stats['monthly'][number]>(
    `SELECT to_char(m, 'YYYY-MM') AS month, COALESCE(SUM(pay.amount_cents), 0)::float8 AS "amountCents"
     FROM generate_series(date_trunc('month', CURRENT_DATE) - interval '11 months',
                          date_trunc('month', CURRENT_DATE), interval '1 month') AS m
     LEFT JOIN payments pay ON date_trunc('month', pay.paid_on) = m
     GROUP BY m ORDER BY m`,
  )

  const byProgram = await db.query<Stats['byProgram'][number]>(
    `SELECT p.code, p.name, count(s.id)::int AS students
     FROM programs p LEFT JOIN students s ON s.program_code = p.code
     GROUP BY p.code, p.name ORDER BY students DESC, p.name`,
  )

  const recentPayments = await db.query<Stats['recentPayments'][number]>(
    `SELECT pay.id, ${receiptNo('pay.id')}, pay.amount_cents AS "amountCents", pay.paid_on::text AS "paidOn", pay.method,
            pay.reference, pay.note, s.id AS "studentId",
            s.first_name || ' ' || s.last_name AS "studentName"
     FROM payments pay JOIN students s ON s.id = pay.student_id
     ORDER BY pay.paid_on DESC, pay.id DESC LIMIT 5`,
  )

  return {
    totalStudents: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
    enrolled: byStatus.enrolled,
    collectedCents: money?.collected ?? 0,
    outstandingCents: money?.outstanding ?? 0,
    overdueCents: money?.overdue ?? 0,
    overdueStudents: money?.behind ?? 0,
    monthly,
    byStatus,
    byProgram,
    recentPayments,
  }
}
