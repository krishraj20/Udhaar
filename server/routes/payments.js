const express = require('express');
const { queryOne, queryAll, run } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { recalculateLoanRepayments, checkAndUpdateOverdue } = require('../utils/payments');

const router = express.Router();
router.use(authMiddleware);

const VALID_MODES = ['cash', 'UPI', 'bank', 'other'];

// ── GET /api/payments ──────────────────────────────────────────
// List user payments with optional filters: loan_id, start_date, end_date, mode
router.get('/', (req, res) => {
  try {
    const { loan_id, start_date, end_date, mode } = req.query;

    let sql = `
      SELECT p.*, l.lender_name, l.lender_type, l.status as loan_status
      FROM payments p
      JOIN loans l ON p.loan_id = l.id
      WHERE p.user_id = ?
    `;
    const params = [req.user.id];

    if (loan_id) {
      sql += ` AND p.loan_id = ?`;
      params.push(loan_id);
    }

    if (mode && VALID_MODES.includes(mode)) {
      sql += ` AND p.mode = ?`;
      params.push(mode);
    }

    if (start_date) {
      sql += ` AND p.payment_date >= ?`;
      params.push(start_date);
    }

    if (end_date) {
      sql += ` AND p.payment_date <= ?`;
      params.push(end_date);
    }

    sql += ` ORDER BY p.payment_date DESC, p.id DESC`;

    const payments = queryAll(sql, params);
    const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);

    return res.json({
      payments,
      totals: {
        count: payments.length,
        total_amount: Math.round(totalAmount * 100) / 100,
      },
    });
  } catch (err) {
    console.error('Error fetching payments:', err);
    return res.status(500).json({ error: 'Unable to retrieve payments history.' });
  }
});

// ── GET /api/payments/next-due/:loan_id ────────────────────────
// Get next due installment details for a specific loan
router.get('/next-due/:loan_id', (req, res) => {
  try {
    const loan = queryOne(
      `SELECT * FROM loans WHERE id = ? AND user_id = ?`,
      [req.params.loan_id, req.user.id]
    );

    if (!loan) {
      return res.status(404).json({ error: 'Loan not found.' });
    }

    // Refresh overdue states first
    checkAndUpdateOverdue(loan.id);

    const schedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loan.id]
    );

    const nextItem = schedule.find((item) => item.status !== 'paid');
    const totalPayable = schedule.reduce((sum, item) => sum + item.amount_due, 0);
    const totalPaid = schedule.reduce((sum, item) => sum + (item.amount_paid || 0), 0);
    const balance = Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100);

    if (!nextItem) {
      return res.json({
        has_due: false,
        balance: 0,
        message: 'This loan has been fully paid.',
      });
    }

    const remainingOnInstallment = Math.max(0, Math.round((nextItem.amount_due - (nextItem.amount_paid || 0)) * 100) / 100);

    return res.json({
      has_due: true,
      balance,
      next_installment: {
        installment_no: nextItem.installment_no,
        due_date: nextItem.due_date,
        amount_due: nextItem.amount_due,
        amount_paid: nextItem.amount_paid || 0,
        suggested_amount: remainingOnInstallment,
        status: nextItem.status,
        late_days: nextItem.late_days || 0,
      },
    });
  } catch (err) {
    console.error('Error fetching next due:', err);
    return res.status(500).json({ error: 'Unable to fetch due details.' });
  }
});

// ── POST /api/payments ─────────────────────────────────────────
// Record a repayment, allocate across installments, and update loan status
router.post('/', (req, res) => {
  try {
    const { loan_id, amount, payment_date, mode, reference_no, note } = req.body;

    if (!loan_id) {
      return res.status(400).json({ error: 'Please select a loan.' });
    }

    const loan = queryOne(
      `SELECT * FROM loans WHERE id = ? AND user_id = ?`,
      [loan_id, req.user.id]
    );

    if (!loan) {
      return res.status(404).json({ error: 'Loan record not found.' });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
    }

    if (!mode || !VALID_MODES.includes(mode)) {
      return res.status(400).json({
        error: `Payment mode must be one of: ${VALID_MODES.join(', ')}`,
      });
    }

    const payDate = payment_date && /^\d{4}-\d{2}-\d{2}$/.test(payment_date)
      ? payment_date
      : new Date().toISOString().split('T')[0];

    // Insert payment
    const insertResult = run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        loan.id,
        req.user.id,
        numAmount,
        payDate,
        mode,
        reference_no ? reference_no.trim() : null,
        note ? note.trim() : null,
      ]
    );

    // Recalculate installments and loan balance
    const totals = recalculateLoanRepayments(loan.id);

    const createdPayment = queryOne(`SELECT * FROM payments WHERE id = ?`, [insertResult.lastInsertRowid]);

    return res.status(201).json({
      message: 'Repayment recorded successfully!',
      payment: createdPayment,
      loan_status: totals.status,
      totals,
    });
  } catch (err) {
    console.error('Error recording payment:', err);
    return res.status(500).json({ error: err.message || 'Unable to record payment.' });
  }
});

// ── PUT /api/payments/:id ──────────────────────────────────────
router.put('/:id', (req, res) => {
  try {
    const payment = queryOne(
      `SELECT * FROM payments WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    const { amount, payment_date, mode, reference_no, note } = req.body;

    const numAmount = amount !== undefined ? parseFloat(amount) : payment.amount;
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
    }

    const payMode = mode || payment.mode;
    if (!VALID_MODES.includes(payMode)) {
      return res.status(400).json({
        error: `Payment mode must be one of: ${VALID_MODES.join(', ')}`,
      });
    }

    const payDate = payment_date || payment.payment_date;

    run(
      `UPDATE payments SET
        amount = ?, payment_date = ?, mode = ?, reference_no = ?, note = ?
      WHERE id = ?`,
      [
        numAmount,
        payDate,
        payMode,
        reference_no !== undefined ? (reference_no ? reference_no.trim() : null) : payment.reference_no,
        note !== undefined ? (note ? note.trim() : null) : payment.note,
        payment.id,
      ]
    );

    const totals = recalculateLoanRepayments(payment.loan_id);
    const updatedPayment = queryOne(`SELECT * FROM payments WHERE id = ?`, [payment.id]);

    return res.json({
      message: 'Payment updated successfully!',
      payment: updatedPayment,
      totals,
    });
  } catch (err) {
    console.error('Error updating payment:', err);
    return res.status(500).json({ error: err.message || 'Unable to update payment.' });
  }
});

// ── DELETE /api/payments/:id ───────────────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const payment = queryOne(
      `SELECT * FROM payments WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    const loanId = payment.loan_id;
    run(`DELETE FROM payments WHERE id = ?`, [payment.id]);

    const totals = recalculateLoanRepayments(loanId);

    return res.json({
      message: 'Payment record deleted.',
      totals,
    });
  } catch (err) {
    console.error('Error deleting payment:', err);
    return res.status(500).json({ error: 'Unable to delete payment.' });
  }
});

module.exports = router;

