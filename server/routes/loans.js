const express = require('express');
const { queryOne, queryAll, run } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { generateSchedule } = require('../utils/schedule');

const router = express.Router();

// All loans routes require authentication
router.use(authMiddleware);

const VALID_LENDER_TYPES = ['bank', 'SHG', 'MFI', 'moneylender', 'friend', 'other'];
const VALID_FREQUENCIES = ['daily', 'weekly', 'monthly'];
const VALID_INTEREST_TYPES = ['flat', 'reducing'];

// ── POST /api/loans/preview ────────────────────────────────────
// Calculate preview without saving to database
router.post('/preview', (req, res) => {
  try {
    const { principal, interest_rate, interest_type, start_date, tenure_count, frequency } = req.body;
    const result = generateSchedule({
      principal,
      interest_rate,
      interest_type,
      start_date,
      tenure_count,
      frequency,
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ── GET /api/loans ─────────────────────────────────────────────
// Get all loans for current user with computed progress and balances
router.get('/', (req, res) => {
  try {
    const loans = queryAll(
      `SELECT * FROM loans WHERE user_id = ? ORDER BY created_at DESC`,
      [req.user.id]
    );

    const enrichedLoans = loans.map((loan) => {
      const schedule = queryAll(
        `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
        [loan.id]
      );

      const totalPayable = schedule.reduce((sum, item) => sum + item.amount_due, 0);
      const totalPaid = schedule.reduce((sum, item) => sum + (item.amount_paid || 0), 0);
      const balance = Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100);

      const paidInstallments = schedule.filter((item) => item.status === 'paid').length;
      const nextDueItem = schedule.find((item) => item.status === 'pending' || item.status === 'overdue' || item.status === 'partial');

      const progressPercent = totalPayable > 0
        ? Math.min(100, Math.round((totalPaid / totalPayable) * 100))
        : 0;

      return {
        ...loan,
        total_payable: Math.round(totalPayable * 100) / 100,
        total_paid: Math.round(totalPaid * 100) / 100,
        balance,
        installment_count: schedule.length,
        paid_installments_count: paidInstallments,
        next_due_date: nextDueItem ? nextDueItem.due_date : null,
        next_due_amount: nextDueItem ? nextDueItem.amount_due : 0,
        next_due_status: nextDueItem ? nextDueItem.status : 'completed',
        progress_percent: progressPercent,
      };
    });

    return res.json({ loans: enrichedLoans });
  } catch (err) {
    console.error('Error fetching loans:', err);
    return res.status(500).json({ error: 'Unable to fetch loans. Please try again.' });
  }
});

// ── GET /api/loans/:id ─────────────────────────────────────────
// Get single loan with full repayment schedule and totals
router.get('/:id', (req, res) => {
  try {
    const loan = queryOne(
      `SELECT * FROM loans WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!loan) {
      return res.status(404).json({ error: 'Loan not found.' });
    }

    const schedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loan.id]
    );

    const totalPayable = schedule.reduce((sum, item) => sum + item.amount_due, 0);
    const totalPaid = schedule.reduce((sum, item) => sum + (item.amount_paid || 0), 0);
    const totalPrincipal = schedule.reduce((sum, item) => sum + item.principal_part, 0);
    const totalInterest = schedule.reduce((sum, item) => sum + item.interest_part, 0);
    const balance = Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100);

    const paidCount = schedule.filter((i) => i.status === 'paid').length;
    const remainingCount = schedule.length - paidCount;
    const progressPercent = totalPayable > 0
      ? Math.min(100, Math.round((totalPaid / totalPayable) * 100))
      : 0;

    const nextDueItem = schedule.find((item) => item.status === 'pending' || item.status === 'overdue' || item.status === 'partial');

    return res.json({
      loan,
      schedule,
      totals: {
        principal: Math.round(totalPrincipal * 100) / 100,
        total_interest: Math.round(totalInterest * 100) / 100,
        total_payable: Math.round(totalPayable * 100) / 100,
        total_paid: Math.round(totalPaid * 100) / 100,
        balance,
        installment_count: schedule.length,
        paid_installments_count: paidCount,
        remaining_installments_count: remainingCount,
        progress_percent: progressPercent,
        next_due_date: nextDueItem ? nextDueItem.due_date : null,
        next_due_amount: nextDueItem ? nextDueItem.amount_due : 0,
      },
    });
  } catch (err) {
    console.error('Error fetching loan detail:', err);
    return res.status(500).json({ error: 'Unable to fetch loan details.' });
  }
});

// ── POST /api/loans ────────────────────────────────────────────
// Create loan and automatically generate its repayment schedule
router.post('/', (req, res) => {
  try {
    const {
      lender_name,
      lender_type,
      principal,
      interest_rate,
      interest_type = 'flat',
      start_date,
      tenure_count,
      frequency = 'monthly',
      notes,
    } = req.body;

    // Validations
    if (!lender_name || typeof lender_name !== 'string' || !lender_name.trim()) {
      return res.status(400).json({ error: 'Please enter the lender name.' });
    }

    if (!lender_type || !VALID_LENDER_TYPES.includes(lender_type)) {
      return res.status(400).json({
        error: `Lender type must be one of: ${VALID_LENDER_TYPES.join(', ')}`,
      });
    }

    const numPrincipal = parseFloat(principal);
    if (isNaN(numPrincipal) || numPrincipal <= 0) {
      return res.status(400).json({ error: 'Principal must be a positive number.' });
    }

    const numRate = parseFloat(interest_rate);
    if (isNaN(numRate) || numRate < 0) {
      return res.status(400).json({ error: 'Annual interest rate cannot be negative.' });
    }

    if (!VALID_INTEREST_TYPES.includes(interest_type)) {
      return res.status(400).json({ error: 'Interest type must be flat or reducing.' });
    }

    if (!start_date || !/^\d{4}-\d{2}-\d{2}$/.test(start_date)) {
      return res.status(400).json({ error: 'Start date must be in YYYY-MM-DD format.' });
    }

    const numTenure = parseInt(tenure_count, 10);
    if (isNaN(numTenure) || numTenure < 1 || numTenure > 365) {
      return res.status(400).json({ error: 'Tenure count must be between 1 and 365 installments.' });
    }

    if (!VALID_FREQUENCIES.includes(frequency)) {
      return res.status(400).json({
        error: `Frequency must be one of: ${VALID_FREQUENCIES.join(', ')}`,
      });
    }

    // 1. Generate schedule
    const { schedule, totals } = generateSchedule({
      principal: numPrincipal,
      interest_rate: numRate,
      interest_type,
      start_date,
      tenure_count: numTenure,
      frequency,
    });

    // 2. Insert loan into loans table
    const loanInsert = run(
      `INSERT INTO loans (
        user_id, lender_name, lender_type, principal, interest_rate, interest_type,
        start_date, tenure_count, frequency, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [
        req.user.id,
        lender_name.trim(),
        lender_type,
        numPrincipal,
        numRate,
        interest_type,
        start_date,
        numTenure,
        frequency,
        notes ? notes.trim() : null,
      ]
    );

    const loanId = loanInsert.lastInsertRowid;

    // 3. Insert each installment item
    for (const item of schedule) {
      run(
        `INSERT INTO repayment_schedule (
          loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 'pending')`,
        [
          loanId,
          item.installment_no,
          item.due_date,
          item.amount_due,
          item.principal_part,
          item.interest_part,
        ]
      );
    }

    const createdLoan = queryOne(`SELECT * FROM loans WHERE id = ?`, [loanId]);
    const createdSchedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loanId]
    );

    return res.status(201).json({
      message: 'Loan and automatic repayment schedule created successfully!',
      loan: createdLoan,
      schedule: createdSchedule,
      totals,
    });
  } catch (err) {
    console.error('Error creating loan:', err);
    return res.status(500).json({ error: err.message || 'Unable to create loan.' });
  }
});

// ── PUT /api/loans/:id ─────────────────────────────────────────
// Update loan details or re-generate schedule if terms modified
router.put('/:id', (req, res) => {
  try {
    const loan = queryOne(
      `SELECT * FROM loans WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!loan) {
      return res.status(404).json({ error: 'Loan not found.' });
    }

    const {
      lender_name,
      lender_type,
      principal,
      interest_rate,
      interest_type,
      start_date,
      tenure_count,
      frequency,
      status,
      notes,
    } = req.body;

    const schedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ?`,
      [loan.id]
    );
    const totalPaid = schedule.reduce((sum, item) => sum + (item.amount_paid || 0), 0);

    // If terms changed and payments exist, check if recalculation is safe
    const termsChanged =
      (principal !== undefined && parseFloat(principal) !== loan.principal) ||
      (interest_rate !== undefined && parseFloat(interest_rate) !== loan.interest_rate) ||
      (interest_type !== undefined && interest_type !== loan.interest_type) ||
      (start_date !== undefined && start_date !== loan.start_date) ||
      (tenure_count !== undefined && parseInt(tenure_count, 10) !== loan.tenure_count) ||
      (frequency !== undefined && frequency !== loan.frequency);

    if (termsChanged && totalPaid > 0) {
      return res.status(400).json({
        error: 'Cannot modify principal, interest, or tenure because payments have already been recorded on this loan.',
      });
    }

    const updatedLenderName = lender_name ? lender_name.trim() : loan.lender_name;
    const updatedLenderType = lender_type || loan.lender_type;
    const updatedStatus = status || loan.status;
    const updatedNotes = notes !== undefined ? (notes ? notes.trim() : null) : loan.notes;

    if (termsChanged) {
      // Re-generate schedule
      const newPrincipal = parseFloat(principal !== undefined ? principal : loan.principal);
      const newRate = parseFloat(interest_rate !== undefined ? interest_rate : loan.interest_rate);
      const newType = interest_type || loan.interest_type;
      const newStart = start_date || loan.start_date;
      const newTenure = parseInt(tenure_count !== undefined ? tenure_count : loan.tenure_count, 10);
      const newFreq = frequency || loan.frequency;

      const { schedule: newSchedule } = generateSchedule({
        principal: newPrincipal,
        interest_rate: newRate,
        interest_type: newType,
        start_date: newStart,
        tenure_count: newTenure,
        frequency: newFreq,
      });

      // Update loan record
      run(
        `UPDATE loans SET
          lender_name = ?, lender_type = ?, principal = ?, interest_rate = ?,
          interest_type = ?, start_date = ?, tenure_count = ?, frequency = ?,
          status = ?, notes = ?
        WHERE id = ?`,
        [
          updatedLenderName,
          updatedLenderType,
          newPrincipal,
          newRate,
          newType,
          newStart,
          newTenure,
          newFreq,
          updatedStatus,
          updatedNotes,
          loan.id,
        ]
      );

      // Replace schedule rows
      run(`DELETE FROM repayment_schedule WHERE loan_id = ?`, [loan.id]);
      for (const item of newSchedule) {
        run(
          `INSERT INTO repayment_schedule (
            loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status
          ) VALUES (?, ?, ?, ?, ?, ?, 0, 'pending')`,
          [
            loan.id,
            item.installment_no,
            item.due_date,
            item.amount_due,
            item.principal_part,
            item.interest_part,
          ]
        );
      }
    } else {
      // Simple metadata update
      run(
        `UPDATE loans SET
          lender_name = ?, lender_type = ?, status = ?, notes = ?
        WHERE id = ?`,
        [updatedLenderName, updatedLenderType, updatedStatus, updatedNotes, loan.id]
      );
    }

    const updatedLoan = queryOne(`SELECT * FROM loans WHERE id = ?`, [loan.id]);
    return res.json({
      message: 'Loan updated successfully!',
      loan: updatedLoan,
    });
  } catch (err) {
    console.error('Error updating loan:', err);
    return res.status(500).json({ error: err.message || 'Unable to update loan.' });
  }
});

// ── DELETE /api/loans/:id ──────────────────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const loan = queryOne(
      `SELECT * FROM loans WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!loan) {
      return res.status(404).json({ error: 'Loan not found.' });
    }

    run(`DELETE FROM repayment_schedule WHERE loan_id = ?`, [loan.id]);
    run(`DELETE FROM loans WHERE id = ?`, [loan.id]);

    return res.json({ message: 'Loan and its schedule removed successfully.' });
  } catch (err) {
    console.error('Error deleting loan:', err);
    return res.status(500).json({ error: 'Unable to delete loan.' });
  }
});

module.exports = router;

