-- ============================================================
-- Migration 006: Notifications Table & User Reminder Settings
-- ============================================================

-- Add reminder preferences to users table
ALTER TABLE users ADD COLUMN email_enabled INTEGER DEFAULT 1;
ALTER TABLE users ADD COLUMN sms_enabled INTEGER DEFAULT 1;
ALTER TABLE users ADD COLUMN reminder_timing TEXT DEFAULT '3,1,0';

-- Recreate notifications table with full Phase 7 schema
DROP TABLE IF EXISTS notifications;

CREATE TABLE notifications (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  loan_id      INTEGER REFERENCES loans(id),
  schedule_id  INTEGER REFERENCES repayment_schedule(id),
  channel      TEXT    NOT NULL CHECK(channel IN ('email', 'sms', 'in-app')),
  type         TEXT    NOT NULL CHECK(type IN ('upcoming_3d', 'upcoming_1d', 'due_today', 'overdue', 'test')),
  message      TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'sent' CHECK(status IN ('sent', 'failed')),
  is_read      INTEGER DEFAULT 0,
  sent_at      TEXT    DEFAULT (datetime('now'))
);

-- Index to prevent duplicate reminder sends for the same installment, type and channel
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_schedule_type_channel
  ON notifications(schedule_id, type, channel)
  WHERE schedule_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_sent_at ON notifications(sent_at);

