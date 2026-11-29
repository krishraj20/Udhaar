const cron = require('node-cron');
const { queryAll, queryOne, run } = require('../db');
const { checkAndUpdateOverdue } = require('./payments');
const { getSMSProvider } = require('./smsProvider');
const { sendEmail, renderEmailHTML } = require('./emailProvider');

function getLocalDates() {
  const now = new Date();
  const format = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayStr = format(now);

  const in1Day = new Date(now);
  in1Day.setDate(in1Day.getDate() + 1);
  const in1DayStr = format(in1Day);

  const in3Days = new Date(now);
  in3Days.setDate(in3Days.getDate() + 3);
  const in3DaysStr = format(in3Days);

  return { todayStr, in1DayStr, in3DaysStr };
}

/**
 * Scan database for installments requiring reminders:
 * - 3 days before due date (upcoming_3d)
 * - 1 day before due date (upcoming_1d)
 * - On due date (due_today)
 * - Overdue installments (overdue)
 *
 * Prevents duplicate sends for the same installment, type, and channel.
 */
async function runRemindersCheck() {
  // 1. Refresh overdue statuses in repayment_schedule
  checkAndUpdateOverdue();

  const { todayStr, in1DayStr, in3DaysStr } = getLocalDates();
  const smsProvider = getSMSProvider();

  // 2. Fetch pending or overdue installments joined with loan and user details
  const installments = queryAll(
    `SELECT s.id AS schedule_id, s.loan_id, s.installment_no, s.due_date, s.amount_due,
            s.amount_paid, s.status AS schedule_status, s.late_days,
            l.lender_name, l.lender_type,
            u.id AS user_id, u.name AS user_name, u.phone AS user_phone, u.email AS user_email,
            COALESCE(u.email_enabled, 1) AS email_enabled,
            COALESCE(u.sms_enabled, 1) AS sms_enabled,
            COALESCE(u.reminder_timing, '3,1,0') AS reminder_timing
     FROM repayment_schedule s
     JOIN loans l ON s.loan_id = l.id
     JOIN users u ON l.user_id = u.id
     WHERE s.status IN ('pending', 'partial', 'overdue')
       AND (s.due_date IN (?, ?, ?) OR s.status = 'overdue')`,
    [todayStr, in1DayStr, in3DaysStr]
  );

  let processedCount = 0;
  let sentEmailCount = 0;
  let sentSmsCount = 0;
  let sentInAppCount = 0;

  for (const inst of installments) {
    const balanceDue = Math.round((inst.amount_due - (inst.amount_paid || 0)) * 100) / 100;
    if (balanceDue <= 0) continue;

    // Determine reminder type
    let reminderType = null;
    let timingCode = null;
    let message = '';
    let isOverdue = false;

    if (inst.schedule_status === 'overdue' || inst.due_date < todayStr) {
      reminderType = 'overdue';
      timingCode = 'overdue';
      isOverdue = true;
      const days = inst.late_days || 1;
      message = `Urgent: Installment #${inst.installment_no} for ${inst.lender_name} of ₹${balanceDue.toLocaleString('en-IN')} is ${days} day(s) overdue. Please pay now to protect your repayment score.`;
    } else if (inst.due_date === todayStr) {
      reminderType = 'due_today';
      timingCode = '0';
      message = `Reminder: Installment #${inst.installment_no} for ${inst.lender_name} of ₹${balanceDue.toLocaleString('en-IN')} is due today.`;
    } else if (inst.due_date === in1DayStr) {
      reminderType = 'upcoming_1d';
      timingCode = '1';
      message = `Friendly reminder: Installment #${inst.installment_no} for ${inst.lender_name} of ₹${balanceDue.toLocaleString('en-IN')} is due tomorrow (${inst.due_date}).`;
    } else if (inst.due_date === in3DaysStr) {
      reminderType = 'upcoming_3d';
      timingCode = '3';
      message = `Upcoming due: Installment #${inst.installment_no} for ${inst.lender_name} of ₹${balanceDue.toLocaleString('en-IN')} is due in 3 days on ${inst.due_date}.`;
    }

    if (!reminderType) continue;

    // Check user's timing preference (e.g. '3,1,0' or 'overdue')
    const userTimings = (inst.reminder_timing || '3,1,0').split(',').map((t) => t.trim());
    if (timingCode !== 'overdue' && !userTimings.includes(timingCode)) {
      continue;
    }

    processedCount++;

    // ── A. In-App Notification ───────────────────────────────────
    const existingInApp = queryOne(
      `SELECT id FROM notifications WHERE schedule_id = ? AND type = ? AND channel = 'in-app'`,
      [inst.schedule_id, reminderType]
    );

    if (!existingInApp) {
      run(
        `INSERT INTO notifications (user_id, loan_id, schedule_id, channel, type, message, status)
         VALUES (?, ?, ?, 'in-app', ?, ?, 'sent')`,
        [inst.user_id, inst.loan_id, inst.schedule_id, reminderType, message]
      );
      sentInAppCount++;
    }

    // ── B. SMS Notification ──────────────────────────────────────
    if (inst.sms_enabled && inst.user_phone) {
      const existingSMS = queryOne(
        `SELECT id FROM notifications WHERE schedule_id = ? AND type = ? AND channel = 'sms'`,
        [inst.schedule_id, reminderType]
      );

      if (!existingSMS) {
        try {
          const smsResult = await smsProvider.sendSMS({
            to: inst.user_phone,
            message: `[VendorLoan] ${message}`,
            loan_id: inst.loan_id,
            schedule_id: inst.schedule_id,
          });

          run(
            `INSERT INTO notifications (user_id, loan_id, schedule_id, channel, type, message, status)
             VALUES (?, ?, ?, 'sms', ?, ?, ?)`,
            [
              inst.user_id,
              inst.loan_id,
              inst.schedule_id,
              reminderType,
              message,
              smsResult.success ? 'sent' : 'failed',
            ]
          );
          if (smsResult.success) sentSmsCount++;
        } catch (err) {
          console.error('Failed to send SMS reminder:', err.message);
        }
      }
    }

    // ── C. Email Notification ────────────────────────────────────
    if (inst.email_enabled && inst.user_email) {
      const existingEmail = queryOne(
        `SELECT id FROM notifications WHERE schedule_id = ? AND type = ? AND channel = 'email'`,
        [inst.schedule_id, reminderType]
      );

      if (!existingEmail) {
        try {
          const emailSubject = isOverdue
            ? `⚠️ OVERDUE: Loan payment of ₹${balanceDue.toLocaleString('en-IN')} for ${inst.lender_name}`
            : `Payment Reminder: ₹${balanceDue.toLocaleString('en-IN')} due for ${inst.lender_name}`;

          const html = renderEmailHTML({
            vendorName: inst.user_name,
            title: emailSubject,
            message,
            amountDue: balanceDue,
            dueDate: inst.due_date,
            lenderName: inst.lender_name,
            isOverdue,
          });

          const emailResult = await sendEmail({
            to: inst.user_email,
            subject: emailSubject,
            html,
            text: message,
          });

          run(
            `INSERT INTO notifications (user_id, loan_id, schedule_id, channel, type, message, status)
             VALUES (?, ?, ?, 'email', ?, ?, ?)`,
            [
              inst.user_id,
              inst.loan_id,
              inst.schedule_id,
              reminderType,
              message,
              emailResult.success ? 'sent' : 'failed',
            ]
          );
          if (emailResult.success) sentEmailCount++;
        } catch (err) {
          console.error('Failed to send Email reminder:', err.message);
        }
      }
    }
  }

  return {
    processed: processedCount,
    sent_in_app: sentInAppCount,
    sent_sms: sentSmsCount,
    sent_email: sentEmailCount,
  };
}

let cronTask = null;

function startCronScheduler() {
  if (cronTask) return cronTask;

  // Run daily at 09:00 AM
  cronTask = cron.schedule('0 9 * * *', async () => {
    console.log('\n⏰ [CRON] Starting daily automated payment reminders check…');
    try {
      const result = await runRemindersCheck();
      console.log(`⏰ [CRON] Daily check finished:`, result);
    } catch (err) {
      console.error('⏰ [CRON] Error during daily reminders run:', err);
    }
  });

  console.log('⏰ Payment reminder scheduler initialized (daily at 09:00)');
  return cronTask;
}

module.exports = {
  runRemindersCheck,
  startCronScheduler,
  getLocalDates,
};

