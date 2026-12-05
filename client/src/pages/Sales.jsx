import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import Input from '../components/Input';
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

const categories = [
  { id: 'stock', label: 'Stock / Goods' },
  { id: 'transport', label: 'Transport / Fuel' },
  { id: 'rent', label: 'Stall Rent / Electricity' },
  { id: 'wages', label: 'Helper Wages' },
  { id: 'other', label: 'Other Expenses' },
];

export default function Sales() {
  const { token } = useAuth();
  const todayStr = getLocalTodayStr();
  const hasLoaded = useRef(false);

  const [entries, setEntries] = useState([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingSaleId, setDeletingSaleId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [todaySummary, setTodaySummary] = useState(null);
  const [weekSummary, setWeekSummary] = useState(null);
  const [monthSummary, setMonthSummary] = useState(null);

  // Top Quick-Entry Form state
  const [entryDate, setEntryDate] = useState(todayStr);
  const [salesAmount, setSalesAmount] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('stock');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Inline Table Row Edit state
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({
    entry_date: '',
    sales_amount: '',
    expense_amount: '',
    expense_category: 'stock',
    note: '',
  });
  const [inlineSaving, setInlineSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      if (!hasLoaded.current) setLoading(true);
      setError('');

      const listRes = await fetch('/api/sales', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const listData = await listRes.json();
      setEntries(listData.entries || []);
      setStreak(listData.streak || 0);

      const [dRes, wRes, mRes] = await Promise.all([
        fetch('/api/sales/summary?period=daily', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/sales/summary?period=weekly', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/sales/summary?period=monthly', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const [dData, wData, mData] = await Promise.all([dRes.json(), wRes.json(), mRes.json()]);
      setTodaySummary(dData);
      setWeekSummary(wData);
      setMonthSummary(mData);
      hasLoaded.current = true;
    } catch (err) {
      setError(err.message || 'Failed to load sales data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
    const onUpdated = () => fetchData();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchData]);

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
      if (!res.ok) throw new Error(data.error || 'Failed to save entry.');

      setSuccessMessage(
        `Entry for ${entryDate} saved (Net Profit: ₹${data.entry?.profit?.toLocaleString('en-IN')}).`
      );
      setSalesAmount('');
      setExpenseAmount('');
      setNote('');
      setEntryDate(todayStr);

      await fetchData();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'sale' } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startInlineEdit = (item) => {
    setInlineEditId(item.id);
    setInlineDraft({
      entry_date: item.entry_date,
      sales_amount: String(item.sales_amount ?? 0),
      expense_amount: String(item.expense_amount ?? 0),
      expense_category: item.expense_category || 'stock',
      note: item.note || '',
    });
    setError('');
    setSuccessMessage('');
  };

  const cancelInlineEdit = () => {
    setInlineEditId(null);
  };

  const saveInlineEdit = async () => {
    const numSales = parseFloat(inlineDraft.sales_amount);
    const numExpense = parseFloat(inlineDraft.expense_amount) || 0;

    if (isNaN(numSales) || numSales < 0 || numExpense < 0) {
      setError('Sales and expenses must be non-negative numbers.');
      return;
    }

    setInlineSaving(true);
    setError('');
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entry_date: inlineDraft.entry_date,
          sales_amount: numSales,
          expense_amount: numExpense,
          expense_category: numExpense > 0 ? inlineDraft.expense_category : null,
          note: inlineDraft.note.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update entry.');

      setInlineEditId(null);
      setSuccessMessage(`Updated entry for ${inlineDraft.entry_date}.`);
      await fetchData();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'sale' } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setInlineSaving(false);
    }
  };

  const confirmDeleteSale = async () => {
    if (!deletingSaleId) return;
    setIsDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/sales/${deletingSaleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete sales record');
      setDeletingSaleId(null);
      await fetchData();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'sale-deleted' } }));
    } catch (err) {
      setError(err.message || 'Error deleting sales entry.');
      setDeletingSaleId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title="Sales"
        subtitle="Record daily sales and expenses to track net profit and logging streaks."
      />

      {/* 1. Quick-Entry Form Card at the Top */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-section-title text-navy">Quick Sales & Expense Entry</h2>
            <p className="text-xs text-muted mt-0.5">
              One entry per date. Saving for an existing date updates that day's record automatically.
            </p>
          </div>
          {entryDate === todayStr && <InfoChip color="green">Today's Register</InfoChip>}
        </div>

        {successMessage && (
          <div className="mb-4 p-3 rounded-btn bg-green/10 border border-green/20 text-green text-sm font-medium">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Entry Date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
            <Input
              label="Total Daily Sales (₹)"
              type="number"
              step="0.01"
              min="0"
              required
              value={salesAmount}
              onChange={(e) => setSalesAmount(e.target.value)}
              placeholder="0.00"
              className="tabular-nums font-semibold"
            />
            <Input
              label="Daily Expenses (₹)"
              type="number"
              step="0.01"
              min="0"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              placeholder="0.00"
              className="tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-navy mb-2">
                Expense Category (if expenses &gt; ₹0)
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setExpenseCategory(c.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      expenseCategory === c.id
                        ? 'bg-indigo-tint text-indigo border-indigo/30'
                        : 'bg-white text-muted border-border hover:border-navy/30'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Note (optional)"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Wholesale market restock"
            />
          </div>

          <div className="p-4 bg-surface rounded-card border border-border flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-muted block">Net Profit For This Day</span>
              <span
                className={`text-xl font-semibold tabular-nums ${
                  liveProfit >= 0 ? 'text-green' : 'text-red'
                }`}
              >
                ₹{liveProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <Button variant="primary" size="md" type="submit" disabled={submitting}>
              {submitting ? 'Saving Entry…' : 'Save Daily Entry'}
            </Button>
          </div>
        </form>
      </Card>

      {/* 2. Summary StatCards: Today, This week, This month, Streak */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Today"
          value={`₹${(todaySummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={`Sales: ₹${(todaySummary?.sales_total || 0).toLocaleString('en-IN')} · Exp: ₹${(
            todaySummary?.expense_total || 0
          ).toLocaleString('en-IN')}`}
        />
        <StatCard
          label="This week"
          value={`₹${(weekSummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={`Avg ₹${Math.round(weekSummary?.average_daily_profit || 0).toLocaleString('en-IN')}/day · ${
            weekSummary?.entries_count || 0
          } entries`}
        />
        <StatCard
          label="This month"
          value={`₹${(monthSummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={`Sales: ₹${(monthSummary?.sales_total || 0).toLocaleString('en-IN')} · Exp: ₹${(
            monthSummary?.expense_total || 0
          ).toLocaleString('en-IN')}`}
        />
        <StatCard
          label="Streak"
          value={`${streak} Day${streak === 1 ? '' : 's'}`}
          sub={streak > 0 ? 'Consecutive logging streak' : 'Log today to start streak'}
        />
      </div>

      {/* 3. Entries Table with Inline Edit & Delete */}
      <Card className="!p-0 overflow-hidden">
        <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-section-title text-navy">Sales & Expense Entries</h2>
            <p className="text-xs text-muted mt-0.5">
              Click Edit to modify any day inline, or Delete to remove an entry.
            </p>
          </div>
          <InfoChip color="muted">{entries.length} Entries</InfoChip>
        </div>

        {loading && entries.length === 0 ? (
          <div className="p-5">
            <LoadingSkeleton variant="table" count={1} />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="No daily entries yet"
            message="Use the quick entry card above to record your first daily sales and expenses."
          />
        ) : (
          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-surface border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Date</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Sales (₹)</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Expenses (₹)</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Category</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Net Profit (₹)</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Notes</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((item) => {
                  const isEditing = inlineEditId === item.id;
                  const draftProfit = isEditing
                    ? Math.round(
                        ((parseFloat(inlineDraft.sales_amount) || 0) -
                          (parseFloat(inlineDraft.expense_amount) || 0)) *
                          100
                      ) / 100
                    : item.profit;

                  if (isEditing) {
                    return (
                      <tr key={item.id} className="bg-indigo-tint/40">
                        <td className="py-2.5 px-4 font-medium text-navy whitespace-nowrap tabular-nums">
                          {item.entry_date}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label="Edit sales amount"
                            value={inlineDraft.sales_amount}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, sales_amount: e.target.value }))
                            }
                            className="w-24 px-2 py-1 rounded-btn border border-border bg-white text-right text-sm tabular-nums focus:border-indigo focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label="Edit expense amount"
                            value={inlineDraft.expense_amount}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, expense_amount: e.target.value }))
                            }
                            className="w-24 px-2 py-1 rounded-btn border border-border bg-white text-right text-sm tabular-nums focus:border-indigo focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            aria-label="Edit expense category"
                            value={inlineDraft.expense_category}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, expense_category: e.target.value }))
                            }
                            className="px-2 py-1 rounded-btn border border-border bg-white text-xs text-navy focus:border-indigo focus:outline-none"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.id}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                          <span className={draftProfit >= 0 ? 'text-green' : 'text-red'}>
                            {draftProfit >= 0 ? '+' : ''}₹
                            {draftProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            aria-label="Edit note"
                            value={inlineDraft.note}
                            onChange={(e) => setInlineDraft((d) => ({ ...d, note: e.target.value }))}
                            placeholder="Optional note"
                            className="w-full min-w-[120px] px-2 py-1 rounded-btn border border-border bg-white text-xs text-navy focus:border-indigo focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            disabled={inlineSaving}
                            onClick={saveInlineEdit}
                            className="text-indigo hover:text-indigo-hover font-semibold text-xs disabled:opacity-50"
                          >
                            {inlineSaving ? 'Saving…' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={inlineSaving}
                            onClick={cancelInlineEdit}
                            className="text-muted hover:text-navy font-medium text-xs"
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={item.id} className="hover:bg-surface transition-colors">
                      <td className="py-3 px-4 font-medium text-navy whitespace-nowrap tabular-nums">
                        {item.entry_date}
                        {item.entry_date === todayStr && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-tint text-indigo text-[10px] font-semibold">
                            Today
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-navy tabular-nums">
                        ₹{item.sales_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right text-muted tabular-nums">
                        ₹{item.expense_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 uppercase text-xs font-medium text-muted">
                        {item.expense_category || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`font-semibold tabular-nums ${
                            item.profit >= 0 ? 'text-green' : 'text-red'
                          }`}
                        >
                          {item.profit >= 0 ? '+' : ''}₹
                          {item.profit?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted max-w-xs truncate">{item.note || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startInlineEdit(item)}
                          className="text-indigo hover:text-indigo-hover font-medium mr-3 text-xs transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSaleId(item.id)}
                          className="text-red hover:underline font-medium text-xs transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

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
