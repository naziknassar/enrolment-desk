import type { EntryKey } from '@pinia/colada'
import { api, type StudentFilters } from '@/api'

/** Every cached request, in one place. */
export const queries = {
  authOptions: () => [() => ['auth-options'] as EntryKey, api.authOptions] as const,
  programs: () => [() => ['programs'] as EntryKey, api.programs] as const,
  stats: () => [() => ['stats'] as EntryKey, api.stats] as const,
  users: () => [() => ['users'] as EntryKey, api.users] as const,
  students: (filters: () => StudentFilters) =>
    [() => ['students', { ...filters() }] as EntryKey, () => api.students(filters())] as const,
  reminder: (id: number) =>
    [() => ['reminder', id] as EntryKey, () => api.reminderPreview(id)] as const,
  student: (id: number) => [() => ['student', id] as EntryKey, () => api.student(id)] as const,
  activity: (page: () => number, studentId?: number) =>
    [
      () => ['activity', page(), studentId ?? 0] as EntryKey,
      () => api.activity(page(), studentId),
    ] as const,
}
