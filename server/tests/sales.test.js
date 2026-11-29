const assert = require('assert');
const { calculateStreak } = require('../utils/streak');
const { initDB, queryOne, queryAll, run } = require('../db');

console.log('--- Running Sales, Expenses & Streak Tests ---\n');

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

async function runTests() {
  // ── Test 1: Streak Calculation Logic ─────────────────────────
  test('Streak calculation: consecutive ending today', () => {
    const dates = ['2026-11-14', '2026-11-13', '2026-11-12'];
    const streak = calculateStreak(dates, '2026-11-14');
    assert.strictEqual(streak, 3, 'Streak should be 3 days');
  });

  test('Streak calculation: consecutive ending yesterday', () => {
    const dates = ['2026-11-13', '2026-11-12', '2026-11-11'];
    const streak = calculateStreak(dates, '2026-11-14');
    assert.strictEqual(streak, 3, 'Streak should still be 3 if last was yesterday');
  });

  test('Streak calculation: broken streak with 2-day gap returns 0', () => {
    const dates = ['2026-11-11', '2026-11-10'];
    const streak = calculateStreak(dates, '2026-11-14');
    assert.strictEqual(streak, 0, 'Streak should be 0 if gap > 1 day');
  });

  test('Streak calculation: empty dates returns 0', () => {
    assert.strictEqual(calculateStreak([], '2026-11-14'), 0);
  });

  // ── Test 2: Database Upsert (one entry per user per date) ────
  await initDB();
  const testUser = queryOne(`SELECT id FROM users LIMIT 1`);
  assert(testUser, 'User needed for sales testing');

  test('Upsert creates new record then updates same date without duplicates', () => {
    const testDate = '2026-11-10';

    // Clean existing if any
    run(`DELETE FROM sales WHERE user_id = ? AND entry_date = ?`, [testUser.id, testDate]);

    // Insert 1: Sales 5000, Expense 1500
    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, 5000, 1500, 'stock', 'Morning vegetable batch')
       ON CONFLICT(user_id, entry_date) DO UPDATE SET
         sales_amount = excluded.sales_amount,
         expense_amount = excluded.expense_amount,
         expense_category = excluded.expense_category,
         note = excluded.note`,
      [testUser.id, testDate]
    );

    let count = queryOne(`SELECT count(*) as c FROM sales WHERE user_id = ? AND entry_date = ?`, [testUser.id, testDate]).c;
    assert.strictEqual(count, 1, 'Should have exactly 1 record');

    // Insert 2 (Upsert on same date): Update Sales to 6500, Expense to 2000
    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, 6500, 2000, 'stock', 'Updated evening total')
       ON CONFLICT(user_id, entry_date) DO UPDATE SET
         sales_amount = excluded.sales_amount,
         expense_amount = excluded.expense_amount,
         expense_category = excluded.expense_category,
         note = excluded.note`,
      [testUser.id, testDate]
    );

    count = queryOne(`SELECT count(*) as c FROM sales WHERE user_id = ? AND entry_date = ?`, [testUser.id, testDate]).c;
    assert.strictEqual(count, 1, 'Should STILL have exactly 1 record (upserted)');

    const entry = queryOne(`SELECT * FROM sales WHERE user_id = ? AND entry_date = ?`, [testUser.id, testDate]);
    assert.strictEqual(entry.sales_amount, 6500, 'Sales amount must be updated to 6500');
    assert.strictEqual(entry.expense_amount, 2000, 'Expense amount must be updated to 2000');
    assert.strictEqual(entry.note, 'Updated evening total');

    // Cleanup
    run(`DELETE FROM sales WHERE user_id = ? AND entry_date = ?`, [testUser.id, testDate]);
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

