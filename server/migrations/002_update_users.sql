-- Migration 002: Add shop_type and language if not present, and unique phone index
PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS users_temp (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  phone         TEXT    UNIQUE NOT NULL,
  email         TEXT,
  password_hash TEXT    NOT NULL,
  shop_type     TEXT,
  language      TEXT    DEFAULT 'en',
  created_at    TEXT    DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO users_temp (id, name, phone, email, password_hash, created_at)
  SELECT id, name, COALESCE(phone, '0000000000'), email, password_hash, created_at FROM users;

DROP TABLE IF EXISTS users;
ALTER TABLE users_temp RENAME TO users;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

PRAGMA foreign_keys = ON;

