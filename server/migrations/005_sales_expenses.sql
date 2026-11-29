-- Migration 005: Sales and Expense tracking schema
PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS sales;

CREATE TABLE sales (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_date       TEXT    NOT NULL,
  sales_amount     REAL    NOT NULL DEFAULT 0,
  expense_amount   REAL    NOT NULL DEFAULT 0,
  expense_category TEXT    CHECK(expense_category IN ('stock','transport','rent','wages','other')),
  note             TEXT,
  created_at       TEXT    DEFAULT (datetime('now')),
  UNIQUE(user_id, entry_date)
);

CREATE INDEX IF NOT EXISTS idx_sales_user ON sales(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_entry_date ON sales(entry_date);
CREATE INDEX IF NOT EXISTS idx_sales_user_date ON sales(user_id, entry_date);

PRAGMA foreign_keys = ON;

