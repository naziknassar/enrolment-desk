import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { RequestHandler, Response } from 'express'
import { jwtVerify, SignJWT } from 'jose'
import { DEMO_PREFIX, ROLES } from '../../shared/constants'
import type { Role, User } from '../../shared/types'
import type { Db } from './db'
import { env } from './env'
import { ApiError } from './errors'

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>
const KEY_LENGTH = 64
const SESSION_LENGTH = '8h'
const secret = new TextEncoder().encode(env.JWT_SECRET)

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, KEY_LENGTH)
  return `${salt.toString('hex')}:${key.toString('hex')}`
}

// Checked when there is no account, so a wrong email takes as long as a wrong password.
const NO_ACCOUNT = `${'0'.repeat(32)}:${'0'.repeat(KEY_LENGTH * 2)}`

export async function verifyPassword(password: string, stored = NO_ACCOUNT): Promise<boolean> {
  const [salt, key] = stored.split(':')
  if (!salt || !key) return false
  const actual = await derive(password, Buffer.from(salt, 'hex'), KEY_LENGTH)
  return timingSafeEqual(actual, Buffer.from(key, 'hex'))
}

export const demoUser = (role: Role): User => ({ id: `${DEMO_PREFIX}${role}`, name: role, role })

export const signToken = (user: User) =>
  new SignJWT({ name: user.name, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setExpirationTime(SESSION_LENGTH)
    .sign(secret)

async function readUser(db: Db, demoEnabled: boolean, header = ''): Promise<User> {
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const id = await jwtVerify(token, secret, { algorithms: ['HS256'] })
    .then(({ payload }) => payload.sub ?? '')
    .catch(() => '')

  if (id.startsWith(DEMO_PREFIX)) {
    const role = ROLES.find((candidate) => `${DEMO_PREFIX}${candidate}` === id)
    if (demoEnabled && role) return demoUser(role)
  } else if (id) {
    // Read from the database so a removed or downgraded account takes effect at once.
    const [user] = await db.query<User>(
      'SELECT id::text AS id, name, role FROM users WHERE id = $1',
      [Number(id)],
    )
    if (user) return user
  }

  throw new ApiError(401, 'unauthorized')
}

export const isDemoUser = (user: User) => user.id.startsWith(DEMO_PREFIX)

export function requireAuth(db: Db, demoEnabled: boolean): RequestHandler {
  return async (req, res, next) => {
    res.locals.user = await readUser(db, demoEnabled, req.headers.authorization)
    next()
  }
}

export const currentUser = (res: Response) => res.locals.user as User

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== 'admin') throw new ApiError(403, 'forbidden')
  next()
}
