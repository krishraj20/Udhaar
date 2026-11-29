const assert = require('assert');
const {
  calculateAffordability,
  calculateRepaymentScore,
  calculateEarlyRepayment,
  calculateProjection,
  calculateDebtFreeCountdown,
} = require('../utils/insights');
const { initDB, queryOne } = require('../db');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');
const insightsRouter = require('../routes/insights');

console.log('--- Running Smart Insights Unit Tests ---');

async function runTests() {
  // ── 1. Affordability Tests ────────────────────────────────────
  const mockLoans = [
    { id: 1, principal: 10000, frequency: 'weekly', status: 'active', tenure_count: 10 },
  ];
  const mockSchedule = [
    { loan_id: 1, amount_due: 1050, due_date: '2027-01-01', status: 'pending' },
  ];

  // Case A: High profit -> Safe (< 30%)
  // Weekly installment = 1050. 30-day profit = 18000 -> Weekly profit = (18000/30)*7 = 4200. Ratio = 1050/4200 = 25% (Safe)
  const salesSafe = Array.from({ length: 30 }, (_, i) => ({
    entry_date: `2026-11-${String(i + 1).padStart(2, '0')}`,
    sales_amount: 1000,
    expense_amount: 400, // profit 600/day * 30 = 18000
  }));
  const resSafe = calculateAffordability(mockLoans, mockSchedule, salesSafe);
  assert.equal(resSafe.level, 'safe', 'Affordability should be safe under 30%');
  assert.equal(resSafe.ratio, 25);
  console.log('  ✔ PASS: Affordability safe level calculation (<30%)');

  // Case B: Watch (30% - 50%)
  // Weekly profit = 2800 -> 1050 / 2800 = 38% (Watch)
  const salesWatch = Array.from({ length: 30 }, (_, i) => ({
    entry_date: `2026-11-${String(i + 1).padStart(2, '0')}`,
    sales_amount: 800,
    expense_amount: 400, // profit 400/day * 30 = 12000 -> weekly = 2800
  }));
  const resWatch = calculateAffordability(mockLoans, mockSchedule, salesWatch);
  assert.equal(resWatch.level, 'watch', 'Affordability should be watch between 30% and 50%');
  assert.equal(resWatch.ratio, 38);
  console.log('  ✔ PASS: Affordability watch level calculation (30%-50%)');

  // Case C: Risky (> 50%)
  // Weekly profit = 1400 -> 1050 / 1400 = 75% (Risky)
  const salesRisky = Array.from({ length: 30 }, (_, i) => ({
    entry_date: `2026-11-${String(i + 1).padStart(2, '0')}`,
    sales_amount: 500,
    expense_amount: 300, // profit 200/day * 30 = 6000 -> weekly = 1400
  }));
  const resRisky = calculateAffordability(mockLoans, mockSchedule, salesRisky);
  assert.equal(resRisky.level, 'risky', 'Affordability should be risky over 50%');
  assert.equal(resRisky.ratio, 75);
  console.log('  ✔ PASS: Affordability risky level calculation (>50%)');

  // ── 2. Repayment Score Tests ─────────────────────────────────
  const mockUser = { id: 1, created_at: '2026-08-01T00:00:00Z' }; // >90 days old (10 pts)
  const mockScheduleScore = [
    { id: 1, due_date: '2026-09-01', status: 'paid', late_days: 0 },
    { id: 2, due_date: '2026-10-01', status: 'paid', late_days: 0 },
    { id: 3, due_date: '2026-11-01', status: 'paid', late_days: 0 },
    { id: 4, due_date: '2027-01-01', status: 'pending', late_days: 0 },
  ];
  const scoreResult = calculateRepaymentScore(
    mockUser,
    mockLoans,
    mockScheduleScore,
    salesSafe, // 30 days recorded (10 pts)
    []
  );
  assert.ok(scoreResult.score >= 80, 'Score should be high for on-time customer');
  assert.equal(scoreResult.label, 'Excellent');
  assert.equal(scoreResult.breakdown.on_time_rate.max, 40);
  assert.equal(scoreResult.breakdown.average_delay.max, 20);
  assert.equal(scoreResult.breakdown.loan_health.max, 20);
  assert.equal(scoreResult.breakdown.sales_consistency.max, 10);
  assert.equal(scoreResult.breakdown.account_age.max, 10);
  console.log('  ✔ PASS: Repayment score 0-100 and 5-factor breakdown');

  // ── 3. Early Repayment Calculator ────────────────────────────
  const mockLoanToPrepay = {
    id: 10,
    principal: 20000,
    frequency: 'monthly',
    start_date: '2026-01-01',
  };
  const mockInstallments = [
    { loan_id: 10, installment_no: 1, amount_due: 2000, principal_part: 1800, interest_part: 200, status: 'pending', due_date: '2027-01-01' },
    { loan_id: 10, installment_no: 2, amount_due: 2000, principal_part: 1800, interest_part: 200, status: 'pending', due_date: '2027-02-01' },
    { loan_id: 10, installment_no: 3, amount_due: 2000, principal_part: 1800, interest_part: 200, status: 'pending', due_date: '2027-03-01' },
    { loan_id: 10, installment_no: 4, amount_due: 2000, principal_part: 1800, interest_part: 200, status: 'pending', due_date: '2027-04-01' },
  ];
  // Paying extra ₹2000 per month finishes 2 months earlier
  const prepayExtra = calculateEarlyRepayment(mockLoanToPrepay, mockInstallments, 2000);
  assert.ok(prepayExtra.months_saved > 0, 'Extra payments should reduce remaining months');
  assert.ok(prepayExtra.interest_saved > 0, 'Extra payments should save interest');
  console.log('  ✔ PASS: Early repayment calculates interest saved and shortened end date');

  // ── 4. Projection ("If I sell ₹X more per day") ─────────────
  const proj = calculateProjection(24000, '2027-10-01', salesSafe, 1000);
  assert.ok(proj.extra_daily_profit > 0, 'Extra daily profit should be positive');
  assert.ok(proj.days_saved > 0, 'Days saved should be positive');
  assert.notEqual(proj.new_debt_free_date, proj.current_debt_free_date);
  console.log('  ✔ PASS: Projection calculates accelerated debt-free date');

  // ── 5. Debt-Free Countdown ───────────────────────────────────
  const countdown = calculateDebtFreeCountdown(mockLoans, mockInstallments);
  assert.equal(countdown.is_debt_free, false);
  assert.ok(countdown.days_remaining > 0);
  assert.equal(countdown.target_date, '2027-04-01');
  console.log('  ✔ PASS: Debt-free countdown calculates days remaining and target date');

  // ── 6. Express Insights Router Mock Integration ──────────────
  await initDB();
  const user = queryOne(`SELECT id, phone, name FROM users LIMIT 1`);
  assert.ok(user, 'User exists in test DB');

  const token = jwt.sign({ userId: user.id, phone: user.phone }, JWT_SECRET, { expiresIn: '1d' });

  let endpointPayload = null;
  const req = {
    method: 'GET',
    url: '/',
    headers: { authorization: `Bearer ${token}` },
  };
  const res = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(p) { endpointPayload = p; },
  };

  await new Promise((resolve, reject) => {
    insightsRouter.handle(req, res, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  assert.equal(res.statusCode, 200);
  assert.ok(endpointPayload.affordability, 'Payload has affordability');
  assert.ok(endpointPayload.repayment_score, 'Payload has repayment_score');
  assert.ok(endpointPayload.debt_free_countdown, 'Payload has debt_free_countdown');
  assert.ok(endpointPayload.projection, 'Payload has projection');
  console.log('  ✔ PASS: GET /api/insights router returns complete smart insights payload');

  console.log('\nResults: 6 passed, 0 failed.');
}

runTests().catch((err) => {
  console.error('Insights test error:', err);
  process.exit(1);
});

