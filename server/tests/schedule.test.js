const assert = require('assert');
const { generateSchedule, calculateDueDate } = require('../utils/schedule');

console.log('--- Running Repayment Schedule Unit Tests ---\n');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✔ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✖ FAIL: ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

// ── Test 1: Flat Interest Monthly Loan ─────────────────────────
test('Flat interest monthly loan calculation and balancing', () => {
  const loan = {
    principal: 12000,
    interest_rate: 12, // 12% annual
    interest_type: 'flat',
    start_date: '2026-01-01',
    tenure_count: 6,
    frequency: 'monthly',
  };

  const { schedule, totals } = generateSchedule(loan);

  assert.strictEqual(schedule.length, 6, 'Must generate 6 installments');
  assert.strictEqual(totals.principal, 12000, 'Principal must be 12000');
  // 12000 * 0.12 * (6/12) = 720
  assert.strictEqual(totals.total_interest, 720, 'Total interest should be 720');
  assert.strictEqual(totals.total_payable, 12720, 'Total payable should be 12720');

  // Verify sum of principal parts matches principal exactly
  const sumPrincipal = schedule.reduce((sum, item) => sum + item.principal_part, 0);
  assert.strictEqual(Math.round(sumPrincipal * 100) / 100, 12000, 'Sum of principal parts must equal 12000');

  // Verify sum of interest parts matches total interest
  const sumInterest = schedule.reduce((sum, item) => sum + item.interest_part, 0);
  assert.strictEqual(Math.round(sumInterest * 100) / 100, 720, 'Sum of interest parts must equal 720');

  // Verify monthly due dates
  assert.strictEqual(schedule[0].due_date, '2026-02-01');
  assert.strictEqual(schedule[1].due_date, '2026-03-01');
  assert.strictEqual(schedule[5].due_date, '2026-07-01');
});

// ── Test 2: Flat Interest Weekly Loan ──────────────────────────
test('Flat interest weekly loan with 7-day increments', () => {
  const loan = {
    principal: 5200,
    interest_rate: 10,
    interest_type: 'flat',
    start_date: '2026-03-01',
    tenure_count: 4,
    frequency: 'weekly',
  };

  const { schedule, totals } = generateSchedule(loan);

  assert.strictEqual(schedule.length, 4);
  assert.strictEqual(schedule[0].due_date, '2026-03-08');
  assert.strictEqual(schedule[1].due_date, '2026-03-15');
  assert.strictEqual(schedule[2].due_date, '2026-03-22');
  assert.strictEqual(schedule[3].due_date, '2026-03-29');

  const sumPrincipal = schedule.reduce((sum, item) => sum + item.principal_part, 0);
  assert.strictEqual(Math.round(sumPrincipal * 100) / 100, 5200);
});

// ── Test 3: Daily Micro-Loan ───────────────────────────────────
test('Daily micro-loan with consecutive daily due dates', () => {
  const loan = {
    principal: 3000,
    interest_rate: 15,
    interest_type: 'flat',
    start_date: '2026-04-01',
    tenure_count: 10,
    frequency: 'daily',
  };

  const { schedule } = generateSchedule(loan);

  assert.strictEqual(schedule.length, 10);
  assert.strictEqual(schedule[0].due_date, '2026-04-02');
  assert.strictEqual(schedule[1].due_date, '2026-04-03');
  assert.strictEqual(schedule[9].due_date, '2026-04-11');
});

// ── Test 4: Reducing Balance (Standard EMI) Monthly Loan ────────
test('Reducing balance monthly loan produces accurate EMI and principal amortization', () => {
  const loan = {
    principal: 50000,
    interest_rate: 12, // 1% per month
    interest_type: 'reducing',
    start_date: '2026-01-15',
    tenure_count: 12,
    frequency: 'monthly',
  };

  const { schedule, totals } = generateSchedule(loan);

  assert.strictEqual(schedule.length, 12);

  // Month 1 interest on 50000 at 1% = 500.00
  assert.strictEqual(schedule[0].interest_part, 500);

  // Sum of principal parts must equal exactly principal
  const sumPrincipal = schedule.reduce((sum, item) => sum + item.principal_part, 0);
  assert.strictEqual(Math.round(sumPrincipal * 100) / 100, 50000, 'Sum of principal parts must equal 50000');

  // Principal part must increase while interest part decreases
  assert(schedule[0].principal_part < schedule[11].principal_part, 'Principal component must increase over time');
  assert(schedule[0].interest_part > schedule[11].interest_part, 'Interest component must decrease over time');

  // Verify total payable equals principal + total interest
  assert.strictEqual(
    totals.total_payable,
    Math.round((totals.principal + totals.total_interest) * 100) / 100
  );
});

// ── Test 5: Reducing Balance Weekly Loan ───────────────────────
test('Reducing balance weekly loan with exact principal amortization', () => {
  const loan = {
    principal: 10000,
    interest_rate: 15,
    interest_type: 'reducing',
    start_date: '2026-05-10',
    tenure_count: 8,
    frequency: 'weekly',
  };

  const { schedule } = generateSchedule(loan);
  assert.strictEqual(schedule.length, 8);

  const sumPrincipal = schedule.reduce((sum, item) => sum + item.principal_part, 0);
  assert.strictEqual(Math.round(sumPrincipal * 100) / 100, 10000);
});

// ── Test 6: Zero-Interest Friendly Loan ────────────────────────
test('Zero interest loan produces 0 interest with equal principal splits', () => {
  const loan = {
    principal: 6000,
    interest_rate: 0,
    interest_type: 'flat',
    start_date: '2026-06-01',
    tenure_count: 3,
    frequency: 'monthly',
  };

  const { schedule, totals } = generateSchedule(loan);
  assert.strictEqual(totals.total_interest, 0);
  assert.strictEqual(totals.total_payable, 6000);
  schedule.forEach((item) => {
    assert.strictEqual(item.interest_part, 0);
    assert.strictEqual(item.amount_due, 2000);
  });
});

// ── Test 7: Calendar Month-End Bounds (Jan 31 -> Feb 28) ───────
test('Calendar month-end edge case clamps to valid days without spilling into next month', () => {
  const d1 = calculateDueDate('2026-01-31', 'monthly', 1);
  assert.strictEqual(d1, '2026-02-28', 'Jan 31 + 1 month must clamp to Feb 28');

  const d2 = calculateDueDate('2026-01-31', 'monthly', 2);
  assert.strictEqual(d2, '2026-03-31', 'Jan 31 + 2 months must be Mar 31');

  const d3 = calculateDueDate('2026-01-31', 'monthly', 3);
  assert.strictEqual(d3, '2026-04-30', 'Jan 31 + 3 months must clamp to Apr 30');
});

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}

