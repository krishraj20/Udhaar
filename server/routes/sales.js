const express = require('express');
const { queryOne, queryAll, run } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { calculateStreak } = require('../utils/streak');

const router = express.Router();
router.use(authMiddleware);

const VALID_EXPENSE_CATEGORIES = ['stock', 'transport', 'rent', 'wages', 'other'];

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ── GET /api/sales/summary ─────────────────────────────────────
// Returns totals for sales, expenses and profit and the average daily profit
router.get('/summary', (req, res) => {
  try {
    const period = (req.query.period || 'daily').toLowerCase();
    const todayStr = getTodayStr();

    let startDate = todayStr;
    let endDate = todayStr;
    let dayCount = 1;

    if (period === 'weekly') {
      const d = new Date();
      d.setDate(d.getDate() - 6); // past 7 days including today
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      startDate = `${y}-${m}-${day}`;
      dayCount = 7;
    } else if (period === 'monthly') {
      // 1st of current month
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      startDate = `${y}-${m}-01`;
      dayCount = d.getDate();
    }

    const rows = queryAll(
      `SELECT sales_amount, expense_amount, entry_date
       FROM sales
       WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?`,
      [req.user.id, startDate, endDate]
    );

    const salesTotal = rows.reduce((sum, r) => sum + r.sales_amount, 0);
    const expenseTotal = rows.reduce((sum, r) => sum + r.expense_amount, 0);
    const profitTotal = salesTotal - expenseTotal;

    // Average daily profit across the period's active elapsed days
    const activeDaysCount = Math.max(1, dayCount);
    const avgDailyProfit = profitTotal / activeDaysCount;

    return res.json({
      period,
      start_date: startDate,
      end_date: endDate,
      sales_total: Math.round(salesTotal * 100) / 100,
      expense_total: Math.round(expenseTotal * 100) / 100,
      profit_total: Math.round(profitTotal * 100) / 100,
      average_daily_profit: Math.round(avgDailyProfit * 100) / 100,
      entries_count: rows.length,
    });
  } catch (err) {
    console.error('Error fetching sales summary:', err);
    return res.status(500).json({ error: 'Unable to calculate sales summary.' });
  }
});

// ── GET /api/sales ─────────────────────────────────────────────
// List sales entries with optional date filtering + streak
router.get('/', (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let sql = `SELECT * FROM sales WHERE user_id = ?`;
    const params = [req.user.id];

    if (start_date) {
      sql += ` AND entry_date >= ?`;
      params.push(start_date);
    }

    if (end_date) {
      sql += ` AND entry_date <= ?`;
      params.push(end_date);
    }

    sql += ` ORDER BY entry_date DESC, id DESC`;

    const entries = queryAll(sql, params).map((row) => ({
      ...row,
      profit: Math.round((row.sales_amount - row.expense_amount) * 100) / 100,
    }));

    // Calculate streak from all user dates
    const allUserDates = queryAll(
      `SELECT DISTINCT entry_date FROM sales WHERE user_id = ? ORDER BY entry_date DESC`,
      [req.user.id]
    ).map((r) => r.entry_date);

    const streak = calculateStreak(allUserDates);

    return res.json({
      entries,
      streak,
      count: entries.length,
    });
  } catch (err) {
    console.error('Error fetching sales entries:', err);
    return res.status(500).json({ error: 'Unable to retrieve sales records.' });
  }
});

// ── POST /api/sales ────────────────────────────────────────────
// Create or update (upsert) daily sales and expense entry
router.post('/', (req, res) => {
  try {
    const { entry_date, sales_amount, expense_amount = 0, expense_category, note } = req.body;

    const todayStr = getTodayStr();
    const targetDate = entry_date && /^\d{4}-\d{2}-\d{2}$/.test(entry_date)
      ? entry_date
      : todayStr;

    const numSales = parseFloat(sales_amount) || 0;
    const numExpense = parseFloat(expense_amount) || 0;

    if (numSales < 0 || numExpense < 0) {
      return res.status(400).json({ error: 'Sales and expense amounts cannot be negative.' });
    }

    let cleanCategory = expense_category || null;
    if (cleanCategory && !VALID_EXPENSE_CATEGORIES.includes(cleanCategory)) {
      cleanCategory = 'other';
    }

    // Upsert (one entry per user per date)
    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, entry_date) DO UPDATE SET
         sales_amount = excluded.sales_amount,
         expense_amount = excluded.expense_amount,
         expense_category = excluded.expense_category,
         note = excluded.note`,
      [
        req.user.id,
        targetDate,
        Math.round(numSales * 100) / 100,
        Math.round(numExpense * 100) / 100,
        cleanCategory,
        note ? note.trim() : null,
      ]
    );

    const savedEntry = queryOne(
      `SELECT * FROM sales WHERE user_id = ? AND entry_date = ?`,
      [req.user.id, targetDate]
    );

    const profit = Math.round((savedEntry.sales_amount - savedEntry.expense_amount) * 100) / 100;

    return res.status(200).json({
      message: 'Daily sales record saved!',
      entry: {
        ...savedEntry,
        profit,
      },
    });
  } catch (err) {
    console.error('Error saving sales record:', err);
    return res.status(500).json({ error: err.message || 'Unable to save sales record.' });
  }
});

// ── PUT /api/sales/:id ─────────────────────────────────────────
router.put('/:id', (req, res) => {
  try {
    const existing = queryOne(
      `SELECT * FROM sales WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!existing) {
      return res.status(404).json({ error: 'Sales record not found.' });
    }

    const { sales_amount, expense_amount, expense_category, note } = req.body;

    const numSales = sales_amount !== undefined ? (parseFloat(sales_amount) || 0) : existing.sales_amount;
    const numExpense = expense_amount !== undefined ? (parseFloat(expense_amount) || 0) : existing.expense_amount;

    if (numSales < 0 || numExpense < 0) {
      return res.status(400).json({ error: 'Sales and expense amounts cannot be negative.' });
    }

    let category = expense_category !== undefined ? expense_category : existing.expense_category;
    if (category && !VALID_EXPENSE_CATEGORIES.includes(category)) {
      category = 'other';
    }

    run(
      `UPDATE sales SET
        sales_amount = ?,
        expense_amount = ?,
        expense_category = ?,
        note = ?
      WHERE id = ?`,
      [
        Math.round(numSales * 100) / 100,
        Math.round(numExpense * 100) / 100,
        category,
        note !== undefined ? (note ? note.trim() : null) : existing.note,
        existing.id,
      ]
    );

    const updated = queryOne(`SELECT * FROM sales WHERE id = ?`, [existing.id]);
    return res.json({
      message: 'Sales entry updated!',
      entry: {
        ...updated,
        profit: Math.round((updated.sales_amount - updated.expense_amount) * 100) / 100,
      },
    });
  } catch (err) {
    console.error('Error updating sales entry:', err);
    return res.status(500).json({ error: 'Unable to update sales record.' });
  }
});

// ── DELETE /api/sales/:id ──────────────────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const existing = queryOne(
      `SELECT * FROM sales WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!existing) {
      return res.status(404).json({ error: 'Sales record not found.' });
    }

    run(`DELETE FROM sales WHERE id = ?`, [existing.id]);
    return res.json({ message: 'Sales record deleted.' });
  } catch (err) {
    console.error('Error deleting sales entry:', err);
    return res.status(500).json({ error: 'Unable to delete sales record.' });
  }
});

module.exports = router;
