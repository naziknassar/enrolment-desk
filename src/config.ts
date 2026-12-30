export const config = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:8787',
  /** The public application site. Without it, the dashboard shows no link to it. */
  applyUrl: import.meta.env.VITE_APPLY_URL ?? (import.meta.env.DEV ? 'http://localhost:3200' : ''),
  /** The staff dashboard. Set it on a demo so visitors of the application site can find it. */
  dashboardUrl:
    import.meta.env.VITE_DASHBOARD_URL ?? (import.meta.env.DEV ? 'http://localhost:5173' : ''),
  /** Turnstile's public site key. Without it, the application form has no check. */
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '',
  /** Set either on a public demo to show a "want this?" banner. */
  contactUrl: import.meta.env.VITE_CONTACT_URL ?? '',
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL ?? '',
  currency: import.meta.env.VITE_CURRENCY ?? 'USD',
  locale: 'en',
  /** Printed at the top of receipts. */
  instituteName: import.meta.env.VITE_INSTITUTE_NAME ?? 'Sample Institute',
} as const

export const STORAGE_KEYS = { theme: 'theme', token: 'token' } as const
