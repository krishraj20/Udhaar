const assert = require('assert');
const { initDB, queryOne, queryAll, run } = require('../db');
const { getSMSProvider, MockSMSProvider } = require('../utils/smsProvider');
const { renderEmailHTML, sendEmail } = require('../utils/emailProvider');
const { runRemindersCheck, getLocalDates } = require('../utils/reminderService');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');
const notificationRouter = require('../routes/notifications');

console.log('--- Running Notifications & Payment Reminders Unit Tests ---');

async function runTests() {
  await initDB();

  // 1. Test SMS Provider (Mock)
  const smsProvider = getSMSProvider();
  assert.ok(smsProvider, 'SMS provider should be defined');
  const smsRes = await smsProvider.sendSMS({
    to: '9999900001',
    message: 'Test reminder message',
    loan_id: 1,
    schedule_id: 1,
  });
  assert.equal(smsRes.success, true);
  assert.equal(smsRes.provider, 'mock');
  console.log('  ✔ PASS: Mock SMS Provider formats and delivers message');

  // 2. Test Email Template & Delivery
  const emailHtml = renderEmailHTML({
    vendorName: 'Ramesh Vendor',
    title: 'Payment Reminder',
    message: 'Your installment of ₹2,240 is due tomorrow.',
    amountDue: 2240,
    dueDate: '2027-01-15',
    lenderName: 'SBI Micro',
    isOverdue: false,
  });
  assert.ok(emailHtml.includes('Ramesh Vendor'), 'HTML must include vendor name');
  assert.ok(emailHtml.includes('2,240'), 'HTML must include formatted amount');
  assert.ok(emailHtml.includes('#9CAF88'), 'HTML must use design system sage color');
  assert.ok(emailHtml.includes('UPCOMING DUE'), 'HTML must include status badge');

  const emailRes = await sendEmail({
    to: 'ramesh@example.com',
    subject: 'Test Payment Reminder',
    html: emailHtml,
  });
  assert.equal(emailRes.success, true);
  console.log('  ✔ PASS: Branded HTML Email template renders and sends');

  // 3. Test Reminder Engine & Duplicate Prevention
  // Pick or create test user
  let user = queryOne(`SELECT id, phone, email FROM users LIMIT 1`);
  assert.ok(user, 'User exists in DB');

  const { todayStr, in1DayStr, in3DaysStr } = getLocalDates();

  // Ensure an active loan and schedule items for testing
  let loan = queryOne(`SELECT id FROM loans WHERE user_id = ? LIMIT 1`, [user.id]);
  if (!loan) {
    run(
      `INSERT INTO loans (user_id, lender_name, principal, interest_rate, start_date, tenure_count, frequency, status)
       VALUES (?, 'Test Lender', 5000, 10, ?, 3, 'daily', 'active')`,
      [user.id, todayStr]
    );
    loan = queryOne(`SELECT id FROM loans WHERE user_id = ? ORDER BY id DESC LIMIT 1`, [user.id]);
  }

  // Create a schedule item due in 1 day for testing
  run(
    `INSERT OR IGNORE INTO repayment_schedule (loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status)
     VALUES (?, 999, ?, 500, 480, 20, 0, 'pending')`,
    [loan.id, in1DayStr]
  );
  const testSchedule = queryOne(`SELECT id FROM repayment_schedule WHERE loan_id = ? AND installment_no = 999`, [loan.id]);

  // First run: should send reminder
  const run1 = await runRemindersCheck();
  assert.ok(run1.processed >= 1, 'Should process due installment');

  // Second run immediately after: duplicate prevention must ensure 0 duplicate sends
  const run2 = await runRemindersCheck();
  assert.equal(run2.sent_in_app, 0, 'Second run must not send duplicate in-app reminder');
  assert.equal(run2.sent_sms, 0, 'Second run must not send duplicate SMS reminder');
  assert.equal(run2.sent_email, 0, 'Second run must not send duplicate email reminder');
  console.log('  ✔ PASS: Daily reminder engine finds upcoming dues and prevents duplicate sends');

  // 4. Test Notification Router Endpoints
  const token = jwt.sign({ userId: user.id, phone: user.phone }, JWT_SECRET, { expiresIn: '1d' });

  // A. GET /api/notifications
  let notifsRes = null;
  const reqGet = { method: 'GET', url: '/', headers: { authorization: `Bearer ${token}` } };
  const resGet = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(p) { notifsRes = p; },
  };
  await new Promise((resolve, reject) => {
    notificationRouter.handle(reqGet, resGet, (err) => (err ? reject(err) : resolve()));
  });
  assert.equal(resGet.statusCode, 200);
  assert.ok(Array.isArray(notifsRes.notifications));
  assert.ok(typeof notifsRes.unread_count === 'number');
  console.log('  ✔ PASS: GET /api/notifications returns list and unread count');

  // B. POST /api/notifications/test
  let testRes = null;
  const reqTest = { method: 'POST', url: '/test', headers: { authorization: `Bearer ${token}` } };
  const resTest = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(p) { testRes = p; },
  };
  await new Promise((resolve, reject) => {
    notificationRouter.handle(reqTest, resTest, (err) => (err ? reject(err) : resolve()));
  });
  assert.equal(resTest.statusCode, 200);
  assert.equal(testRes.success, true);
  assert.ok(testRes.channels.includes('in-app'));
  console.log('  ✔ PASS: POST /api/notifications/test dispatches test notifications');

  console.log('\nResults: 5 passed, 0 failed.');
}

runTests().catch((err) => {
  console.error('Notification test error:', err);
  process.exit(1);
});

