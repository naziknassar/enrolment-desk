/** Values starting with these would run as a formula in a spreadsheet. */
const FORMULA_START = /^[=+\-@\t\r]/

function cell(value: string | number): string {
  const text = String(value)
  const safe = typeof value === 'string' && FORMULA_START.test(text) ? `'${text}` : text
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export const toCsv = (rows: (string | number)[][]) =>
  rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** Reads quoted CSV. Returns null when a quote is left open. */
export function parseCsv(content: string): string[][] | null {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  const text = content.replace(/^\uFEFF/, '')

  const endValue = () => {
    // Undo the guard that toCsv adds against formulas.
    row.push(value.trim().replace(/^'(?=[=+\-@])/, ''))
    value = ''
  }
  const endRow = () => {
    endValue()
    if (row.some(Boolean)) rows.push(row)
    row = []
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]!
    if (quoted) {
      if (char !== '"') value += char
      else if (text[index + 1] === '"') value += text[(index += 1)]
      else quoted = false
    } else if (char === '"') quoted = true
    else if (char === ',') endValue()
    else if (char === '\n') endRow()
    else if (char !== '\r') value += char
  }
  if (quoted) return null
  if (value || row.length) endRow()
  return rows
}

export function downloadFile(name: string, content: string, type = 'text/csv;charset=utf-8') {
  // The BOM makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  URL.revokeObjectURL(url)
}
