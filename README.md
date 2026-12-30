# Enrolment Desk

Student admissions and fee tracking for training institutes. Staff see who has applied, who is
enrolled and who still owes fees, without keeping a spreadsheet.

## What it does

- **Online applications:** a public, server-rendered site where applicants choose a programme and apply. They appear on open dashboards straight away.
- **Reminders:** preview the email, then send it to one student or everyone overdue. Nobody is emailed more than once a week, and every send is logged.
- **Overdue list:** fees are split into monthly instalments, so staff see who is behind, by how much and since when.
- **Dashboard:** student numbers, fees collected, outstanding and overdue, a twelve month trend and recent payments.
- **Students:** search, filter, sort and page through records. CSV export, and CSV import that reports problems line by line and saves all rows or none.
- **Fees:** record part payments and print a receipt. The server refuses to take more than is owed.
- **Management:** add programmes with their fee and instalment plan, and add or remove users.
- **History:** who added, changed or deleted what, and when.
- **Roles:** administrators can change data. View-only accounts cannot, and see identity and contact numbers masked.
- **Installable:** the dashboard can be installed and opens offline. Student records are never stored on the device.
- **Comfort:** light, dark and system themes, phone to desktop layouts, keyboard friendly.

## Built with

| Part | Tools |
| --- | --- |
| Dashboard | Vue 3 (`<script setup>`), TypeScript, Vite, Pinia, Pinia Colada, Vue Router, vue-i18n, Tailwind CSS, Reka UI, D3, PWA |
| Application site | Nuxt 4 with server rendering, sharing the dashboard's components and rules |
| API | Node, Express 5, Zod, JWT |
| Data | PostgreSQL |
| Quality | Vitest, Supertest, Playwright, axe accessibility checks, ESLint, GitHub Actions |

## Run it

Needs Node 24.11 or newer (Nuxt requires it). No database to install: without `DATABASE_URL` the API uses an embedded
Postgres in `.data/`.

```bash
npm install
cp server/.env.example server/.env
npm start          # API, dashboard and application site, Ctrl+C stops all
```

Open the dashboard at http://localhost:5173 and choose a demo role. The application site is at
http://localhost:3200. All sample students are made up.

## Check it

```bash
npm run lint
npm test
npm run test:e2e   # browser tests, using your installed Chrome
npm run build
```

## How it is put together

```
shared/   validation rules and types, used by both sides
server/   Express API and SQL
src/      Vue dashboard
apply/    Nuxt application site
e2e/      Playwright tests
```

A few decisions worth knowing:

- **One set of rules.** The form and the API validate with the same Zod schemas.
- **The server decides.** Route guards in the app are for convenience. Every write checks the role again.
- **Codes, not sentences.** The API returns error codes and the app translates them.
- **Money is whole cents,** and a student keeps the fee and instalment plan they enrolled with when prices change.
- **Overdue is worked out, never stored,** so it cannot drift from the payments.
- **History records which fields changed, not their values,** to avoid a second copy of personal data.
- **The demo cannot send email,** so visitors cannot use it to contact anyone.
- **Demo sessions are limited.** They cannot change programmes or accounts, delete students or import files.
- **Live updates send no data.** The server only says that something changed, and the dashboard asks again with its own permissions.
- **The public form gives nothing away.** A repeat ID number gets the same answer as a new one.
- **Demo mode is safe to leave on for a demo only.** It refuses to touch a database holding records it did not create.

## Deploy

**Database (Neon):** create a database and copy its connection string. Tables are created on first start.

**API (Render):** create a Blueprint from this repo (`render.yaml`), then set `DATABASE_URL`, and
`CORS_ORIGIN` to the dashboard and application site addresses, separated by a comma.

**Dashboard (Cloudflare Workers):** import the repo with build command `npm run build` and deploy
command `npx wrangler deploy`. Add the build variables `VITE_API_URL` (the Render address),
`VITE_APPLY_URL` (the application site address, for the link on the sign-in page) and optionally `VITE_CURRENCY` and `VITE_INSTITUTE_NAME` (printed on receipts).

**Application site (Cloudflare Workers):** import the same repo again as `enrolment-desk-apply`, with
build command `npm run build:apply` and deploy command
`npx wrangler deploy --config apply/wrangler.jsonc`. Add the build variables `VITE_API_URL`,
`NITRO_PRESET=cloudflare_module` and, on a demo, `VITE_DASHBOARD_URL` (the dashboard address).

After this setup, every push to `main` deploys the API and both sites. Database changes in
`server/src/schema.sql` are applied when the API starts.

### Running a public demo

- `CLIENT_IP_HEADER` and `DEMO_RESET_HOURS` are set by `render.yaml`.
- **Turnstile:** create a widget in Cloudflare for the application site's domain. Put the secret key in
  `TURNSTILE_SECRET_KEY` on the API and the site key in `VITE_TURNSTILE_SITE_KEY` on the application
  site. Set both or neither: with only the secret, every application is refused.
- **Banner:** set `VITE_CONTACT_URL` and/or `VITE_CONTACT_EMAIL` on both sites.

### Sending reminders

Create a [Resend](https://resend.com) account, verify your sending domain, then set `RESEND_API_KEY`,
`EMAIL_FROM`, `INSTITUTE_NAME` and `CURRENCY` on the API, with `DEMO_MODE=false`. To send on a
schedule, run `npm run send-reminders -w server` as a cron job with the same variables.

### Real use instead of a demo

Set `DEMO_MODE=false`, use an empty database and create the first administrator. Programmes and other
users are then added from the app.

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' DATABASE_URL=... npm run create-admin -w server
```

## Not included yet

Changing a password or role (remove the user and add them again), reminders by SMS, and custom due
dates for one student.
