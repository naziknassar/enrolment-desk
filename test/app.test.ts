import { paymentSchema, studentSchema, fieldErrors } from '@shared/schemas'
import { describe, expect, it } from 'vitest'
import { errorText } from '@/i18n'
import en from '@/i18n/en'
import { parseCsv, toCsv } from '@/lib/csv'
import { IMPORT_FIELDS, toStudentRows } from '@/lib/importStudents'
import { toCents } from '@/lib/format'

describe('money input', () => {
  it('reads plain amounts and rejects the rest', () => {
    expect(toCents('1,250.50')).toBe(125050)
    expect(toCents('0.1')).toBe(10)
    for (const bad of ['', '-5', '1e3', '2.345', 'abc']) expect(toCents(bad)).toBeNaN()
  })
})

describe('CSV export', () => {
  it('quotes separators and neutralises spreadsheet formulas', () => {
    expect(toCsv([['a,b', 'say "hi"', '=SUM(A1)', -5]])).toBe(`"a,b","say ""hi""",'=SUM(A1),-5`)
  })
})

describe('CSV import', () => {
  it('reads what the export writes, including quotes, line breaks and phone numbers', () => {
    const rows = [['a,b', 'say "hi"', 'two\nlines', '+000 555']]
    expect(parseCsv(`\uFEFF${toCsv(rows)}\r\n\r\n`)).toEqual(rows)
    expect(parseCsv('a,"open')).toBeNull()
  })

  it('matches columns by name in any order and reports a missing one', () => {
    const header = [...IMPORT_FIELDS].reverse()
    const line = header.map((field) => (field === 'programCode' ? 'se' : 'Female'))
    const [row] = toStudentRows([header, line], (field) => field) ?? []
    expect(row).toMatchObject({ programCode: 'SE', gender: 'female', firstName: 'Female' })
    expect(toStudentRows([header.slice(1)], (field) => field)).toBeNull()
  })
})

describe('messages', () => {
  it('has a sentence for every code the schemas can produce', () => {
    const errors = [studentSchema.safeParse({}), paymentSchema.safeParse({})].flatMap((result) =>
      result.success ? [] : Object.values(fieldErrors(result.error)),
    )
    expect(errors.length).toBeGreaterThan(5)
    for (const code of errors) expect(Object.keys(en.errors)).toContain(code)
  })

  it('falls back safely for an unknown code', () => {
    expect(errorText('somethingNew')).toBe(en.errors.server)
  })
})
