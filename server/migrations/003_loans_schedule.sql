-- Migration 003: Phase 2 Loans & Repayment Schedule Schema
PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS repayment_schedule;
DROP TABLE IF EXISTS loans;

CREATE TABLE loans (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lender_name   TEXT    NOT NULL,
  lender_type   TEXT    NOT NULL CHECK(lender_type IN ('bank','SHG','MFI','moneylender','friend','other')),
  principal     REAL    NOT NULL,
  interest_rate REAL    NOT NULL,
  interest_type TEXT    NOT NULL CHECK(interest_type IN ('flat','reducing')),
  start_date    TEXT    NOT NULL,
  tenure_count  INTEGER NOT NULL,
  frequency     TEXT    NOT NULL CHECK(frequency IN ('daily','weekly','monthly')),
  status        TEXT    DEFAULT 'active' CHECK(status IN ('active','closed','overdue')),
  notes         TEXT,
  created_at    TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE repayment_schedule (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id        INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  installment_no INTEGER NOT NULL,
  due_date       TEXT    NOT NULL,
  amount_due     REAL    NOT NULL,
  principal_part REAL    NOT NULL,
  interest_part  REAL    NOT NULL,
  amount_paid    REAL    DEFAULT 0,
  status         TEXT    DEFAULT 'pending' CHECK(status IN ('pending','paid','partial','overdue'))
);

CREATE INDEX IF NOT EXISTS idx_loans_user ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_repayment_loan ON repayment_schedule(loan_id);
CREATE INDEX IF NOT EXISTS idx_repayment_due ON repayment_schedule(due_date);
CREATE INDEX IF NOT EXISTS idx_repayment_status ON repayment_schedule(status);

PRAGMA foreign_keys = ON;

