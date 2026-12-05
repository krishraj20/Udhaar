import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';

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

export default function AddSaleModal({ isOpen, onClose, onSaved }) {
  const { token } = useAuth();
  const todayStr = getLocalTodayStr();

  const [entryDate, setEntryDate] = useState(todayStr);
  const [salesAmount, setSalesAmount] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('stock');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const liveProfit = useMemo(() => {
    const s = parseFloat(salesAmount) || 0;
    const e = parseFloat(expenseAmount) || 0;
    return Math.round((s - e) * 100) / 100;
  }, [salesAmount, expenseAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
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

      setSalesAmount('');
      setExpenseAmount('');
      setNote('');
      setEntryDate(todayStr);
      onSaved?.(data);
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'sale', data } }));
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Today's Sales"
      subtitle="Log total sales and expenses. Saving updates that date's ledger automatically."
      size="lg"
    >
      {error && (
        <div className="mb-4 p-3 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Entry Date"
          type="date"
          required
          value={entryDate}
          onChange={(e) => setEntryDate(e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Total Daily Sales (₹)"
            type="number"
            step="0.01"
            min="0"
            required
            value={salesAmount}
            onChange={(e) => setSalesAmount(e.target.value)}
            placeholder="0.00"
            hint="Cash + UPI + receipts collected"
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
            hint="Stock, transport, stall rent"
            className="tabular-nums"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-navy mb-2">
            Expense Category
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

        <div className="p-3.5 rounded-btn bg-surface border border-border flex items-center justify-between">
          <span className="text-sm text-muted font-medium">Estimated Net Profit</span>
          <span
            className={`text-lg font-semibold tabular-nums ${
              liveProfit >= 0 ? 'text-green' : 'text-red'
            }`}
          >
            ₹{liveProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <Button variant="secondary" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit" disabled={submitting}>
            {submitting ? 'Saving Entry…' : 'Save Daily Entry'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
