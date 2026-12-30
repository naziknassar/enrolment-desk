import { z } from 'zod'
import {
  EXPORT_LIMIT,
  FEE_FILTERS,
  GENDERS,
  IMPORT_LIMIT,
  LIMITS,
  MAX_INSTALMENTS,
  PAGE_SIZE,
  PASSWORD_MIN,
  ROLES,
  PAYMENT_METHODS,
  SORT_DIRECTIONS,
  SORT_FIELDS,
  STUDENT_STATUSES,
} from './constants'

/* Every message below is a code. The app translates it, the API never returns prose. */

const text = (max: number) =>
  z.string({ error: 'required' }).trim().min(1, 'required').max(max, 'tooLong')

const optionalText = (max: number) => z.string().trim().max(max, 'tooLong').default('')

const phone = text(LIMITS.phone).regex(/^\+?[0-9\s-]{7,}$/, 'invalidPhone')

const isRealDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const isoDate = z
  .string({ error: 'required' })
  .min(1, 'required')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'invalidDate')
  .refine(isRealDate, 'invalidDate')

// The latest date it is anywhere on Earth (UTC+14), so "today" is never refused as the future.
const latestToday = () => new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10)

const studentFields = z.object({
  firstName: text(LIMITS.name),
  lastName: text(LIMITS.name),
  idNumber: text(LIMITS.idNumber),
  email: text(LIMITS.email).pipe(z.email('invalidEmail')),
  phone,
  emergencyPhone: phone,
  dateOfBirth: isoDate.refine((value) => value < latestToday(), 'dateInFuture'),
  gender: z.enum(GENDERS, { error: 'required' }),
  nationality: text(LIMITS.nationality),
  address: optionalText(LIMITS.address),
  programCode: text(10),
  status: z.enum(STUDENT_STATUSES, { error: 'required' }),
  startDate: isoDate,
  endDate: isoDate,
})

export const studentSchema = studentFields.refine((s) => s.endDate > s.startDate, {
  path: ['endDate'],
  message: 'endBeforeStart',
})

// UTC-12, so nobody's "today" counts as the past.
const earliestToday = () => new Date(Date.now() - 12 * 3_600_000).toISOString().slice(0, 10)

/** What the public form asks for. Status and end date are decided by the server. */
export const applicationSchema = studentFields.omit({ status: true, endDate: true }).extend({
  startDate: isoDate.refine((value) => value >= earliestToday(), 'dateInPast'),
  /** Hidden from people. Anything here came from a bot. */
  website: z.string().max(200).default(''),
  /** From Turnstile, when it is switched on. */
  captchaToken: z.string().max(2048).default(''),
})

export type ApplicationInput = z.infer<typeof applicationSchema>

export const paymentSchema = z.object({
  amountCents: z
    .number({ error: 'required' })
    .int('invalidAmount')
    .positive('invalidAmount')
    .max(LIMITS.amountCents, 'invalidAmount'),
  paidOn: isoDate.refine((value) => value <= latestToday(), 'dateInFuture'),
  method: z.enum(PAYMENT_METHODS, { error: 'required' }),
  reference: optionalText(LIMITS.reference),
  note: optionalText(LIMITS.note),
})

export const reminderSchema = z.object({
  /** Left out to remind everyone who is overdue. */
  studentId: z.number().int().positive().max(2_147_483_647).optional(),
})

export const loginSchema = z.object({
  email: text(LIMITS.email).pipe(z.email('invalidEmail')),
  password: z.string({ error: 'required' }).min(1, 'required').max(LIMITS.password, 'tooLong'),
})

export const listQuerySchema = z.object({
  q: z.string().trim().max(LIMITS.search).default(''),
  status: z.enum(STUDENT_STATUSES).optional(),
  program: z.string().max(10).optional(),
  fee: z.enum(FEE_FILTERS).optional(),
  sort: z.enum(SORT_FIELDS).default('name'),
  dir: z.enum(SORT_DIRECTIONS).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(EXPORT_LIMIT).default(PAGE_SIZE),
})

export const programSchema = z.object({
  code: z
    .string({ error: 'required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,6}$/, 'invalidCode'),
  name: text(LIMITS.programName),
  feeCents: z
    .number({ error: 'required' })
    .int('invalidAmount')
    .positive('invalidAmount')
    .max(LIMITS.amountCents, 'invalidAmount'),
  instalments: z.coerce
    .number({ error: 'required' })
    .int('invalidInstalments')
    .min(1, 'invalidInstalments')
    .max(MAX_INSTALMENTS, 'invalidInstalments'),
})

export const userSchema = z.object({
  name: text(LIMITS.name),
  email: text(LIMITS.email).pipe(z.email('invalidEmail')),
  role: z.enum(ROLES, { error: 'required' }),
  password: z
    .string({ error: 'required' })
    .min(PASSWORD_MIN, 'passwordTooShort')
    .max(LIMITS.password, 'tooLong'),
})

/** Rows are checked one by one, so each problem can be reported against its line. */
export const importSchema = z.object({
  rows: z.array(z.unknown()).min(1, 'required').max(IMPORT_LIMIT, 'tooManyRows'),
})

export type ProgramInput = z.infer<typeof programSchema>
export type UserInput = z.infer<typeof userSchema>
export type StudentInput = z.infer<typeof studentSchema>
export type PaymentInput = z.infer<typeof paymentSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ListQuery = z.infer<typeof listQuerySchema>

/** First message code for each invalid field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) fields[issue.path.join('.')] ??= issue.message
  return fields
}
