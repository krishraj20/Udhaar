import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSkeleton from '../components/LoadingSkeleton';

function getLocalTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function Sales() {
  const { token } = useAuth();
  const todayStr = getLocalTodayStr();

  const [entries, setEntries] = useState([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingSaleId, setDeletingSaleId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Summary states for Today, Week, Month
  const [todaySummary, setTodaySummary] = useState(null);
  const [weekSummary, setWeekSummary] = useState(null);
  const [monthSummary, setMonthSummary] = useState(null);

  // Quick Entry Form state
  const [entryDate, setEntryDate] = useState(todayStr);
  const [salesAmount, setSalesAmount] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('stock');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  const categories = [
    { id: 'stock', label: 'Stock / Goods', icon: '📦' },
    { id: 'transport', label: 'Transport / Fuel', icon: '🚚' },
    { id: 'rent', label: 'Stall Rent / Electricity', icon: '🏪' },
    { id: 'wages', label: 'Helper Wages', icon: '🤝' },
    { id: 'other', label: 'Other Expenses', icon: '📝' },
  ];

  // Fetch entries and summaries
  const fetchData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError('');

      // 1. Fetch sales list
      const listRes = await fetch('/api/sales', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const listData = await listRes.json();
      setEntries(listData.entries || []);
      setStreak(listData.streak || 0);

      // 2. Fetch daily, weekly, monthly summaries
      const [dRes, wRes, mRes] = await Promise.all([
        fetch('/api/sales/summary?period=daily', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/sales/summary?period=weekly', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/sales/summary?period=monthly', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const [dData, wData, mData] = await Promise.all([dRes.json(), wRes.json(), mRes.json()]);
      setTodaySummary(dData);
      setWeekSummary(wData);
      setMonthSummary(mData);
    } catch (err) {
      setError(err.message || 'Failed to load sales data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Live profit calculation for quick-entry card
  const liveProfit = useMemo(() => {
    const s = parseFloat(salesAmount) || 0;
    const e = parseFloat(expenseAmount) || 0;
    return Math.round((s - e) * 100) / 100;
  }, [salesAmount, expenseAmount]);

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setError('');

    const numSales = parseFloat(salesAmount);
    const numExpense = parseFloat(expenseAmount) || 0;

    if (isNaN(numSales) || numSales < 0) {
      setError('Please enter a valid sales amount.');
      return;
    }

    if (numExpense < 0) {
      setError('Expense amount cannot be negative.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entry_date: entryDate,
          sales_amount: numSales,
          expense_amount: numExpense,
          expense_category: numExpense > 0 ? expenseCategory : null,
          note: note.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save entry.');
      }

      setSuccessMessage(`Entry for ${entryDate} recorded successfully! (Net Profit: ₹${data.entry?.profit?.toLocaleString('en-IN')})`);
      setEditingId(null);
      setSalesAmount('');
      setExpenseAmount('');
      setNote('');
      setEntryDate(todayStr);

      fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (entry) => {
    setEditingId(entry.id);
    setEntryDate(entry.entry_date);
    setSalesAmount(String(entry.sales_amount));
    setExpenseAmount(String(entry.expense_amount));
    setExpenseCategory(entry.expense_category || 'stock');
    setNote(entry.note || '');
    setSuccessMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDeleteSale = async () => {
    if (!deletingSaleId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/sales/${deletingSaleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to delete sales record');
      setDeletingSaleId(null);
      fetchData();
    } catch (err) {
      alert(err.message || 'Error deleting sales entry.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Page Header & Streak Pill ───────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Daily Cashbook"
          subtitle="Record everyday sales and expenses to monitor your stall’s cashflow."
          className="!mb-0"
        />

        {/* ── Consecutive Entry Streak Pill ──────────────────── */}
        <div className="flex items-center gap-2">
          <div
            className={`px-4 py-2 rounded-full border-2 border-ink shadow-sticker flex items-center gap-2 select-none font-heading font-extrabold text-xs uppercase tracking-wider ${
              streak > 0 ? 'bg-mustard text-ink' : 'bg-bg text-ink/70'
            }`}
          >
            <span className="text-base">{streak > 0 ? '🔥' : '🌱'}</span>
            <span>{streak} Day {streak === 1 ? 'Streak' : 'Streak'}</span>
            {streak === 0 && <span className="text-[10px] lowercase text-ink/60">(record today to start)</span>}
          </div>
        </div>
      </div>

      {/* ── InfoChips for Today, Week, Month ─────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Today Summary */}
        <div className="p-4 bg-white rounded-2xl border-2 border-ink shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-ink/60">
              Today's Net Cash
            </span>
            <InfoChip color="sage">Today</InfoChip>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`font-heading text-2xl font-black ${
                (todaySummary?.profit_total || 0) >= 0 ? 'text-ink' : 'text-danger'
              }`}
            >
              ₹{(todaySummary?.profit_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-ink/50">profit</span>
          </div>
          <div className="flex items-center justify-between text-xs text-ink/60 mt-2 pt-2 border-t border-ink/10">
            <span>Sales: ₹{(todaySummary?.sales_total || 0).toLocaleString('en-IN')}</span>
            <span>Expenses: ₹{(todaySummary?.expense_total || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* This Week Summary */}
        <div className="p-4 bg-white rounded-2xl border-2 border-ink shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-ink/60">
              This Week (7 Days)
            </span>
            <InfoChip color="mustard">Weekly</InfoChip>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`font-heading text-2xl font-black ${
                (weekSummary?.profit_total || 0) >= 0 ? 'text-ink' : 'text-danger'
              }`}
            >
              ₹{(weekSummary?.profit_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-ink/50">net</span>
          </div>
          <div className="flex items-center justify-between text-xs text-ink/60 mt-2 pt-2 border-t border-ink/10">
            <span>Avg: ₹{(weekSummary?.average_daily_profit || 0).toLocaleString('en-IN')}/day</span>
            <span>{weekSummary?.entries_count || 0} entries</span>
          </div>
        </div>

        {/* This Month Summary */}
        <div className="p-4 bg-white rounded-2xl border-2 border-ink shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-ink/60">
              This Month
            </span>
            <InfoChip color="ink">Monthly</InfoChip>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`font-heading text-2xl font-black ${
                (monthSummary?.profit_total || 0) >= 0 ? 'text-ink' : 'text-danger'
              }`}
            >
              ₹{(monthSummary?.profit_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-ink/50">profit</span>
          </div>
          <div className="flex items-center justify-between text-xs text-ink/60 mt-2 pt-2 border-t border-ink/10">
            <span>Sales: ₹{(monthSummary?.sales_total || 0).toLocaleString('en-IN')}</span>
            <span>Exp: ₹{(monthSummary?.expense_total || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* ── LARGE QUICK-ENTRY STAMP CARD (One-Handed Mobile Ergonomics) ─ */}
      <StampCard className="!p-6 sm:!p-8 shadow-card border-2">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink">
              {editingId ? 'Edit Daily Entry' : 'Quick Sales & Expense Entry'}
            </h2>
            <p className="text-xs text-ink/60 font-body">
              One entry per date. Re-saving automatically updates that day’s ledger.
            </p>
          </div>
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setSalesAmount('');
                setExpenseAmount('');
                setNote('');
                setEntryDate(todayStr);
              }}
              className="text-xs text-danger font-bold hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {successMessage && (
          <div className="mb-5 p-3.5 rounded-xl bg-sage-soft border border-sage text-ink text-sm font-semibold flex items-center gap-2">
            <span>✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSaveEntry} className="space-y-5 font-body">
          {/* Date Picker Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-auto">
              <label className="block text-[11px] font-heading font-bold uppercase tracking-wider text-ink/60 mb-1">
                Entry Date
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full sm:w-48 px-3.5 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink text-sm font-medium focus:border-sage"
              />
            </div>
            {entryDate === todayStr && (
              <span className="text-xs font-bold text-sage block sm:mt-5">
                ● Today’s Register
              </span>
            )}
          </div>

          {/* Big Ergonomic Sales and Expense Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Sales Input */}
            <div className="p-4 bg-bg rounded-2xl border-2 border-ink/20 focus-within:border-sage transition-all">
              <label className="block text-xs font-heading font-extrabold uppercase tracking-wider text-ink mb-1">
                💰 Total Daily Sales (₹) <span className="text-danger">*</span>
              </label>
              <div className="flex items-center">
                <span className="text-2xl font-bold text-ink/40 mr-2">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={salesAmount}
                  onChange={(e) => setSalesAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent text-2xl sm:text-3xl font-heading font-black text-ink placeholder:text-ink/20 focus:outline-none"
                />
              </div>
              <span className="text-[11px] text-ink/50 mt-1 block">
                Cash + UPI + receipts collected today
              </span>
            </div>

            {/* Expenses Input */}
            <div className="p-4 bg-bg rounded-2xl border-2 border-ink/20 focus-within:border-mustard transition-all">
              <label className="block text-xs font-heading font-extrabold uppercase tracking-wider text-ink mb-1">
                💸 Daily Expenses (₹)
              </label>
              <div className="flex items-center">
                <span className="text-2xl font-bold text-ink/40 mr-2">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent text-2xl sm:text-3xl font-heading font-black text-ink placeholder:text-ink/20 focus:outline-none"
                />
              </div>
              <span className="text-[11px] text-ink/50 mt-1 block">
                Stock restocking, transport, daily rent
              </span>
            </div>
          </div>

          {/* Expense Category Select Chips */}
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-ink mb-2">
              Expense Category (if expenses incurred)
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setExpenseCategory(c.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-body font-semibold transition-all flex items-center gap-1.5 border ${
                    expenseCategory === c.id
                      ? 'bg-sage text-ink border-ink shadow-sm'
                      : 'bg-bg text-ink/70 border-ink/20 hover:border-ink'
                  }`}
                >
                  <span>{c.icon}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Note Input */}
          <div>
            <label className="block text-xs font-heading font-bold uppercase tracking-wider text-ink mb-1">
              Note / Vendor Log (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Festival crowd rush, wholesale market purchase"
              className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink text-sm font-medium focus:border-sage"
            />
          </div>

          {/* Computed Net Day Profit Preview Bar */}
          <div className="p-4 bg-white rounded-xl border border-ink/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 block">
                Net Profit For This Day
              </span>
              <span
                className={`font-heading text-xl sm:text-2xl font-black ${
                  liveProfit >= 0 ? 'text-ink' : 'text-danger'
                }`}
              >
                ₹{liveProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {submitting ? 'Saving Ledger…' : (editingId ? 'Update Day Entry →' : 'Save Daily Entry →')}
            </Button>
          </div>
        </form>
      </StampCard>

      {/* ── RECENT ENTRIES TABLE (Un-rotated per design rules) ─ */}
      <div className="bg-white rounded-2xl border-2 border-ink shadow-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-ink/20 bg-bg/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base sm:text-lg font-bold text-ink">
              Recent Sales & Expense Records
            </h2>
            <p className="text-xs text-ink/60 font-body">
              Net profit is in ink for positive gains and danger terracotta for loss days.
            </p>
          </div>
          <InfoChip color="ink">
            {entries.length} Entries Recorded
          </InfoChip>
        </div>

        {loading ? (
          <div className="p-4">
            <LoadingSkeleton variant="table" count={5} />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            icon="🛒"
            title="No daily entries yet"
            message="Use the quick entry card above to record your first daily sales and expenses."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body border-collapse">
              <thead>
                <tr className="border-b border-ink/20 bg-sage-soft/30 font-heading text-[11px] uppercase tracking-wider text-ink">
                  <th className="py-3.5 px-4 font-bold">Date</th>
                  <th className="py-3.5 px-4 font-bold">Sales (₹)</th>
                  <th className="py-3.5 px-4 font-bold">Expenses (₹)</th>
                  <th className="py-3.5 px-4 font-bold">Category</th>
                  <th className="py-3.5 px-4 font-bold">Net Profit (₹)</th>
                  <th className="py-3.5 px-4 font-bold">Notes</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {entries.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-sage-soft/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-ink whitespace-nowrap">
                      {item.entry_date}
                      {item.entry_date === todayStr && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] bg-sage-soft text-ink font-bold">
                          TODAY
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-heading font-bold text-ink">
                      ₹{item.sales_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-ink/70">
                      ₹{item.expense_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 uppercase text-[10px] font-bold text-ink/60">
                      {item.expense_category || '—'}
                    </td>
                    {/* Profit: ink if positive, danger if negative */}
                    <td className="py-3 px-4">
                      <span
                        className={`font-heading font-black text-sm ${
                          item.profit >= 0 ? 'text-ink' : 'text-danger'
                        }`}
                      >
                        {item.profit >= 0 ? '+' : ''}₹{item.profit?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-ink/60 max-w-xs truncate">
                      {item.note || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleEdit(item)}
                        className="text-sage font-bold hover:underline mr-3 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeletingSaleId(item.id)}
                        className="text-danger font-bold hover:underline text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Delete Confirmation Dialog ────────────────────────── */}
      <ConfirmModal
        isOpen={!!deletingSaleId}
        title="Delete Daily Sales Entry?"
        message="Are you sure you want to delete this sales & expense record? Your streaks and daily profit history will be recalculated."
        confirmLabel="Delete Entry"
        loading={isDeleting}
        onConfirm={confirmDeleteSale}
        onCancel={() => setDeletingSaleId(null)}
      />
    </div>
  );
}
