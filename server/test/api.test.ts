import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { hashPassword } from '../src/auth'
import { createDb, type Db } from '../src/db'
import { seedDemo } from '../src/seed'

let db: Db
let app: ReturnType<typeof createApp>
let admin: string
/** A one-click demo administrator. */
let visitor: string
let viewer: string

const demoToken = async (role: string) =>
  (await request(app).post('/api/auth/demo').send({ role })).body.token as string

const as = (token: string) => ({ Authorization: `Bearer ${token}` })

const newStudent = {
  firstName: 'Test',
  lastName: 'Person',
  idNumber: 'T-1',
  email: 'test.person@example.com',
  phone: '+000 555 0000',
  emergencyPhone: '+000 555 0001',
  dateOfBirth: '2001-05-04',
  gender: 'female',
  nationality: 'Indian',
  programCode: 'SE',
  status: 'enrolled',
  startDate: '2026-01-10',
  endDate: '2028-01-10',
}

const payment = { amountCents: 1000, paidOn: '2026-02-01', method: 'cash' }

beforeAll(async () => {
  db = await createDb()
  await seedDemo(db)
  app = createApp({ db, demoMode: true, corsOrigins: [] })
  visitor = await demoToken('admin')
  await db.query(
    "INSERT INTO users (email, name, password_hash, role) VALUES ('owner@example.com', 'Owner', $1, 'admin')",
    [await hashPassword('test-password-123')],
  )
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password: 'test-password-123' })
  admin = login.body.token
  viewer = await demoToken('viewer')
})

afterAll(() => db.close())

describe('access', () => {
  it('rejects requests without a valid token', async () => {
    await request(app).get('/api/students').expect(401)
    await request(app).get('/api/students').set(as('nonsense')).expect(401)
  })

  it('lets a viewer read but not write', async () => {
    await request(app).get('/api/students').set(as(viewer)).expect(200)
    await request(app).post('/api/students').set(as(viewer)).send(newStudent).expect(403)
    await request(app).delete('/api/students/1').set(as(viewer)).expect(403)
    await request(app).post('/api/students/1/payments').set(as(viewer)).send(payment).expect(403)
  })

  it('masks identity and contact details for a viewer, and will not search them', async () => {
    const full = (await request(app).get('/api/students/1').set(as(admin))).body
    const masked = (await request(app).get('/api/students/1').set(as(viewer))).body
    expect(masked.idNumber).toContain('•')
    expect(masked.phone).not.toBe(full.phone)

    const found = await request(app).get(`/api/students?q=${full.idNumber}`).set(as(viewer))
    expect(found.body.total).toBe(0)
  })

  it('has no demo login when demo mode is off', async () => {
    const locked = createApp({ db, demoMode: false, corsOrigins: [] })
    await request(locked).post('/api/auth/demo').send({ role: 'admin' }).expect(404)
    await request(locked).get('/api/students').set(as(visitor)).expect(401)
  })

  it('signs in a real account with the right password only', async () => {
    const login = (password: string) =>
      request(app).post('/api/auth/login').send({ email: 'Owner@example.com', password })

    await login('wrong').expect(401)
    const { body } = await login('test-password-123').expect(200)
    await request(app).get('/api/auth/me').set(as(body.token)).expect(200)
  })
})

describe('students', () => {
  it('returns message codes for invalid input', async () => {
    const { body } = await request(app)
      .post('/api/students')
      .set(as(admin))
      .send({ ...newStudent, email: 'no', endDate: '2025-01-01', firstName: ' ' })
      .expect(422)
    expect(body.fields).toMatchObject({ email: 'invalidEmail', firstName: 'required' })
  })

  it('creates, updates, pays and deletes', async () => {
    const { body } = await request(app).post('/api/students').set(as(admin)).send(newStudent).expect(201)
    const url = `/api/students/${body.id}`

    await request(app).post('/api/students').set(as(admin)).send(newStudent).expect(422)
    await request(app)
      .put(url)
      .set(as(admin))
      .send({ ...newStudent, lastName: 'Changed', role: 'admin' })
      .expect(204)
    await request(app).post(`${url}/payments`).set(as(admin)).send(payment).expect(201)

    const student = (await request(app).get(url).set(as(admin))).body
    expect(student).toMatchObject({ lastName: 'Changed', paidCents: 1000, feeStatus: 'partial' })

    const tooMuch = await request(app)
      .post(`${url}/payments`)
      .set(as(admin))
      .send({ ...payment, amountCents: student.balanceCents + 1 })
      .expect(422)
    expect(tooMuch.body.fields.amountCents).toBe('exceedsBalance')

    await request(app).delete(`${url}/payments/${student.payments[0].id}`).set(as(admin)).expect(204)
    await request(app).delete(url).set(as(admin)).expect(204)
    await request(app).get(url).set(as(admin)).expect(404)
  })

  it('filters, sorts and pages', async () => {
    const { body } = await request(app)
      .get('/api/students?fee=unpaid&sort=balance&dir=desc&pageSize=3')
      .set(as(admin))
      .expect(200)
    expect(body.items).toHaveLength(3)
    expect(body.total).toBeGreaterThan(3)
    expect(body.items.every((item: { feeStatus: string }) => item.feeStatus === 'unpaid')).toBe(true)
    expect(body.items[0].balanceCents).toBeGreaterThanOrEqual(body.items[2].balanceCents)
  })

  it('treats search text as text', async () => {
    const { body } = await request(app).get("/api/students?q=%25'--").set(as(admin)).expect(200)
    expect(body.total).toBe(0)
  })

  it('adds up the dashboard figures', async () => {
    const { body } = await request(app).get('/api/stats').set(as(viewer)).expect(200)
    expect(body.totalStudents).toBe(42)
    expect(body.monthly).toHaveLength(12)
    expect(body.overdueStudents).toBeGreaterThan(0)
    expect(body.byProgram).toHaveLength(4)
  })
})

describe('instalments', () => {
  const create = async (overrides: object) =>
    (await request(app).post('/api/students').set(as(admin)).send({ ...newStudent, ...overrides }))
      .body.id as number
  const read = async (id: number) =>
    (await request(app).get(`/api/students/${id}`).set(as(admin))).body

  it('marks what is past due and clears it when paid', async () => {
    const id = await create({ idNumber: 'DUE-1', startDate: '2020-01-31', endDate: '2022-01-31' })
    const before = await read(id)
    expect(before.schedule).toHaveLength(12)
    expect(before.schedule[1].dueOn).toBe('2020-02-29')
    expect(before.schedule.reduce((sum: number, i: { amountCents: number }) => sum + i.amountCents, 0)).toBe(before.feeCents)
    expect(before).toMatchObject({ overdueCents: before.feeCents, overdueSince: '2020-01-31' })

    const first = before.schedule[0].amountCents
    await request(app).post(`/api/students/${id}/payments`).set(as(admin)).send({ ...payment, amountCents: first }).expect(201)
    const after = await read(id)
    expect(after).toMatchObject({ overdueCents: before.feeCents - first, overdueSince: '2020-02-29' })

    const list = await request(app).get('/api/students?fee=overdue&sort=overdue&dir=desc').set(as(admin))
    expect(list.body.items[0].overdueCents).toBeGreaterThan(0)
  })

  it('never counts an applicant or a future start as overdue', async () => {
    const applied = await create({ idNumber: 'DUE-2', status: 'applied', startDate: '2020-01-01', endDate: '2022-01-01' })
    const future = await create({ idNumber: 'DUE-3', startDate: '2090-01-01', endDate: '2092-01-01' })
    for (const id of [applied, future]) expect((await read(id)).overdueCents).toBe(0)
  })
})

describe('history', () => {
  it('records who changed what, for administrators only', async () => {
    const { body } = await request(app).post('/api/students').set(as(admin)).send({ ...newStudent, idNumber: 'LOG-1' })
    await request(app).put(`/api/students/${body.id}`).set(as(admin)).send({ ...newStudent, idNumber: 'LOG-1', phone: '+000 555 1234' }).expect(204)
    await request(app).delete(`/api/students/${body.id}`).set(as(admin)).expect(204)

    const log = await request(app).get(`/api/activity?studentId=${body.id}`).set(as(admin)).expect(200)
    expect(log.body.items.map((item: { action: string }) => item.action)).toEqual([
      'studentDeleted',
      'studentUpdated',
      'studentAdded',
    ])
    expect(log.body.items[1].fields).toEqual(['phone'])
    await request(app).get('/api/activity').set(as(viewer)).expect(403)
  })
})

describe('import', () => {
  const send = (rows: object[], token = admin) =>
    request(app).post('/api/students/import').set(as(token)).send({ rows })

  it('saves nothing when any row is wrong, and says which', async () => {
    const rows = [
      { ...newStudent, idNumber: 'IMP-1' },
      { ...newStudent, idNumber: 'IMP-1' },
      { ...newStudent, idNumber: 'IMP-3', email: 'no', programCode: 'SE' },
    ]
    const { body } = await send(rows).expect(422)
    expect(body.rows).toEqual([
      { row: 1, fields: { idNumber: 'duplicate' } },
      { row: 2, fields: { email: 'invalidEmail' } },
    ])
    const found = await request(app).get('/api/students?q=IMP-1').set(as(admin))
    expect(found.body.total).toBe(0)
  })

  it('saves a clean file, for administrators only', async () => {
    await send([{ ...newStudent, idNumber: 'IMP-9' }], viewer).expect(403)
    const { body } = await send([{ ...newStudent, idNumber: 'IMP-9' }]).expect(201)
    expect(body.imported).toBe(1)
  })
})

describe('programmes and users', () => {
  const program = { code: 'ux', name: 'Design Research', feeCents: 100_000, instalments: 4 }

  it('manages programmes and protects ones in use', async () => {
    await request(app).post('/api/programs').set(as(viewer)).send(program).expect(403)
    await request(app).post('/api/programs').set(as(admin)).send(program).expect(201)
    await request(app).post('/api/programs').set(as(admin)).send(program).expect(422)
    await request(app).put('/api/programs/UX').set(as(admin)).send({ ...program, feeCents: 120_000 }).expect(204)
    await request(app).delete('/api/programs/UX').set(as(admin)).expect(204)
    await request(app).delete('/api/programs/SE').set(as(admin)).expect(409)
  })

  it('keeps a demo visitor away from the risky actions', async () => {
    const account = { name: 'New', email: 'new@example.com', role: 'viewer', password: 'test-password-123' }
    const tries = [
      request(app).post('/api/users').send(account),
      request(app).post('/api/programs').send(program),
      request(app).put('/api/programs/SE').send(program),
      request(app).delete('/api/programs/SE'),
      request(app).delete('/api/students/1'),
      request(app).post('/api/students/import').send({ rows: [newStudent] }),
    ]
    for (const attempt of tries) {
      const res = await attempt.set(as(visitor)).expect(403)
      expect(res.body.code).toBe('demoLocked')
    }
    // Ordinary work stays open, so the demo can still be tried.
    await request(app).post('/api/students/1/payments').set(as(visitor)).send(payment).expect(201)
    await request(app).get('/api/users').set(as(viewer)).expect(403)
  })

  it('lets a real administrator manage accounts, but not remove themselves', async () => {
    const real = createApp({ db, demoMode: false, corsOrigins: [] })
    const { body } = await request(real)
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'test-password-123' })
    const owner = as(body.token)
    const account = { name: 'New', email: 'New@example.com', role: 'viewer', password: 'test-password-123' }

    await request(real).post('/api/users').set(owner).send({ ...account, password: 'short' }).expect(422)
    await request(real).post('/api/users').set(owner).send(account).expect(201)
    const users = (await request(real).get('/api/users').set(owner)).body
    expect(JSON.stringify(users)).not.toContain('password')
    const added = users.find((user: { email: string }) => user.email === 'new@example.com')
    await request(real).delete(`/api/users/${body.user.id}`).set(owner).expect(409)
    await request(real).delete(`/api/users/${added.id}`).set(owner).expect(204)
  })
})

describe('public applications', () => {
  const application = {
    ...newStudent,
    idNumber: 'APP-1',
    startDate: '2090-01-15',
    status: 'completed',
  }
  const apply = (body: object) => request(app).post('/api/public/applications').send(body)
  const find = async (id: string) =>
    (await request(app).get(`/api/students?q=${id}`).set(as(admin))).body

  it('lists programmes without sign-in and without enrolment numbers', async () => {
    const { body } = await request(app).get('/api/public/programs').expect(200)
    expect(body.length).toBeGreaterThan(0)
    expect(body[0]).not.toHaveProperty('students')
  })

  it('saves an applicant, deciding status and end date itself', async () => {
    await apply(application).expect(202)
    const list = await find('APP-1')
    expect(list.items[0].status).toBe('applied')
    const saved = (await request(app).get(`/api/students/${list.items[0].id}`).set(as(admin))).body
    expect(saved.endDate).toBe('2091-01-15')
  })

  it('answers a repeat or a bot the same way, saving nothing', async () => {
    await apply(application).expect(202)
    await apply({ ...application, idNumber: 'BOT-1', website: 'spam' }).expect(202)
    expect((await find('APP-1')).total).toBe(1)
    expect((await find('BOT-1')).total).toBe(0)
  })

  it('refuses a start date in the past', async () => {
    const { body } = await apply({ ...application, idNumber: 'APP-2', startDate: '2020-01-01' }).expect(422)
    expect(body.fields.startDate).toBe('dateInPast')
  })
})

describe('live updates', () => {
  it('needs a sign-in', async () => {
    await request(app).get('/api/events').expect(401)
  })
})

describe('reminders', () => {
  const overdue = async () =>
    (await request(app).get('/api/students?fee=overdue&sort=overdue&dir=desc').set(as(admin))).body
      .items

  it('previews without sending, for administrators only', async () => {
    const [student] = await overdue()
    await request(app).get(`/api/students/${student.id}/reminder`).set(as(viewer)).expect(403)
    await request(app).post('/api/reminders').set(as(viewer)).send({}).expect(403)

    const { body } = await request(app).get(`/api/students/${student.id}/reminder`).set(as(admin)).expect(200)
    expect(body).toMatchObject({ to: student.email, canSend: false })
    expect(body.body).toContain(student.studentNo)
    expect(body.body).not.toContain('{')
  })

  it('sends once, then leaves the student alone, and retries a failure', async () => {
    const sent: string[] = []
    let broken = true
    const real = createApp({
      db,
      demoMode: false,
      corsOrigins: [],
      reminders: {
        instituteName: 'Test',
        currency: 'USD',
        pauseMs: 0,
        mailer: async (email) => {
          if (broken) throw new Error('down')
          sent.push(email.to)
        },
      },
    })
    const { body: session } = await request(real)
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'test-password-123' })
    const [student] = await overdue()
    const send = () =>
      request(real).post('/api/reminders').set(as(session.token)).send({ studentId: student.id })

    expect((await send()).body).toMatchObject({ done: 0, failed: 1 })
    broken = false
    expect((await send()).body).toMatchObject({ done: 1 })
    expect((await send()).body).toMatchObject({ done: 0, skipped: 1 })
    expect(sent).toEqual([student.email])

    const all = await request(real).post('/api/reminders').set(as(session.token)).send({}).expect(200)
    expect(all.body.done).toBeGreaterThan(0)
    expect(sent).toHaveLength(1 + all.body.done)
    // Everyone has now been reminded, so a second run emails nobody.
    const again = await request(real).post('/api/reminders').set(as(session.token)).send({})
    expect(again.body.done).toBe(0)
  })

  it('refuses a student who owes nothing overdue', async () => {
    const { body } = await request(app).get('/api/students?fee=paid').set(as(admin))
    await request(app).post('/api/reminders').set(as(admin)).send({ studentId: body.items[0].id }).expect(409)
  })
})

describe('human check', () => {
  it('saves an application only when the check passes', async () => {
    const checked = createApp({
      db,
      demoMode: false,
      corsOrigins: [],
      captcha: async (token) => token === 'person',
    })
    const application = {
      ...newStudent,
      idNumber: 'HUMAN-1',
      startDate: new Date(Date.now() + 86_400_000 * 30).toISOString().slice(0, 10),
    }
    const send = (captchaToken: string) =>
      request(checked).post('/api/public/applications').send({ ...application, captchaToken })

    expect((await send('').expect(422)).body.code).toBe('captcha')
    await send('bot').expect(422)
    await send('person').expect(202)
    const { body } = await request(app).get('/api/students?q=HUMAN-1').set(as(admin))
    expect(body.total).toBe(1)
  })
})

describe('rate limit', () => {
  it('counts each visitor separately behind a proxy', async () => {
    const proxied = createApp({ db, demoMode: false, corsOrigins: [], clientIpHeader: 'cf-connecting-ip' })
    const remaining = async (visitor: string) => {
      const res = await request(proxied).get('/health').set('cf-connecting-ip', visitor)
      return Number(/r=(\d+)/.exec(res.headers.ratelimit as string)?.[1])
    }
    expect(await remaining('203.0.113.1')).toBe(299)
    expect(await remaining('203.0.113.1')).toBe(298)
    expect(await remaining('203.0.113.2')).toBe(299)
  })
})

describe('demo data', () => {
  it('never overwrites a database that holds real records', async () => {
    await db.query("DELETE FROM app_meta WHERE key = 'demo'")
    expect(await seedDemo(db)).toBe(false)
  })
})
