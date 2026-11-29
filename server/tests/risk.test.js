const assert = require('assert');
const jwt = require('jsonwebtoken');
const { initDB, queryOne, run } = require('../db');
const { JWT_SECRET } = require('../middleware/auth');
const { predictRisk } = require('../ai/predict');
const {
  buildFeatures,
  riskReport,
  evaluateRiskFeatures,
  classifyRiskLevel,
} = require('../services/risk');
const aiRouter = require('../routes/ai');

console.log('--- Running Missed-Payment Risk AI Unit & Integration Tests ---');

async function runTests() {
  // ── 1. predictRisk Safe & Risky Vendor Cases ──────────────────
  const safeFeatures = {
    ratio: 0.2,
    late_count: 0,
    avg_late_days: 0,
    sales_trend: 0.1,
    sales_cv: 0.25,
    active_loans: 1,
  };
  const safeRes = predictRisk(safeFeatures);
  assert.ok(
    safeRes.probability < 0.3,
    `Safe vendor probability must be below 0.3, got ${safeRes.probability}`
  );
  assert.strictEqual(safeRes.parts.length, 6, 'parts must include all 6 features');
  for (let i = 1; i < safeRes.parts.length; i++) {
    assert.ok(
      safeRes.parts[i - 1].contribution >= safeRes.parts[i].contribution,
      'parts must be sorted from highest contribution to lowest'
    );
  }
  console.log(`  ✔ PASS: predictRisk safe vendor probability = ${safeRes.probability.toFixed(4)} (< 0.3)`);

  const riskyFeatures = {
    ratio: 0.7,
    late_count: 3,
    avg_late_days: 4,
    sales_trend: -0.3,
    sales_cv: 0.6,
    active_loans: 3,
  };
  const riskyRes = predictRisk(riskyFeatures);
  assert.ok(
    riskyRes.probability > 0.6,
    `Risky vendor probability must be above 0.6, got ${riskyRes.probability}`
  );
  for (let i = 1; i < riskyRes.parts.length; i++) {
    assert.ok(
      riskyRes.parts[i - 1].contribution >= riskyRes.parts[i].contribution,
      'risky parts must be sorted descending by contribution'
    );
  }
  console.log(`  ✔ PASS: predictRisk risky vendor probability = ${riskyRes.probability.toFixed(4)} (> 0.6)`);

  // ── 2. Level Threshold Tests ──────────────────────────────────
  assert.strictEqual(classifyRiskLevel(0), 'Low');
  assert.strictEqual(classifyRiskLevel(29), 'Low');
  assert.strictEqual(classifyRiskLevel(30), 'Medium');
  assert.strictEqual(classifyRiskLevel(45), 'Medium');
  assert.strictEqual(classifyRiskLevel(60), 'Medium');
  assert.strictEqual(classifyRiskLevel(61), 'High');
  assert.strictEqual(classifyRiskLevel(100), 'High');

  const safeReportEval = evaluateRiskFeatures(safeFeatures);
  assert.strictEqual(safeReportEval.level, 'Low');
  assert.ok(safeReportEval.percent < 30);

  const riskyReportEval = evaluateRiskFeatures(riskyFeatures);
  assert.strictEqual(riskyReportEval.level, 'High');
  assert.ok(riskyReportEval.percent > 60);
  assert.ok(riskyReportEval.reasons.length > 0 && riskyReportEval.reasons.length <= 2);
  assert.strictEqual(
    riskyReportEval.tip,
    'Try to reduce your installment or save a little each day'
  );

  // Medium range check
  const medReportEval = evaluateRiskFeatures({
    ratio: 0.45,
    late_count: 1,
    avg_late_days: 2,
    sales_trend: -0.05,
    sales_cv: 0.35,
    active_loans: 2,
  });
  assert.ok(
    medReportEval.percent >= 30 && medReportEval.percent <= 60,
    `Expected medium risk range 30..60, got ${medReportEval.percent}`
  );
  assert.strictEqual(medReportEval.level, 'Medium');
  console.log('  ✔ PASS: Level thresholds (Low < 30, Medium 30..60, High > 60) and reasons/tips verified');

  // ── 3. Database & Service Integration Tests ───────────────────
  await initDB();

  // 3a. Less than 14 days of sales -> { status: 'not_enough_data' }
  const tempPhone = '9000012345';
  run(`DELETE FROM sales WHERE user_id IN (SELECT id FROM users WHERE phone = ?)`, [tempPhone]);
  run(`DELETE FROM users WHERE phone = ?`, [tempPhone]);

  const userInsert = run(
    `INSERT INTO users (name, phone, password_hash, shop_type) VALUES ('Short History Vendor', ?, 'hash', 'Tea Stall')`,
    [tempPhone]
  );
  const tempUserId = userInsert.lastInsertRowid;

  const today = new Date();
  for (let i = 0; i < 10; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category) VALUES (?, ?, 1500, 500, 'stock')`,
      [tempUserId, dateStr]
    );
  }

  const insufficientReport = riskReport(tempUserId);
  assert.deepStrictEqual(insufficientReport, { status: 'not_enough_data' });
  console.log('  ✔ PASS: riskReport returns { status: "not_enough_data" } when < 14 days of sales');

  // Clean up temporary user
  run(`DELETE FROM sales WHERE user_id = ?`, [tempUserId]);
  run(`DELETE FROM users WHERE id = ?`, [tempUserId]);

  // 3b. Verify seeded Safe & Risky demo vendors if present
  const safeUser = queryOne(`SELECT id, phone FROM users WHERE phone = '9876543210'`);
  const riskyUser = queryOne(`SELECT id, phone FROM users WHERE phone = '9876543211'`);

  if (safeUser && riskyUser) {
    const safeDbFeatures = buildFeatures(safeUser.id);
    assert.strictEqual(safeDbFeatures.late_count, 0);
    assert.strictEqual(safeDbFeatures.active_loans, 1);

    const safeDbReport = riskReport(safeUser.id);
    assert.strictEqual(safeDbReport.level, 'Low');

    const riskyDbFeatures = buildFeatures(riskyUser.id);
    assert.strictEqual(riskyDbFeatures.late_count, 3);
    assert.strictEqual(riskyDbFeatures.active_loans, 3);
    assert.ok(riskyDbFeatures.sales_trend < 0, 'Risky vendor must show falling sales trend');

    const riskyDbReport = riskReport(riskyUser.id);
    assert.strictEqual(riskyDbReport.level, 'High');
    assert.strictEqual(riskyDbReport.reasons.length, 2);

    console.log(
      `  ✔ PASS: Seeded vendors verified (Safe=${safeDbReport.percent}% ${safeDbReport.level}, Risky=${riskyDbReport.percent}% ${riskyDbReport.level})`
    );
  }

  // ── 4. Protected Route GET /api/ai/risk Tests ─────────────────
  // Unauthenticated check
  await new Promise((resolve, reject) => {
    const reqUnauth = { method: 'GET', url: '/risk', headers: {} };
    const resUnauth = {
      statusCode: 200,
      data: null,
      status(c) { this.statusCode = c; return this; },
      json(d) {
        this.data = d;
        try {
          assert.strictEqual(this.statusCode, 401, 'GET /api/ai/risk must reject unauthenticated requests');
          resolve();
        } catch (e) { reject(e); }
        return this;
      },
    };
    aiRouter.handle(reqUnauth, resUnauth, (err) => (err ? reject(err) : resolve()));
  });

  // Authenticated check
  const targetUser = riskyUser || queryOne(`SELECT id, phone FROM users LIMIT 1`);
  assert.ok(targetUser, 'Need at least one user for /api/ai/risk route test');
  const token = jwt.sign({ userId: targetUser.id, phone: targetUser.phone }, JWT_SECRET, { expiresIn: '1h' });

  await new Promise((resolve, reject) => {
    const reqAuth = {
      method: 'GET',
      url: '/risk',
      headers: { authorization: `Bearer ${token}` },
    };
    const resAuth = {
      statusCode: 200,
      data: null,
      status(c) { this.statusCode = c; return this; },
      json(d) {
        this.data = d;
        try {
          assert.strictEqual(this.statusCode, 200, 'Authenticated GET /api/ai/risk must return 200');
          assert.ok(this.data, 'Response body must not be empty');
          assert.ok(this.data.status === 'ok' || this.data.status === 'not_enough_data');
          if (riskyUser && targetUser.id === riskyUser.id) {
            assert.strictEqual(this.data.level, 'High');
            assert.ok(this.data.percent > 60);
          }
          resolve();
        } catch (e) { reject(e); }
        return this;
      },
    };
    aiRouter.handle(reqAuth, resAuth, (err) => (err ? reject(err) : resolve()));
  });
  console.log('  ✔ PASS: Protected route GET /api/ai/risk enforces auth and returns valid payload');

  console.log('\nResults: All Missed-Payment Risk tests passed!');
}

runTests().catch((err) => {
  console.error('Risk test failure:', err);
  process.exit(1);
});
