/** Answers whether the form was filled in by a person. */
export type CaptchaCheck = (token: string, ip: string) => Promise<boolean>

export const createTurnstileCheck =
  (secret: string): CaptchaCheck =>
  async (token, ip) => {
    if (!token) return false
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    })
    const result = (await response.json()) as { success?: unknown }
    return result.success === true
  }
