export interface Email {
  to: string
  subject: string
  text: string
}

export type Mailer = (email: Email) => Promise<void>

/** Sends through Resend's HTTP API. Plain text only, so a name cannot inject markup. */
export const createResendMailer =
  (apiKey: string, from: string): Mailer =>
  async (email) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, ...email }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error(`Email service answered ${response.status}`)
  }
