import { randomBytes } from 'node:crypto'
import { z } from 'zod'

const flag = z.enum(['true', 'false']).transform((value) => value === 'true')

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(8787),
  DATABASE_URL: z.string().optional(),
  /** Where the built-in database keeps its files. */
  DATA_DIR: z.string().optional(),
  JWT_SECRET: z.string().min(32).optional(),
  CORS_ORIGIN: z.string().default('http://localhost:5173,http://localhost:3200'),
  DEMO_MODE: flag.default(false),
  /** Turnstile on the public form. Without it, applications are not checked. */
  TURNSTILE_SECRET_KEY: z.string().optional(),
  /** Header the host's proxy puts the visitor's address in. Only set it behind such a proxy. */
  CLIENT_IP_HEADER: z.string().toLowerCase().optional(),
  /** Both needed before any reminder is really sent. */
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  INSTITUTE_NAME: z.string().default('Sample Institute'),
  CURRENCY: z.string().length(3).default('USD'),
  DEMO_RESET_HOURS: z.coerce.number().min(1).default(6),
})

const parsed = schema.parse(process.env)
const isProduction = parsed.NODE_ENV === 'production'

if (isProduction && (!parsed.JWT_SECRET || !parsed.DATABASE_URL)) {
  throw new Error('JWT_SECRET and DATABASE_URL are required in production')
}

export const env = {
  ...parsed,
  isProduction,
  JWT_SECRET: parsed.JWT_SECRET ?? randomBytes(32).toString('hex'),
  CORS_ORIGINS: parsed.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
}
