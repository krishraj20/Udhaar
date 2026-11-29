const assert = require('assert');
const { initDB, queryOne, queryAll, run } = require('../db');
const { generateSchedule } = require('../utils/schedule');
const { recalculateLoanRepayments, checkAndUpdateOverdue } = require('../utils/payments');

console.log('--- Running Repayment & Overdue Detection Tests ---\n');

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
  await initDB();

  // Clean / prepare a test loan with past due date
  const pastStartDate = '2026-08-01'; // Over 3 months ago
  const { schedule } = generateSchedule({
    principal: 10000,
    interest_rate: 12,
    interest_type: 'flat',
    start_date: pastStartDate,
    tenure_count: 5,
    frequency: 'monthly',
  });

  const testUser = queryOne(`SELECT id FROM users LIMIT 1`);
  assert(testUser, 'Need at least one user in database');

  const loanInsert = run(
    `INSERT INTO loans (user_id, lender_name, lender_type, principal, interest_rate, interest_type, start_date, tenure_count, frequency, status)
     VALUES (?, 'Overdue Test SHG', 'SHG', 10000, 12, 'flat', ?, 5, 'monthly', 'active')`,
    [testUser.id, pastStartDate]
  );
  const testLoanId = loanInsert.lastInsertRowid;

  for (const item of schedule) {
    run(
      `INSERT INTO repayment_schedule (loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'pending')`,
      [testLoanId, item.installment_no, item.due_date, item.amount_due, item.principal_part, item.interest_part]
    );
  }

  // ── Test 1: Overdue Detection ─────────────────────────────────
  test('Overdue detection marks past-due installments as overdue with late_days', () => {
    checkAndUpdateOverdue(testLoanId);

    const updatedSchedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [testLoanId]
    );

    const pastItems = updatedSchedule.filter((i) => i.due_date < '2026-11-14');
    assert(pastItems.length > 0, 'Must have at least one past-due installment');

    pastItems.forEach((item) => {
      assert.strictEqual(item.status, 'overdue', `Installment #${item.installment_no} must be marked overdue`);
      assert(item.late_days > 0, `Installment #${item.installment_no} must have late_days > 0 (got ${item.late_days})`);
    });

    const updatedLoan = queryOne(`SELECT status FROM loans WHERE id = ?`, [testLoanId]);
    assert.strictEqual(updatedLoan.status, 'overdue', 'Loan status must be overdue when installments are overdue');
  });

  // ── Test 2: Waterfall Repayment Allocation ───────────────────
  test('Waterfall payment allocation pays oldest overdue installment first', () => {
    // Record payment of ₹2,100 (exactly covers installment #1)
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no)
       VALUES (?, ?, 2100, '2026-11-14', 'UPI', 'UTR123')`,
      [testLoanId, testUser.id]
    );

    const res = recalculateLoanRepayments(testLoanId);
    assert.strictEqual(res.total_paid, 2100);

    const inst1 = queryOne(`SELECT * FROM repayment_schedule WHERE loan_id = ? AND installment_no = 1`, [testLoanId]);
    assert.strictEqual(inst1.status, 'paid', 'Installment #1 must now be marked paid');
    assert.strictEqual(inst1.amount_paid, 2100);
    assert.strictEqual(inst1.late_days, 0, 'Late days on paid installment should be 0');

    const inst2 = queryOne(`SELECT * FROM repayment_schedule WHERE loan_id = ? AND installment_no = 2`, [testLoanId]);
    assert.strictEqual(inst2.status, 'overdue', 'Installment #2 is still unpaid and overdue');
  });

  // ── Test 3: Partial Repayment Allocation ─────────────────────
  test('Partial payment sets status to overdue/partial with remaining late days', () => {
    // Pay partial ₹1,000 towards installment #2 (which is ₹2,100 due)
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no)
       VALUES (?, ?, 1000, '2026-11-14', 'cash', 'CASH001')`,
      [testLoanId, testUser.id]
    );

    const res = recalculateLoanRepayments(testLoanId);
    assert.strictEqual(res.total_paid, 3100);

    const inst2 = queryOne(`SELECT * FROM repayment_schedule WHERE loan_id = ? AND installment_no = 2`, [testLoanId]);
    assert.strictEqual(inst2.amount_paid, 1000, 'Installment #2 must have ₹1000 paid');
    // Still overdue because remaining balance is past due
    assert.strictEqual(inst2.status, 'overdue', 'Installment #2 is still overdue on the unpaid portion');
    assert(inst2.late_days > 0);
  });

  // ── Test 4: Full Payoff Closes Loan ──────────────────────────
  test('Full payoff marks all installments paid and loan closed', () => {
    // Pay the remaining balance
    const remaining = 10500 - 3100; // 7400
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no)
       VALUES (?, ?, ?, '2026-11-14', 'bank', 'NEFT999')`,
      [testLoanId, testUser.id, remaining]
    );

    const res = recalculateLoanRepayments(testLoanId);
    assert.strictEqual(res.balance, 0, 'Balance must be 0');
    assert.strictEqual(res.status, 'closed', 'Loan must be marked closed');

    const schedule = queryAll(`SELECT * FROM repayment_schedule WHERE loan_id = ?`, [testLoanId]);
    schedule.forEach((inst) => {
      assert.strictEqual(inst.status, 'paid', `All installments must be marked paid`);
    });
  });

  // ── Test 5: Payment Deletion Recalculates Correctly ──────────
  test('Deleting a payment correctly unrolls installments and restores balance', () => {
    const lastPayment = queryOne(`SELECT * FROM payments WHERE loan_id = ? ORDER BY id DESC LIMIT 1`, [testLoanId]);
    assert(lastPayment, 'Must find last payment');

    run(`DELETE FROM payments WHERE id = ?`, [lastPayment.id]);
    const res = recalculateLoanRepayments(testLoanId);

    assert(res.balance > 0, 'Balance must increase back after payment deletion');
    assert.strictEqual(res.status, 'overdue', 'Loan status must return to overdue');
  });

  // Clean up test loan
  run(`DELETE FROM payments WHERE loan_id = ?`, [testLoanId]);
  run(`DELETE FROM repayment_schedule WHERE loan_id = ?`, [testLoanId]);
  run(`DELETE FROM loans WHERE id = ?`, [testLoanId]);

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

