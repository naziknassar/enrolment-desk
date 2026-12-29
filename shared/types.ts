import type {
  ACTIVITY_ACTIONS,
  FEE_STATUSES,
  PAYMENT_METHODS,
  ROLES,
  STUDENT_STATUSES,
} from './constants'
import type { StudentInput } from './schemas'

export type Role = (typeof ROLES)[number]
export type StudentStatus = (typeof STUDENT_STATUSES)[number]
export type FeeStatus = (typeof FEE_STATUSES)[number]
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export interface User {
  id: string
  name: string
  role: Role
}

export interface PublicProgram {
  code: string
  name: string
  feeCents: number
  instalments: number
}

export interface Program extends PublicProgram {
  students: number
}

export interface Account {
  id: string
  name: string
  email: string
  role: Role
}

export interface Activity {
  id: number
  at: string
  actorName: string
  actorRole: Role
  action: (typeof ACTIVITY_ACTIONS)[number]
  subject: string
  studentId: number | null
  amountCents: number | null
  /** Names of the fields that changed, never their values. */
  fields: string[]
}

export interface Instalment {
  dueOn: string
  amountCents: number
  paidCents: number
  overdue: boolean
}

export interface StudentSummary {
  id: number
  studentNo: string
  firstName: string
  lastName: string
  email: string
  programCode: string
  programName: string
  status: StudentStatus
  startDate: string
  feeCents: number
  paidCents: number
  balanceCents: number
  feeStatus: FeeStatus
  overdueCents: number
  overdueSince: string | null
  lastRemindedAt: string | null
}

export interface ReminderPreview {
  to: string
  subject: string
  body: string
  /** False when nothing can be sent: the demo, or no email service set up. */
  canSend: boolean
  lastRemindedAt: string | null
}

export interface ReminderResult {
  canSend: boolean
  done: number
  skipped: number
  failed: number
}

export interface Payment {
  id: number
  receiptNo: string
  amountCents: number
  paidOn: string
  method: PaymentMethod
  reference: string
  note: string
}

export type Student = StudentSummary &
  StudentInput & { payments: Payment[]; schedule: Instalment[] }

export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface Stats {
  totalStudents: number
  enrolled: number
  collectedCents: number
  outstandingCents: number
  overdueCents: number
  overdueStudents: number
  monthly: { month: string; amountCents: number }[]
  byStatus: Record<StudentStatus, number>
  byProgram: { code: string; name: string; students: number }[]
  recentPayments: (Payment & { studentId: number; studentName: string })[]
}
