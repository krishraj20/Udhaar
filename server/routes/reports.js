const express = require('express');
const { queryAll, queryOne } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const {
  buildLoanStatementPDF,
  buildLoanStatementExcel,
  buildSalesProfitPDF,
  buildSalesProfitExcel,
  buildIncomeProofPDF,
} = require('../utils/reportGenerators');
const { calculateRepaymentScore } = require('../utils/insights');

const router = express.Router();
router.use(authMiddleware);

function getQuery(req) {
  if (req.query && Object.keys(req.query).length > 0) return req.query;
  const urlParts = (req.url || '').split('?');
  if (urlParts.length > 1) {
    const params = new URLSearchParams(urlParts[1]);
    const q = {};
    for (const [k, v] of params.entries()) q[k] = v;
    return q;
  }
  return req.query || {};
}

function getLocalDates() {
  const d = new Date();
  const format = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayStr = format(d);
  const thirtyDaysAgo = new Date(d);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = format(thirtyDaysAgo);

  return { todayStr, thirtyDaysAgoStr };
}

// ── 1. Loan Statement (PDF or Excel) ───────────────────────────
router.get('/loan-statement/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const loanId = Number(req.params.id);
    const query = getQuery(req);
    const format = (query.format || 'pdf').toLowerCase();

    const loan = queryOne(`SELECT * FROM loans WHERE id = ? AND user_id = ?`, [loanId, userId]);
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found or does not belong to you.' });
    }

    const schedule = queryAll(
      `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
      [loan.id]
    );

    const payments = queryAll(
      `SELECT * FROM payments WHERE loan_id = ? ORDER BY payment_date DESC, id DESC`,
      [loan.id]
    );

    const safeName = loan.lender_name.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (format === 'excel' || format === 'xlsx') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="Loan_Statement_${safeName}.xlsx"`);
      await buildLoanStatementExcel(loan, schedule, payments, req.user, res);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Loan_Statement_${safeName}.pdf"`);
      buildLoanStatementPDF(loan, schedule, payments, req.user, res);
    }
  } catch (err) {
    console.error('Error generating loan statement:', err);
    return res.status(500).json({ error: 'Failed to generate loan statement.' });
  }
});

// ── 2. Sales and Profit Report (PDF or Excel) ──────────────────
router.get('/sales-profit', async (req, res) => {
  try {
    const userId = req.user.id;
    const { todayStr, thirtyDaysAgoStr } = getLocalDates();
    const query = getQuery(req);

    const startDate = query.start_date || thirtyDaysAgoStr;
    const endDate = query.end_date || todayStr;
    const format = (query.format || 'pdf').toLowerCase();

    const salesRows = queryAll(
      `SELECT * FROM sales
       WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?
       ORDER BY entry_date DESC`,
      [userId, startDate, endDate]
    );

    const totalSales = salesRows.reduce((sum, r) => sum + (r.sales_amount || 0), 0);
    const totalExpenses = salesRows.reduce((sum, r) => sum + (r.expense_amount || 0), 0);
    const netProfit = Math.round((totalSales - totalExpenses) * 100) / 100;
    const daysLogged = salesRows.length;
    const avgDailyProfit = daysLogged > 0 ? Math.round((netProfit / daysLogged) * 100) / 100 : 0;

    const summary = {
      total_sales: Math.round(totalSales * 100) / 100,
      total_expenses: Math.round(totalExpenses * 100) / 100,
      net_profit: netProfit,
      days_logged: daysLogged,
      avg_daily_profit: avgDailyProfit,
    };

    if (format === 'excel' || format === 'xlsx') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="Sales_Profit_${startDate}_to_${endDate}.xlsx"`);
      await buildSalesProfitExcel(salesRows, summary, startDate, endDate, req.user, res);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Sales_Profit_${startDate}_to_${endDate}.pdf"`);
      buildSalesProfitPDF(salesRows, summary, startDate, endDate, req.user, res);
    }
  } catch (err) {
    console.error('Error generating sales profit report:', err);
    return res.status(500).json({ error: 'Failed to generate sales report.' });
  }
});

// ── 3. Income & Repayment Proof (PDF) ──────────────────────────
router.get('/income-proof', (req, res) => {
  try {
    const userId = req.user.id;
    const { todayStr, thirtyDaysAgoStr } = getLocalDates();

    // Sales over last 30 days
    const salesRows = queryAll(
      `SELECT * FROM sales
       WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?`,
      [userId, thirtyDaysAgoStr, todayStr]
    );

    const totalSales30 = salesRows.reduce((sum, r) => sum + (r.sales_amount || 0), 0);
    const totalExpenses30 = salesRows.reduce((sum, r) => sum + (r.expense_amount || 0), 0);
    const netProfit30 = Math.round((totalSales30 - totalExpenses30) * 100) / 100;
    const avgMonthlyProfit = Math.round(netProfit30);

    // Loans and schedule
    const loans = queryAll(`SELECT * FROM loans WHERE user_id = ?`, [userId]);
    const scheduleItems = queryAll(
      `SELECT s.* FROM repayment_schedule s
       JOIN loans l ON s.loan_id = l.id
       WHERE l.user_id = ?`,
      [userId]
    );

    const paymentsList = queryAll(`SELECT * FROM payments WHERE user_id = ?`, [userId]);

    const matureInstallments = scheduleItems.filter((s) => s.due_date <= todayStr || s.status === 'paid');
    const onTimeCount = matureInstallments.filter((s) => s.status === 'paid' && (!s.late_days || s.late_days === 0)).length;
    const onTimeRatePct = matureInstallments.length > 0 ? Math.round((onTimeCount / matureInstallments.length) * 100) : 100;
    const installmentsCleared = scheduleItems.filter((s) => s.status === 'paid').length;
    const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');

    // Score
    const repaymentScore = calculateRepaymentScore(req.user, loans, scheduleItems, salesRows, paymentsList);

    const userCreatedAt = req.user.created_at ? new Date(req.user.created_at) : new Date();
    const accountAgeDays = Math.max(1, Math.floor((new Date() - userCreatedAt) / (1000 * 60 * 60 * 24)));

    const refCode = `VLT-${req.user.id}-${Date.now().toString(36).toUpperCase()}`;

    const proofData = {
      reference_code: refCode,
      generated_date: todayStr,
      account_age_days: accountAgeDays,
      total_sales_30d: totalSales30,
      total_expenses_30d: totalExpenses30,
      net_profit_30d: netProfit30,
      avg_monthly_profit: avgMonthlyProfit,
      on_time_rate_pct: onTimeRatePct,
      installments_cleared: installmentsCleared,
      active_loans_count: activeLoans.length,
      repayment_score: repaymentScore.score,
      score_label: repaymentScore.label.toUpperCase(),
    };

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Income_Repayment_Proof_${req.user.name.replace(/\s+/g, '_')}.pdf"`);
    buildIncomeProofPDF(proofData, req.user, res);
  } catch (err) {
    console.error('Error generating income proof PDF:', err);
    return res.status(500).json({ error: 'Failed to generate income and repayment proof document.' });
  }
});

// ── 4. Live Reports Preview (JSON) ─────────────────────────────
router.get('/preview', (req, res) => {
  try {
    const userId = req.user.id;
    const query = getQuery(req);
    const type = (query.type || 'loan').toLowerCase();
    const { todayStr, thirtyDaysAgoStr } = getLocalDates();

    if (type === 'loan') {
      const loanId = Number(query.loan_id);
      let loan = null;
      if (loanId) {
        loan = queryOne(`SELECT * FROM loans WHERE id = ? AND user_id = ?`, [loanId, userId]);
      } else {
        loan = queryOne(`SELECT * FROM loans WHERE user_id = ? ORDER BY id DESC LIMIT 1`, [userId]);
      }

      if (!loan) {
        return res.json({ type: 'loan', empty: true, message: 'No loans found.' });
      }

      const schedule = queryAll(
        `SELECT * FROM repayment_schedule WHERE loan_id = ? ORDER BY installment_no ASC`,
        [loan.id]
      );
      const payments = queryAll(
        `SELECT * FROM payments WHERE loan_id = ? ORDER BY payment_date DESC LIMIT 5`,
        [loan.id]
      );

      const totalPayable = schedule.reduce((sum, s) => sum + s.amount_due, 0);
      const totalRepaid = schedule.reduce((sum, s) => sum + (s.amount_paid || 0), 0);
      const balanceDue = Math.max(0, Math.round((totalPayable - totalRepaid) * 100) / 100);

      return res.json({
        type: 'loan',
        loan,
        schedule: schedule.slice(0, 10),
        total_installments: schedule.length,
        payments,
        summary: {
          principal: loan.principal,
          total_repaid: totalRepaid,
          balance_due: balanceDue,
        },
      });
    }

    if (type === 'sales') {
      const startDate = query.start_date || thirtyDaysAgoStr;
      const endDate = query.end_date || todayStr;

      const salesRows = queryAll(
        `SELECT * FROM sales
         WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?
         ORDER BY entry_date DESC`,
        [userId, startDate, endDate]
      );

      const totalSales = salesRows.reduce((sum, r) => sum + (r.sales_amount || 0), 0);
      const totalExpenses = salesRows.reduce((sum, r) => sum + (r.expense_amount || 0), 0);
      const netProfit = Math.round((totalSales - totalExpenses) * 100) / 100;
      const daysLogged = salesRows.length;

      return res.json({
        type: 'sales',
        start_date: startDate,
        end_date: endDate,
        summary: {
          total_sales: totalSales,
          total_expenses: totalExpenses,
          net_profit: netProfit,
          days_logged: daysLogged,
          avg_daily_profit: daysLogged > 0 ? Math.round((netProfit / daysLogged) * 100) / 100 : 0,
        },
        rows: salesRows.slice(0, 10),
        total_rows: salesRows.length,
      });
    }

    if (type === 'proof') {
      const loans = queryAll(`SELECT * FROM loans WHERE user_id = ?`, [userId]);
      const scheduleItems = queryAll(
        `SELECT s.* FROM repayment_schedule s JOIN loans l ON s.loan_id = l.id WHERE l.user_id = ?`,
        [userId]
      );
      const salesRows = queryAll(
        `SELECT * FROM sales WHERE user_id = ? AND entry_date >= ?`,
        [userId, thirtyDaysAgoStr]
      );
      const totalSales30 = salesRows.reduce((sum, r) => sum + (r.sales_amount || 0), 0);
      const totalExpenses30 = salesRows.reduce((sum, r) => sum + (r.expense_amount || 0), 0);

      const score = calculateRepaymentScore(req.user, loans, scheduleItems, salesRows, []);

      return res.json({
        type: 'proof',
        vendor_name: req.user.name,
        shop_type: req.user.shop_type || 'Retail Vendor',
        total_sales_30d: totalSales30,
        net_profit_30d: totalSales30 - totalExpenses30,
        repayment_score: score.score,
        score_label: score.label,
        active_loans: loans.filter((l) => l.status === 'active').length,
        installments_cleared: scheduleItems.filter((s) => s.status === 'paid').length,
      });
    }

    return res.status(400).json({ error: 'Invalid preview type.' });
  } catch (err) {
    console.error('Preview error:', err);
    return res.status(500).json({ error: 'Failed to load report preview.' });
  }
});

module.exports = router;
