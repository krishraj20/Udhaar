import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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

const categoryIds = ['stock', 'transport', 'rent', 'wages', 'other'];

export default function AddSaleModal({ isOpen, onClose, onSaved }) {
  const { token } = useAuth();
  const { t } = useLanguage();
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
      setError(t('sales_err_valid'));
      return;
    }
    if (numExpense < 0) {
      setError(t('sales_err_neg'));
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
        throw new Error(data.error || t('common_unable_connect'));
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
      title={t('sale_modal_title')}
      subtitle={t('sale_modal_sub')}
      size="lg"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('sales_entry_date')}
          type="date"
          required
          value={entryDate}
          onChange={(e) => setEntryDate(e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={t('sales_total_daily')}
            type="number"
            step="0.01"
            min="0"
            required
            value={salesAmount}
            onChange={(e) => setSalesAmount(e.target.value)}
            placeholder="0.00"
            hint={t('sale_sales_hint')}
            className="tabular-nums font-semibold"
          />
          <Input
            label={t('sales_daily_expenses')}
            type="number"
            step="0.01"
            min="0"
            value={expenseAmount}
            onChange={(e) => setExpenseAmount(e.target.value)}
            placeholder="0.00"
            hint={t('sale_exp_hint')}
            className="tabular-nums"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-navy mb-2">
            {t('sale_category')}
          </label>
          <div className="flex flex-wrap gap-2">
            {categoryIds.map((catId) => (
              <button
                key={catId}
                type="button"
                onClick={() => setExpenseCategory(catId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  expenseCategory === catId
                    ? 'bg-[var(--cb-pill)] border-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                    : 'bg-[var(--cb-surface)] border-[var(--cb-line)] text-muted hover:text-navy'
                }`}
              >
                {t(`cat_${catId}`)}
              </button>
            ))}
          </div>
        </div>

        <Input
          label={t('sales_note_optional')}
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('sales_note_placeholder')}
        />

        <div className="p-3.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] flex items-center justify-between">
          <span className="text-sm text-muted font-medium">{t('sale_est_profit')}</span>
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
            {t('common_cancel')}
          </Button>
          <Button variant="primary" size="md" type="submit" disabled={submitting}>
            {submitting ? t('sales_saving_entry') : t('sales_save_entry')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
