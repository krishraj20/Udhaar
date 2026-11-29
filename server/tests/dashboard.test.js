const assert = require('assert');
const { initDB, queryAll, queryOne } = require('../db');
const { checkAndUpdateOverdue } = require('../utils/payments');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');
const dashboardRouter = require('../routes/dashboard');

console.log('--- Running Dashboard Data Aggregation Tests ---');

async function runTests() {
  await initDB();

  // Pick or create test user
  let user = queryOne(`SELECT id, name, phone FROM users WHERE phone = '9999900001'`);
  if (!user) {
    user = queryOne(`SELECT id, name, phone FROM users LIMIT 1`);
  }
  assert.ok(user, 'At least one user must exist for dashboard testing');
  const userId = user.id;

  // Run overdue checks
  checkAndUpdateOverdue();

  // Test dashboard queries
  const userLoans = queryAll(`SELECT * FROM loans WHERE user_id = ?`, [userId]);
  assert.ok(Array.isArray(userLoans), 'Loans must return an array');

  const scheduleItems = queryAll(
    `SELECT s.*, l.lender_name, l.lender_type
     FROM repayment_schedule s
     JOIN loans l ON s.loan_id = l.id
     WHERE l.user_id = ?
     ORDER BY s.due_date ASC, s.installment_no ASC`,
    [userId]
  );
  assert.ok(Array.isArray(scheduleItems), 'Schedule items must return an array');

  const totalBorrowed = userLoans.reduce((sum, l) => sum + l.principal, 0);
  const totalPayable = scheduleItems.reduce((sum, i) => sum + i.amount_due, 0);
  const totalRepaid = scheduleItems.reduce((sum, i) => sum + (i.amount_paid || 0), 0);
  const totalOutstanding = Math.max(0, Math.round((totalPayable - totalRepaid) * 100) / 100);

  assert.ok(totalBorrowed >= 0, 'Total borrowed should be non-negative');
  assert.ok(totalOutstanding >= 0, 'Total outstanding should be non-negative');

  console.log('  ✔ PASS: Dashboard queries execute cleanly and calculate loan aggregates');

  // Test Express dashboard router handler end-to-end
  const token = jwt.sign(
    { userId: user.id, phone: user.phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  const req = {
    method: 'GET',
    url: '/',
    headers: {
      authorization: `Bearer ${token}`,
    },
  };

  let handledData = null;
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      handledData = payload;
    },
  };

  await new Promise((resolve, reject) => {
    dashboardRouter.handle(req, res, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  assert.equal(res.statusCode, 200, 'Router must respond with 200 OK');
  assert.ok(handledData, 'Router must return dashboard payload');
  assert.ok(handledData.stats, 'Dashboard must include stats');
  assert.ok(Array.isArray(handledData.overdue_installments), 'Overdue must be array');
  assert.ok(Array.isArray(handledData.upcoming_7_days), 'Upcoming 7 days must be array');
  assert.ok(handledData.charts.last_30_days_sales.length === 30, '30 days sales must have 30 points');
  assert.ok(handledData.charts.monthly_repayments_6_months.length === 6, '6 months repayment must have 6 points');
  assert.ok(Array.isArray(handledData.recent_activities), 'Recent activities must be array');

  console.log('  ✔ PASS: Dashboard router returns correct JSON structure and chart points');
  console.log('\nResults: 2 passed, 0 failed.');
}

runTests().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
