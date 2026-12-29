import type {
  ApplicationInput,
  ListQuery,
  LoginInput,
  PaymentInput,
  ProgramInput,
  StudentInput,
  UserInput,
} from '@shared/schemas'
import type {
  Account,
  Activity,
  Paged,
  Program,
  ReminderPreview,
  ReminderResult,
  Role,
  Stats,
  Student,
  StudentSummary,
  User,
} from '@shared/types'
import { request } from './client'

interface Session {
  user: User
  token: string
}

export type StudentFilters = Partial<ListQuery>

function toQuery(filters: StudentFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return params.toString()
}

export const api = {
  reminderPreview: (id: number) => request<ReminderPreview>(`/api/students/${id}/reminder`),
  sendReminders: (studentId?: number) =>
    request<ReminderResult>('/api/reminders', 'POST', { studentId }),
  apply: (input: ApplicationInput) =>
    request<void>('/api/public/applications', 'POST', input),
  authOptions: () => request<{ demo: boolean }>('/api/auth/options'),
  login: (input: LoginInput) => request<Session>('/api/auth/login', 'POST', input),
  demoLogin: (role: Role) => request<Session>('/api/auth/demo', 'POST', { role }),
  me: () => request<User>('/api/auth/me'),
  programs: () => request<Program[]>('/api/programs'),
  stats: () => request<Stats>('/api/stats'),
  students: (filters: StudentFilters) =>
    request<Paged<StudentSummary>>(`/api/students?${toQuery(filters)}`),
  student: (id: number) => request<Student>(`/api/students/${id}`),
  createStudent: (input: StudentInput) => request<{ id: number }>('/api/students', 'POST', input),
  updateStudent: (id: number, input: StudentInput) =>
    request<void>(`/api/students/${id}`, 'PUT', input),
  deleteStudent: (id: number) => request<void>(`/api/students/${id}`, 'DELETE'),
  addPayment: (id: number, input: PaymentInput) =>
    request<void>(`/api/students/${id}/payments`, 'POST', input),
  deletePayment: (id: number, paymentId: number) =>
    request<void>(`/api/students/${id}/payments/${paymentId}`, 'DELETE'),
  importStudents: (rows: StudentInput[]) =>
    request<{ imported: number }>('/api/students/import', 'POST', { rows }),
  createProgram: (input: ProgramInput) => request<void>('/api/programs', 'POST', input),
  updateProgram: (code: string, input: ProgramInput) =>
    request<void>(`/api/programs/${code}`, 'PUT', input),
  deleteProgram: (code: string) => request<void>(`/api/programs/${code}`, 'DELETE'),
  users: () => request<Account[]>('/api/users'),
  createUser: (input: UserInput) => request<void>('/api/users', 'POST', input),
  deleteUser: (id: string) => request<void>(`/api/users/${id}`, 'DELETE'),
  activity: (page: number, studentId?: number) =>
    request<Paged<Activity>>(
      `/api/activity?page=${page}${studentId ? `&studentId=${studentId}` : ''}`,
    ),
}
