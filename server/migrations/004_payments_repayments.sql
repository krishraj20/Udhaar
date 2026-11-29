-- Migration 004: Payments table and overdue tracking
PRAGMA foreign_keys = OFF;

-- Add late_days column to repayment_schedule if not present
CREATE TABLE IF NOT EXISTS repayment_schedule_new (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id        INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  installment_no INTEGER NOT NULL,
  due_date       TEXT    NOT NULL,
  amount_due     REAL    NOT NULL,
  principal_part REAL    NOT NULL,
  interest_part  REAL    NOT NULL,
  amount_paid    REAL    DEFAULT 0,
  status         TEXT    DEFAULT 'pending' CHECK(status IN ('pending','paid','partial','overdue')),
  late_days      INTEGER DEFAULT 0
);

INSERT INTO repayment_schedule_new (
  id, loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status
)
SELECT id, loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status
FROM repayment_schedule;

DROP TABLE IF EXISTS repayment_schedule;
ALTER TABLE repayment_schedule_new RENAME TO repayment_schedule;

CREATE INDEX IF NOT EXISTS idx_repayment_loan ON repayment_schedule(loan_id);
CREATE INDEX IF NOT EXISTS idx_repayment_due ON repayment_schedule(due_date);
CREATE INDEX IF NOT EXISTS idx_repayment_status ON repayment_schedule(status);

-- Payments table
DROP TABLE IF EXISTS payments;
CREATE TABLE payments (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id      INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount       REAL    NOT NULL,
  payment_date TEXT    NOT NULL,
  mode         TEXT    NOT NULL CHECK(mode IN ('cash','UPI','bank','other')),
  reference_no TEXT,
  note         TEXT,
  created_at   TEXT    DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_loan ON payments(loan_id);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);

PRAGMA foreign_keys = ON;

