export const config = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8787',
  currency: import.meta.env.VITE_CURRENCY ?? 'USD',
  locale: 'en',
  /** Printed at the top of receipts. */
  instituteName: import.meta.env.VITE_INSTITUTE_NAME ?? 'Sample Institute',
} as const

export const STORAGE_KEYS = { theme: 'theme', token: 'token' } as const
