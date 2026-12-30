import cors from 'cors'
import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { z } from 'zod'
import { ROLES } from '../../shared/constants'
import {
  applicationSchema,
  fieldErrors,
  importSchema,
  listQuerySchema,
  loginSchema,
  paymentSchema,
  programSchema,
  reminderSchema,
  studentSchema,
  userSchema,
} from '../../shared/schemas'
import type { User } from '../../shared/types'
import { listActivity } from './activity'
import {
  createProgram,
  createUser,
  deleteProgram,
  deleteUser,
  listPrograms,
  listUsers,
  updateProgram,
} from './admin'
import { listPublicPrograms, submitApplication } from './applications'
import type { CaptchaCheck } from './captcha'
import { currentUser, demoUser, isDemoUser, requireAdmin, requireAuth, signToken, verifyPassword } from './auth'
import type { Db } from './db'
import { ApiError, notFound } from './errors'
import { createEvents } from './events'
import { previewReminder, sendReminders, type ReminderSettings } from './reminders'
import {
  addPayment,
  createStudent,
  deletePayment,
  deleteStudent,
  getStats,
  getStudent,
  importStudents,
  listStudents,
  updateStudent,
} from './students'

const MINUTE = 60_000
const DEMO_STUDENT_CAP = 200

interface Options {
  db: Db
  demoMode: boolean
  corsOrigins: string[]
  reminders?: ReminderSettings
  clientIpHeader?: string
  captcha?: CaptchaCheck
}

const activityQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  studentId: z.coerce.number().int().positive().optional(),
})

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new ApiError(422, 'validation', fieldErrors(result.error))
  return result.data
}

const idSchema = z.coerce.number().int().positive().max(2_147_483_647)

function readId(req: Request, name = 'id'): number {
  const result = idSchema.safeParse(req.params[name])
  if (!result.success) throw notFound()
  return result.data
}

const PREVIEW_ONLY: ReminderSettings = {
  mailer: null,
  instituteName: 'Sample Institute',
  currency: 'USD',
  pauseMs: 0,
}

export function createApp(options: Options) {
  const { db, demoMode, corsOrigins, reminders = PREVIEW_ONLY, clientIpHeader, captcha } =
    options

  // Behind several proxies, req.ip is one of the proxies, not the visitor.
  const visitorIp = (req: Request) =>
    (clientIpHeader ? req.get(clientIpHeader) : undefined) ?? req.ip ?? ''

  /** Counted per visitor. */
  const limit = (max: number, windowMinutes: number) =>
    rateLimit({
      windowMs: windowMinutes * MINUTE,
      limit: max,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      keyGenerator: (req) => ipKeyGenerator(visitorIp(req)),
      handler: (_req, res) => {
        res.status(429).json({ code: 'rateLimited' })
      },
    })

  const app = express()
  const events = createEvents()
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: corsOrigins }))
  // Read by the application site's server for every visitor, so it sits outside the rate limit.
  app.get('/api/public/programs', async (_req, res) => {
    res.set('Cache-Control', 'public, max-age=60').json(await listPublicPrograms(db))
  })

  app.use(limit(300, 5))
  // A file of students is larger than any other request.
  app.use('/api/students/import', express.json({ limit: '500kb' }))
  app.use(express.json({ limit: '20kb' }))

  app.get('/health', (_req, res) => {
    res.json({ ok: true })
  })

  const session = async (user: User) => ({ user, token: await signToken(user) })
  const loginLimit = limit(20, 15)

  app.get('/api/auth/options', (_req, res) => {
    res.json({ demo: demoMode })
  })

  app.post('/api/auth/login', loginLimit, async (req, res) => {
    const { email, password } = parse(loginSchema, req.body)
    const [account] = await db.query<User & { hash: string }>(
      'SELECT id::text AS id, name, role, password_hash AS hash FROM users WHERE email = $1',
      [email.toLowerCase()],
    )
    if (!(await verifyPassword(password, account?.hash)) || !account) {
      throw new ApiError(401, 'invalidCredentials')
    }
    res.json(await session({ id: account.id, name: account.name, role: account.role }))
  })

  app.post('/api/auth/demo', loginLimit, async (req, res) => {
    if (!demoMode) throw notFound()
    const { role } = parse(z.object({ role: z.enum(ROLES) }), req.body)
    res.json(await session(demoUser(role)))
  })

  async function assertDemoRoom() {
    if (!demoMode) return
    const [count] = await db.query<{ total: number }>('SELECT count(*)::int AS total FROM students')
    if ((count?.total ?? 0) >= DEMO_STUDENT_CAP) throw new ApiError(409, 'demoLimit')
  }

  app.post('/api/public/applications', limit(10, 15), events.publishAfterChange, async (req, res) => {
    const input = parse(applicationSchema, req.body)
    if (captcha && !(await captcha(input.captchaToken, visitorIp(req)))) {
      throw new ApiError(422, 'captcha')
    }
    await assertDemoRoom()
    await submitApplication(db, input)
    res.status(202).end()
  })

  const api = express.Router()
  api.use(requireAuth(db, demoMode))
  api.get('/events', events.stream)
  api.use(events.publishAfterChange)

  // Anyone can open a demo session, so it cannot create sign-ins, change what the public
  // site shows, delete records or bring in a file. Real accounts are not affected.
  const lockedInDemo: RequestHandler = (_req, res, next) => {
    if (isDemoUser(currentUser(res))) throw new ApiError(403, 'demoLocked')
    next()
  }

  api.get('/auth/me', (_req, res) => {
    res.json(currentUser(res))
  })

  api.get('/programs', async (_req, res) => {
    res.json(await listPrograms(db))
  })

  api.post('/programs', requireAdmin, lockedInDemo, async (req, res) => {
    await createProgram(db, parse(programSchema, req.body), currentUser(res))
    res.status(201).end()
  })

  api.put('/programs/:code', requireAdmin, lockedInDemo, async (req, res) => {
    const input = parse(programSchema, req.body)
    await updateProgram(db, String(req.params.code), input, currentUser(res))
    res.status(204).end()
  })

  api.delete('/programs/:code', requireAdmin, lockedInDemo, async (req, res) => {
    await deleteProgram(db, String(req.params.code), currentUser(res))
    res.status(204).end()
  })

  api.get('/users', requireAdmin, async (_req, res) => {
    res.json(await listUsers(db))
  })

  api.post('/users', requireAdmin, lockedInDemo, async (req, res) => {
    await createUser(db, parse(userSchema, req.body), currentUser(res))
    res.status(201).end()
  })

  api.delete('/users/:id', requireAdmin, lockedInDemo, async (req, res) => {
    await deleteUser(db, readId(req), currentUser(res))
    res.status(204).end()
  })

  api.get('/students/:id/reminder', requireAdmin, async (req, res) => {
    res.json(await previewReminder(db, readId(req), reminders))
  })

  api.post('/reminders', requireAdmin, async (req, res) => {
    const { studentId } = parse(reminderSchema, req.body)
    res.json(await sendReminders(db, reminders, currentUser(res), studentId))
  })

  api.get('/activity', requireAdmin, async (req, res) => {
    const { page, studentId } = parse(activityQuery, req.query)
    res.json(await listActivity(db, page, studentId))
  })

  api.get('/stats', async (_req, res) => {
    res.json(await getStats(db))
  })

  api.get('/students', async (req, res) => {
    const filters = parse(listQuerySchema, req.query)
    res.json(await listStudents(db, filters, currentUser(res).role))
  })

  api.get('/students/:id', async (req, res) => {
    res.json(await getStudent(db, readId(req), currentUser(res).role))
  })

  api.post('/students', requireAdmin, async (req, res) => {
    const input = parse(studentSchema, req.body)
    await assertDemoRoom()
    res.status(201).json({ id: await createStudent(db, input, currentUser(res)) })
  })

  api.post('/students/import', requireAdmin, lockedInDemo, async (req, res) => {
    const { rows } = parse(importSchema, req.body)
    res.status(201).json({ imported: await importStudents(db, rows, currentUser(res)) })
  })

  api.put('/students/:id', requireAdmin, async (req, res) => {
    await updateStudent(db, readId(req), parse(studentSchema, req.body), currentUser(res))
    res.status(204).end()
  })

  api.delete('/students/:id', requireAdmin, lockedInDemo, async (req, res) => {
    await deleteStudent(db, readId(req), currentUser(res))
    res.status(204).end()
  })

  api.post('/students/:id/payments', requireAdmin, async (req, res) => {
    await addPayment(db, readId(req), parse(paymentSchema, req.body), currentUser(res))
    res.status(201).end()
  })

  api.delete('/students/:id/payments/:paymentId', requireAdmin, async (req, res) => {
    await deletePayment(db, readId(req), readId(req, 'paymentId'), currentUser(res))
    res.status(204).end()
  })

  app.use('/api', api)
  app.use(() => {
    throw notFound()
  })

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ApiError) {
      const { code, fields, rows } = error
      res.status(error.status).json({ code, fields, rows })
    } else if (typeof error?.status === 'number' && error.status < 500) {
      res.status(error.status).json({ code: 'badRequest' })
    } else {
      process.stderr.write(`${error?.stack ?? error}\n`)
      res.status(500).json({ code: 'server' })
    }
  }
  app.use(onError)

  return app
}
