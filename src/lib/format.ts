import { config } from '@/config'

const money = new Intl.NumberFormat(config.locale, { style: 'currency', currency: config.currency })
const date = new Intl.DateTimeFormat(config.locale, { dateStyle: 'medium', timeZone: 'UTC' })

export const formatMoney = (cents: number) => money.format(cents / 100)
const dateTime = new Intl.DateTimeFormat(config.locale, { dateStyle: 'medium', timeStyle: 'short' })
const month = new Intl.DateTimeFormat(config.locale, { month: 'short', timeZone: 'UTC' })
const longMonth = new Intl.DateTimeFormat(config.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
/** "2026-03" to "Mar", or "March 2026". */
export const formatMonth = (value: string, long = false) =>
  (long ? longMonth : month).format(new Date(`${value}-01T00:00:00Z`))
const shortMoney = new Intl.NumberFormat(config.locale, {
  style: 'currency',
  currency: config.currency,
  notation: 'compact',
  maximumFractionDigits: 1,
})
/** "$12.5K", for chart axes. */
export const formatMoneyShort = (cents: number) => shortMoney.format(cents / 100)
export const formatDate = (iso: string) => date.format(new Date(`${iso}T00:00:00Z`))

/** "1,250.50" to 125050. NaN when it is not a plain amount. */
export function toCents(input: string): number {
  const clean = input.replace(/[,\s]/g, '')
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : Number.NaN
}
