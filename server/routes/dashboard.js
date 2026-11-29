const express = require('express');
const { queryOne, queryAll } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { checkAndUpdateOverdue } = require('../utils/payments');
const { calculateDebtFreeCountdown } = require('../utils/insights');

const router = express.Router();
router.use(authMiddleware);

function getLocalTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ── GET /api/dashboard ─────────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const todayStr = getLocalTodayStr();

    // 1. Refresh overdue statuses
    checkAndUpdateOverdue();

    // 2. Loan Totals
    const userLoans = queryAll(
      `SELECT * FROM loans WHERE user_id = ?`,
      [userId]
    );

    const activeLoans = userLoans.filter((l) => l.status === 'active' || l.status === 'overdue');
    const totalBorrowed = userLoans.reduce((sum, l) => sum + l.principal, 0);

    // Repayment schedule aggregates
    const scheduleItems = queryAll(
      `SELECT s.*, l.lender_name, l.lender_type
       FROM repayment_schedule s
       JOIN loans l ON s.loan_id = l.id
       WHERE l.user_id = ?
       ORDER BY s.due_date ASC, s.installment_no ASC`,
      [userId]
    );

    const totalPayable = scheduleItems.reduce((sum, i) => sum + i.amount_due, 0);
    const totalRepaid = scheduleItems.reduce((sum, i) => sum + (i.amount_paid || 0), 0);
    const totalOutstanding = Math.max(0, Math.round((totalPayable - totalRepaid) * 100) / 100);

    // 3. Overdue installments
    const overdueInstallments = scheduleItems.filter((i) => i.status === 'overdue').map((i) => ({
      id: i.id,
      loan_id: i.loan_id,
      installment_no: i.installment_no,
      due_date: i.due_date,
      amount_due: i.amount_due,
      amount_paid: i.amount_paid || 0,
      balance_due: Math.round((i.amount_due - (i.amount_paid || 0)) * 100) / 100,
      late_days: i.late_days || 1,
      lender_name: i.lender_name,
      lender_type: i.lender_type,
    }));

    // 4. Next 5 Upcoming Installments (due_date >= today and not paid)
    const upcomingInstallments = scheduleItems
      .filter((i) => i.status !== 'paid' && i.due_date >= todayStr)
      .slice(0, 5)
      .map((i) => ({
        id: i.id,
        loan_id: i.loan_id,
        installment_no: i.installment_no,
        due_date: i.due_date,
        amount_due: i.amount_due,
        amount_paid: i.amount_paid || 0,
        balance_due: Math.round((i.amount_due - (i.amount_paid || 0)) * 100) / 100,
        status: i.status,
        lender_name: i.lender_name,
        lender_type: i.lender_type,
      }));

    // Upcoming dues next 7 days
    const next7DaysDate = new Date();
    next7DaysDate.setDate(next7DaysDate.getDate() + 7);
    const next7DaysStr = `${next7DaysDate.getFullYear()}-${String(next7DaysDate.getMonth() + 1).padStart(2, '0')}-${String(next7DaysDate.getDate()).padStart(2, '0')}`;

    const upcoming7Days = scheduleItems
      .filter((i) => i.status !== 'paid' && i.due_date >= todayStr && i.due_date <= next7DaysStr)
      .map((i) => ({
        id: i.id,
        loan_id: i.loan_id,
        installment_no: i.installment_no,
        due_date: i.due_date,
        amount_due: i.amount_due,
        amount_paid: i.amount_paid || 0,
        balance_due: Math.round((i.amount_due - (i.amount_paid || 0)) * 100) / 100,
        status: i.status,
        lender_name: i.lender_name,
        lender_type: i.lender_type,
      }));

    // Earliest Next Due (overdue takes priority, else next upcoming)
    let nextDue = null;
    if (overdueInstallments.length > 0) {
      nextDue = {
        due_date: overdueInstallments[0].due_date,
        amount: overdueInstallments[0].balance_due,
        lender_name: overdueInstallments[0].lender_name,
        loan_id: overdueInstallments[0].loan_id,
        is_overdue: true,
        late_days: overdueInstallments[0].late_days,
      };
    } else if (upcomingInstallments.length > 0) {
      nextDue = {
        due_date: upcomingInstallments[0].due_date,
        amount: upcomingInstallments[0].balance_due,
        lender_name: upcomingInstallments[0].lender_name,
        loan_id: upcomingInstallments[0].loan_id,
        is_overdue: false,
        late_days: 0,
      };
    }

    // 5. Today's Sales
    const todaySalesRow = queryOne(
      `SELECT * FROM sales WHERE user_id = ? AND entry_date = ?`,
      [userId, todayStr]
    );

    const todaySales = {
      sales_amount: todaySalesRow ? todaySalesRow.sales_amount : 0,
      expense_amount: todaySalesRow ? todaySalesRow.expense_amount : 0,
      profit: todaySalesRow
        ? Math.round((todaySalesRow.sales_amount - todaySalesRow.expense_amount) * 100) / 100
        : 0,
      has_entry: !!todaySalesRow,
    };

    // 6. Last 30 Days of Sales and Profit (continuous timeline for Recharts AreaChart)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    const thirtyDaysAgoStr = `${thirtyDaysAgo.getFullYear()}-${String(thirtyDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(thirtyDaysAgo.getDate()).padStart(2, '0')}`;

    const salesRows = queryAll(
      `SELECT * FROM sales WHERE user_id = ? AND entry_date >= ? AND entry_date <= ? ORDER BY entry_date ASC`,
      [userId, thirtyDaysAgoStr, todayStr]
    );

    const salesMap = {};
    salesRows.forEach((r) => {
      salesMap[r.entry_date] = r;
    });

    const last30DaysSales = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${d.getDate()} ${monthNames[d.getMonth()]}`;

      const entry = salesMap[dateStr];
      const sales = entry ? entry.sales_amount : 0;
      const expenses = entry ? entry.expense_amount : 0;
      const profit = Math.round((sales - expenses) * 100) / 100;

      last30DaysSales.push({
        date: dateStr,
        label,
        sales,
        expenses,
        profit,
      });
    }

    // 7. Monthly Repayments for 6 Months (Bar Chart)
    // 3 past months, current month, 2 future months
    const monthly6Months = [];
    for (let offset = -3; offset <= 2; offset++) {
      const d = new Date();
      d.setMonth(d.getMonth() + offset);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`;

      const itemsInMonth = scheduleItems.filter((i) => i.due_date.startsWith(yearMonth));
      const dueInMonth = itemsInMonth.reduce((sum, i) => sum + i.amount_due, 0);
      const paidInMonth = itemsInMonth.reduce((sum, i) => sum + (i.amount_paid || 0), 0);

      monthly6Months.push({
        month: yearMonth,
        label,
        due: Math.round(dueInMonth * 100) / 100,
        paid: Math.round(paidInMonth * 100) / 100,
      });
    }

    // 8. Last 10 Activities (Combined payments and sales)
    const recentPayments = queryAll(
      `SELECT p.*, l.lender_name
       FROM payments p
       JOIN loans l ON p.loan_id = l.id
       WHERE p.user_id = ?
       ORDER BY p.payment_date DESC, p.id DESC
       LIMIT 10`,
      [userId]
    ).map((p) => ({
      id: `payment-${p.id}`,
      type: 'payment',
      title: `Repayment to ${p.lender_name}`,
      subtitle: `${p.mode.toUpperCase()} ${p.reference_no ? `• Ref: ${p.reference_no}` : ''}`,
      amount: p.amount,
      date: p.payment_date,
      created_at: p.created_at,
    }));

    const recentSales = queryAll(
      `SELECT * FROM sales
       WHERE user_id = ?
       ORDER BY entry_date DESC, id DESC
       LIMIT 10`,
      [userId]
    ).map((s) => ({
      id: `sale-${s.id}`,
      type: 'sale',
      title: `Daily Sales Log`,
      subtitle: `Net Profit: ₹${(s.sales_amount - s.expense_amount).toLocaleString('en-IN')}`,
      amount: s.sales_amount,
      expense: s.expense_amount,
      date: s.entry_date,
      created_at: s.created_at,
    }));

    const combinedActivities = [...recentPayments, ...recentSales]
      .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0))
      .slice(0, 10);

    return res.json({
      stats: {
        total_borrowed: Math.round(totalBorrowed * 100) / 100,
        total_repaid: Math.round(totalRepaid * 100) / 100,
        total_outstanding: totalOutstanding,
        active_loans_count: activeLoans.length,
        today_sales: todaySales.sales_amount,
        today_expenses: todaySales.expense_amount,
        today_profit: todaySales.profit,
        today_has_entry: todaySales.has_entry,
      },
      next_due: nextDue,
      debt_free_countdown: calculateDebtFreeCountdown(userLoans, scheduleItems),
      overdue_installments: overdueInstallments,
      next_upcoming_installments: upcomingInstallments,
      upcoming_7_days: upcoming7Days,
      charts: {
        last_30_days_sales: last30DaysSales,
        repaid_vs_remaining: [
          { name: 'Repaid', value: Math.round(totalRepaid * 100) / 100 },
          { name: 'Remaining', value: totalOutstanding },
        ],
        monthly_repayments_6_months: monthly6Months,
      },
      recent_activities: combinedActivities,
    });
  } catch (err) {
    console.error('Error compiling dashboard data:', err);
    return res.status(500).json({ error: 'Unable to retrieve dashboard statistics.' });
  }
});

module.exports = router;

