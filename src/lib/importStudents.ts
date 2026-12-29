import type { StudentInput } from '@shared/schemas'

export const IMPORT_FIELDS = [
  'firstName',
  'lastName',
  'idNumber',
  'email',
  'phone',
  'emergencyPhone',
  'dateOfBirth',
  'gender',
  'nationality',
  'address',
  'programCode',
  'status',
  'startDate',
  'endDate',
] as const satisfies (keyof StudentInput)[]

type Field = (typeof IMPORT_FIELDS)[number]

/**
 * Turns parsed CSV into one object per student. Columns may be in any order and are matched by
 * their label or field name. Returns null when a column is missing.
 */
export function toStudentRows(
  [header = [], ...lines]: string[][],
  label: (field: Field) => string,
): Record<Field, string>[] | null {
  const names = header.map((name) => name.toLowerCase())
  const columns = IMPORT_FIELDS.map((field) => ({
    field,
    index: names.findIndex((name) => name === field.toLowerCase() || name === label(field).toLowerCase()),
  }))
  if (columns.some((column) => column.index < 0)) return null

  return lines.map((line) => {
    const row = Object.fromEntries(
      columns.map(({ field, index }) => [field, line[index] ?? '']),
    ) as Record<Field, string>
    row.gender = row.gender.toLowerCase()
    row.status = row.status.toLowerCase()
    row.programCode = row.programCode.toUpperCase()
    return row
  })
}
