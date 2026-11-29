-- ============================================================
-- VendorLoan Tracker — Initial Schema
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  phone         TEXT    UNIQUE NOT NULL,
  email         TEXT,
  password_hash TEXT    NOT NULL,
  shop_type     TEXT,
  language      TEXT    DEFAULT 'en',
  created_at    TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS loans (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  lender_name    TEXT    NOT NULL,
  principal      REAL    NOT NULL,
  interest_rate  REAL    DEFAULT 0,
  tenure_months  INTEGER,
  start_date     TEXT    NOT NULL,
  end_date       TEXT,
  status         TEXT    DEFAULT 'active'
                         CHECK(status IN ('active','closed','overdue','defaulted')),
  notes          TEXT,
  created_at     TEXT    DEFAULT (datetime('now')),
  updated_at     TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS repayment_schedule (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id     INTEGER NOT NULL REFERENCES loans(id),
  due_date    TEXT    NOT NULL,
  amount_due  REAL    NOT NULL,
  status      TEXT    DEFAULT 'pending'
                      CHECK(status IN ('pending','paid','overdue','partial')),
  created_at  TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id         INTEGER NOT NULL REFERENCES loans(id),
  schedule_id     INTEGER REFERENCES repayment_schedule(id),
  amount          REAL    NOT NULL,
  payment_date    TEXT    NOT NULL,
  payment_method  TEXT,
  reference_no    TEXT,
  notes           TEXT,
  created_at      TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  sale_date   TEXT    NOT NULL,
  amount      REAL    NOT NULL,
  category    TEXT,
  description TEXT,
  created_at  TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id),
  type          TEXT    NOT NULL,
  title         TEXT    NOT NULL,
  message       TEXT,
  is_read       INTEGER DEFAULT 0,
  related_id    INTEGER,
  related_type  TEXT,
  created_at    TEXT    DEFAULT (datetime('now'))
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_loans_user        ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_loans_status       ON loans(status);
CREATE INDEX IF NOT EXISTS idx_repayment_loan     ON repayment_schedule(loan_id);
CREATE INDEX IF NOT EXISTS idx_repayment_status   ON repayment_schedule(status);
CREATE INDEX IF NOT EXISTS idx_payments_loan      ON payments(loan_id);
CREATE INDEX IF NOT EXISTS idx_sales_user         ON sales(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_date         ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

