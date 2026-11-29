const { queryAll, queryOne, run } = require('../db');

/**
 * Reusable overdue detection.
 * Identifies unpaid or partially-paid installments past their due date,
 * computes late_days, and updates installment and loan statuses.
 * Can be called by routes, CLI, or scheduled background tasks.
 *
 * @param {number|null} loanId - Optional loanId filter; if omitted, checks all loans
 */
function checkAndUpdateOverdue(loanId = null) {
  const todayStr = new Date().toISOString().split('T')[0];

  let sql = `SELECT * FROM repayment_schedule WHERE status != 'paid'`;
  const params = [];

  if (loanId) {
    sql += ` AND loan_id = ?`;
    params.push(loanId);
  }

  const installments = queryAll(sql, params);

  for (const inst of installments) {
    if (inst.due_date < todayStr) {
      const dueDate = new Date(inst.due_date + 'T00:00:00Z');
      const todayDate = new Date(todayStr + 'T00:00:00Z');
      const diffMs = todayDate - dueDate;
      const lateDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

      run(
        `UPDATE repayment_schedule SET status = 'overdue', late_days = ? WHERE id = ?`,
        [lateDays, inst.id]
      );
    } else {
      // Not yet due
      const newStatus = (inst.amount_paid > 0) ? 'partial' : 'pending';
      run(
        `UPDATE repayment_schedule SET status = ?, late_days = 0 WHERE id = ?`,
        [newStatus, inst.id]
      );
    }
  }

  // Update loan statuses based on schedule
  let loansSql = `SELECT id, status FROM loans`;
  const loanParams = [];
  if (loanId) {
    loansSql += ` WHERE id = ?`;
    loanParams.push(loanId);
  }

  const loans = queryAll(loansSql, loanParams);
  for (const l of loans) {
    const schedule = queryAll(
      `SELECT amount_due, amount_paid, status FROM repayment_schedule WHERE loan_id = ?`,
      [l.id]
    );

    const totalPayable = schedule.reduce((sum, item) => sum + item.amount_due, 0);
    const totalPaid = schedule.reduce((sum, item) => sum + (item.amount_paid || 0), 0);
    const hasOverdue = schedule.some((item) => item.status === 'overdue');

    let newLoanStatus = 'active';
    if (totalPayable > 0 && totalPaid >= totalPayable) {
      newLoanStatus = 'closed';
    } else if (hasOverdue) {
      newLoanStatus = 'overdue';
    } else {
      newLoanStatus = 'active';
    }

    if (newLoanStatus !== l.status) {
      run(`UPDATE loans SET status = ? WHERE id = ?`, [newLoanStatus, l.id]);
    }
  }
}

/**
 * Recalculate loan repayment allocations and installment statuses in FIFO order.
 * Called whenever a payment is created, updated, or deleted.
 *
 * @param {number} loanId
 */
function recalculateLoanRepayments(loanId) {
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Get all payments ordered by payment_date ASC, id ASC
  const payments = queryAll(
    `SELECT * FROM payments WHERE loan_id = ? ORDER BY payment_date ASC, id ASC`,
    [loanId]
  );

  // 2. Get all installments in strict chronological order
  const installments = queryAll(
    `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
    [loanId]
  );

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  let unallocatedCash = totalPaid;

  // 3. Waterfall allocation: oldest unpaid installments first
  for (const inst of installments) {
    const due = Math.round(inst.amount_due * 100) / 100;
    const allocated = Math.min(unallocatedCash, due);
    unallocatedCash = Math.max(0, unallocatedCash - allocated);

    let status = 'pending';
    let lateDays = 0;

    if (allocated >= due) {
      status = 'paid';
      lateDays = 0;
    } else if (allocated > 0) {
      if (inst.due_date < todayStr) {
        status = 'overdue';
        const diffMs = new Date(todayStr + 'T00:00:00Z') - new Date(inst.due_date + 'T00:00:00Z');
        lateDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      } else {
        status = 'partial';
      }
    } else {
      if (inst.due_date < todayStr) {
        status = 'overdue';
        const diffMs = new Date(todayStr + 'T00:00:00Z') - new Date(inst.due_date + 'T00:00:00Z');
        lateDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      } else {
        status = 'pending';
      }
    }

    run(
      `UPDATE repayment_schedule SET
        amount_paid = ?,
        status = ?,
        late_days = ?
      WHERE id = ?`,
      [Math.round(allocated * 100) / 100, status, lateDays, inst.id]
    );
  }

  // 4. Update loan status and balance
  const totalPayable = installments.reduce((sum, item) => sum + item.amount_due, 0);
  const updatedSchedule = queryAll(
    `SELECT * FROM repayment_schedule WHERE loan_id = ?`,
    [loanId]
  );
  const hasOverdue = updatedSchedule.some((item) => item.status === 'overdue');

  let loanStatus = 'active';
  if (totalPayable > 0 && totalPaid >= totalPayable) {
    loanStatus = 'closed';
  } else if (hasOverdue) {
    loanStatus = 'overdue';
  } else {
    loanStatus = 'active';
  }

  run(`UPDATE loans SET status = ? WHERE id = ?`, [loanStatus, loanId]);

  const balance = Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100);

  return {
    total_paid: Math.round(totalPaid * 100) / 100,
    total_payable: Math.round(totalPayable * 100) / 100,
    balance,
    status: loanStatus,
  };
}

module.exports = {
  checkAndUpdateOverdue,
  recalculateLoanRepayments,
};

