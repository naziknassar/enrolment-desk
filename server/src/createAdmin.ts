import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { ROLES } from '../../shared/constants'
import { hashPassword } from './auth'
import { createDb } from './db'
import { env } from './env'

/* Creates or updates a real account. Reads from the environment so no password lands in the code. */
const account = z
  .object({
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(12),
    ADMIN_NAME: z.string().min(1).default('Administrator'),
    ADMIN_ROLE: z.enum(ROLES).default('admin'),
  })
  .parse(process.env)

const db = await createDb(env.DATABASE_URL, fileURLToPath(new URL('../../.data/db', import.meta.url)))

await db.query(
  `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4)
   ON CONFLICT (email) DO UPDATE SET name = $2, password_hash = $3, role = $4`,
  [
    account.ADMIN_EMAIL.toLowerCase(),
    account.ADMIN_NAME,
    await hashPassword(account.ADMIN_PASSWORD),
    account.ADMIN_ROLE,
  ],
)
await db.close()
process.stdout.write(`Saved ${account.ADMIN_ROLE} account.\n`)
