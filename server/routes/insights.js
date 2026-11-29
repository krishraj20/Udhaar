const express = require('express');
const { queryOne, queryAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { checkAndUpdateOverdue } = require('../utils/payments');
const {
  calculateAffordability,
  calculateRepaymentScore,
  calculateEarlyRepayment,
  calculateProjection,
  calculateDebtFreeCountdown,
} = require('../utils/insights');

const router = express.Router();
router.use(authMiddleware);

function getLocalTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ── GET /api/insights ──────────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const todayStr = getLocalTodayStr();

    // 1. Ensure overdue statuses are updated
    checkAndUpdateOverdue();

    // 2. Fetch user profile
    const user = queryOne(`SELECT * FROM users WHERE id = ?`, [userId]);

    // 3. Fetch user loans
    const loans = queryAll(`SELECT * FROM loans WHERE user_id = ? ORDER BY id DESC`, [userId]);

    // 4. Fetch schedule items
    const scheduleItems = queryAll(
      `SELECT s.*, l.lender_name, l.lender_type, l.frequency
       FROM repayment_schedule s
       JOIN loans l ON s.loan_id = l.id
       WHERE l.user_id = ?
       ORDER BY s.due_date ASC, s.installment_no ASC`,
      [userId]
    );

    // 5. Fetch sales rows for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = `${thirtyDaysAgo.getFullYear()}-${String(thirtyDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(thirtyDaysAgo.getDate()).padStart(2, '0')}`;

    const salesRows = queryAll(
      `SELECT * FROM sales WHERE user_id = ? AND entry_date >= ? AND entry_date <= ? ORDER BY entry_date ASC`,
      [userId, thirtyDaysAgoStr, todayStr]
    );

    // 6. Fetch payments list
    const paymentsList = queryAll(
      `SELECT * FROM payments WHERE user_id = ? ORDER BY payment_date DESC`,
      [userId]
    );

    // Calculations
    const affordability = calculateAffordability(loans, scheduleItems, salesRows);
    const repaymentScore = calculateRepaymentScore(user, loans, scheduleItems, salesRows, paymentsList);
    const debtFreeCountdown = calculateDebtFreeCountdown(loans, scheduleItems);

    // Default projection with ₹500 extra daily sales
    const projection = calculateProjection(
      debtFreeCountdown.total_outstanding,
      debtFreeCountdown.target_date,
      salesRows,
      500
    );

    const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');

    return res.json({
      affordability,
      repayment_score: repaymentScore,
      debt_free_countdown: debtFreeCountdown,
      projection,
      active_loans: activeLoans.map((l) => ({
        id: l.id,
        lender_name: l.lender_name,
        principal: l.principal,
        frequency: l.frequency,
        status: l.status,
      })),
    });
  } catch (err) {
    console.error('Error fetching smart insights:', err);
    return res.status(500).json({ error: 'Failed to retrieve smart insights.' });
  }
});

// ── POST /api/insights/early-repayment ─────────────────────────
router.post('/early-repayment', (req, res) => {
  try {
    const userId = req.user.id;
    const { loan_id, extra_monthly_amount, target_payoff_date } = req.body;

    let loan = null;
    if (loan_id) {
      loan = queryOne(`SELECT * FROM loans WHERE id = ? AND user_id = ?`, [loan_id, userId]);
      if (!loan) {
        return res.status(404).json({ error: 'Loan not found or does not belong to user.' });
      }
    } else {
      // Pick first active loan
      loan = queryOne(
        `SELECT * FROM loans WHERE user_id = ? AND status IN ('active', 'overdue') LIMIT 1`,
        [userId]
      );
      if (!loan) {
        return res.status(400).json({ error: 'No active loans found to calculate early repayment.' });
      }
    }

    const scheduleItems = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loan.id]
    );

    const calculation = calculateEarlyRepayment(
      loan,
      scheduleItems,
      extra_monthly_amount,
      target_payoff_date
    );

    return res.json({
      loan: {
        id: loan.id,
        lender_name: loan.lender_name,
        principal: loan.principal,
      },
      ...calculation,
    });
  } catch (err) {
    console.error('Error calculating early repayment:', err);
    return res.status(500).json({ error: 'Failed to calculate early repayment.' });
  }
});

// ── POST /api/insights/projection ──────────────────────────────
router.post('/projection', (req, res) => {
  try {
    const userId = req.user.id;
    const { extra_daily_sales } = req.body;
    const todayStr = getLocalTodayStr();

    // Schedule items to determine total outstanding & latest due date
    const scheduleItems = queryAll(
      `SELECT s.* FROM repayment_schedule s
       JOIN loans l ON s.loan_id = l.id
       WHERE l.user_id = ?`,
      [userId]
    );

    const loans = queryAll(`SELECT * FROM loans WHERE user_id = ?`, [userId]);
    const countdown = calculateDebtFreeCountdown(loans, scheduleItems);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = `${thirtyDaysAgo.getFullYear()}-${String(thirtyDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(thirtyDaysAgo.getDate()).padStart(2, '0')}`;

    const salesRows = queryAll(
      `SELECT * FROM sales WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?`,
      [userId, thirtyDaysAgoStr, todayStr]
    );

    const projection = calculateProjection(
      countdown.total_outstanding,
      countdown.target_date,
      salesRows,
      extra_daily_sales
    );

    return res.json(projection);
  } catch (err) {
    console.error('Error calculating debt-free projection:', err);
    return res.status(500).json({ error: 'Failed to calculate projection.' });
  }
});

module.exports = router;

