CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'viewer'))
);

CREATE TABLE IF NOT EXISTS programs (
  code      TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  fee_cents INTEGER NOT NULL CHECK (fee_cents >= 0)
);

CREATE TABLE IF NOT EXISTS students (
  id              SERIAL PRIMARY KEY,
  first_name      TEXT NOT NULL,
  last_name       TEXT NOT NULL,
  id_number       TEXT NOT NULL UNIQUE,
  email           TEXT NOT NULL,
  phone           TEXT NOT NULL,
  emergency_phone TEXT NOT NULL,
  date_of_birth   DATE NOT NULL,
  gender          TEXT NOT NULL,
  nationality     TEXT NOT NULL,
  address         TEXT NOT NULL DEFAULT '',
  program_code    TEXT NOT NULL REFERENCES programs (code),
  status          TEXT NOT NULL,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  -- Kept from the moment of enrolment, so a later price change does not rewrite old balances.
  fee_cents       INTEGER NOT NULL CHECK (fee_cents >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id           SERIAL PRIMARY KEY,
  student_id   INTEGER NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  paid_on      DATE NOT NULL,
  method       TEXT NOT NULL,
  reference    TEXT NOT NULL DEFAULT '',
  note         TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS payments_student_id ON payments (student_id);

-- Added after the first version. A program's plan is copied to the student, like its fee.
ALTER TABLE programs ADD COLUMN IF NOT EXISTS instalments INTEGER NOT NULL DEFAULT 6;
ALTER TABLE students ADD COLUMN IF NOT EXISTS instalments INTEGER NOT NULL DEFAULT 6;

CREATE TABLE IF NOT EXISTS activity (
  id           SERIAL PRIMARY KEY,
  at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_name   TEXT NOT NULL,
  actor_role   TEXT NOT NULL,
  action       TEXT NOT NULL,
  subject      TEXT NOT NULL,
  -- Not a foreign key, so the history outlives the record.
  student_id   INTEGER,
  amount_cents INTEGER,
  fields       TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS activity_student_id ON activity (student_id);

-- Equal monthly instalments from the start date; the last one takes the rounding.
CREATE OR REPLACE FUNCTION instalment_schedule(fee INTEGER, parts INTEGER, first_due DATE)
RETURNS TABLE (due_on DATE, amount INTEGER, cumulative INTEGER)
LANGUAGE sql IMMUTABLE AS $$
  SELECT (first_due + make_interval(months => n))::date,
         CASE WHEN n = parts - 1 THEN fee - (fee / parts) * n ELSE fee / parts END,
         CASE WHEN n = parts - 1 THEN fee ELSE (fee / parts) * (n + 1) END
  FROM generate_series(0, parts - 1) AS n
$$;

CREATE TABLE IF NOT EXISTS reminders (
  id           SERIAL PRIMARY KEY,
  student_id   INTEGER NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  amount_cents INTEGER NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('sending', 'sent', 'preview', 'failed'))
);

CREATE INDEX IF NOT EXISTS reminders_student_id ON reminders (student_id);

CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
