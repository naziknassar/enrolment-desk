export const ROLES = ['admin', 'viewer'] as const
export const STUDENT_STATUSES = ['applied', 'enrolled', 'completed', 'withdrawn'] as const
export const FEE_STATUSES = ['unpaid', 'partial', 'paid'] as const
export const FEE_FILTERS = [...FEE_STATUSES, 'overdue'] as const
export const ACTIVITY_ACTIONS = [
  'studentApplied',
  'studentAdded',
  'studentUpdated',
  'studentDeleted',
  'studentsImported',
  'paymentAdded',
  'paymentRemoved',
  'reminderSent',
  'reminderPreviewed',
  'programAdded',
  'programUpdated',
  'programDeleted',
  'userAdded',
  'userRemoved',
] as const
export const GENDERS = ['female', 'male'] as const
export const PAYMENT_METHODS = ['cash', 'card', 'bank'] as const
export const SORT_FIELDS = ['name', 'studentNo', 'startDate', 'balance', 'overdue'] as const
export const SORT_DIRECTIONS = ['asc', 'desc'] as const

/** Ids of one-click demo sessions, which anyone can open. */
export const DEMO_PREFIX = 'demo-'

export const PAGE_SIZE = 10
export const EXPORT_LIMIT = 1000
export const IMPORT_LIMIT = 200
export const ACTIVITY_PAGE_SIZE = 20
export const MAX_INSTALMENTS = 24
export const DEFAULT_INSTALMENTS = 6
export const PASSWORD_MIN = 12
/** Nobody is chased more often than this. */
export const REMINDER_COOLDOWN_DAYS = 7
/** Most emails one click or scheduled run will send. */
export const REMINDER_BATCH = 50

export const LIMITS = {
  name: 60,
  programName: 80,
  idNumber: 30,
  email: 120,
  phone: 20,
  nationality: 60,
  address: 200,
  note: 200,
  reference: 60,
  search: 80,
  password: 200,
  amountCents: 100_000_000,
} as const
