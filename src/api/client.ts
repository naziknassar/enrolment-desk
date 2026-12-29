import { config, STORAGE_KEYS } from '@/config'

export interface RowError {
  row: number
  fields: Record<string, string>
}

export class RequestError extends Error {
  constructor(
    readonly code: string,
    readonly fields: Record<string, string> = {},
    readonly rows: RowError[] = [],
  ) {
    super(code)
  }
}

let onSignedOut = () => {}

/** Called when the API says the session is no longer valid. */
export const setSignedOutHandler = (handler: () => void) => {
  onSignedOut = handler
}

export const tokenStore = {
  // There is no session while a page is rendered on the server.
  get: () => (typeof window === 'undefined' ? null : sessionStorage.getItem(STORAGE_KEYS.token)),
  set: (token: string) => sessionStorage.setItem(STORAGE_KEYS.token, token),
  clear: () => sessionStorage.removeItem(STORAGE_KEYS.token),
}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = tokenStore.get()
  const response = await fetch(`${config.apiUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new RequestError('network')
  })

  if (response.ok) {
    return (response.status === 204 || response.status === 202 || response.headers.get('content-length') === '0'
      ? undefined
      : await response.json().catch(() => undefined)) as T
  }

  const error = (await response.json().catch(() => ({}))) as {
    code?: string
    fields?: Record<string, string>
    rows?: RowError[]
  }
  if (error.code === 'unauthorized') onSignedOut()
  throw new RequestError(error.code ?? 'server', error.fields, error.rows)
}
