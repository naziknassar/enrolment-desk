import { createI18n, useI18n } from 'vue-i18n'
import { config } from '@/config'
import en from './en'

type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}`
}[keyof T & string]

/** Every key in the dictionary. A misspelt or missing key fails the type check. */
export type MessageKey = Leaves<typeof en>

export const i18n = createI18n({ legacy: false, locale: config.locale, messages: { en } })

type Params = Record<string, string | number>

export const translate = (key: MessageKey, params: Params = {}): string =>
  i18n.global.t(key, params)

export function useT() {
  const { t } = useI18n()
  return (key: MessageKey, params: Params = {}): string => t(key, params)
}

/** Turns a code from the API or a schema into a sentence, with a safe fallback. */
export const errorText = (code: string): string =>
  translate(code in en.errors ? (`errors.${code}` as MessageKey) : 'errors.server')
