import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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

const categoryIds = ['stock', 'transport', 'rent', 'wages', 'other'];

export default function Sales() {
  const { token } = useAuth();
  const { t } = useLanguage();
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

  const [entryDate, setEntryDate] = useState(todayStr);
  const [salesAmount, setSalesAmount] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('stock');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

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
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoading(false);
    }
  }, [token, t]);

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
      if (!res.ok) throw new Error(data.error || t('common_unable_connect'));

      setSuccessMessage(
        t('sales_saved_msg', {
          date: entryDate,
          profit: data.entry?.profit?.toLocaleString('en-IN') || '0',
        })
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
      setError(t('sales_err_inline'));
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
      if (!res.ok) throw new Error(data.error || t('common_unable_connect'));

      setInlineEditId(null);
      setSuccessMessage(t('sales_updated_msg', { date: inlineDraft.entry_date }));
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
      if (!res.ok) throw new Error(t('common_unable_connect'));
      setDeletingSaleId(null);
      await fetchData();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'sale-deleted' } }));
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
      setDeletingSaleId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const getCategoryLabel = (catId) => (catId ? t(`cat_${catId}`) || catId : '—');

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title={t('sales_title')}
        subtitle={t('sales_subtitle')}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-section-title text-navy">{t('sales_quick_title')}</h2>
            <p className="text-xs text-muted mt-0.5">
              {t('sales_quick_sub')}
            </p>
          </div>
          {entryDate === todayStr && <InfoChip color="green">{t('sales_today_register')}</InfoChip>}
        </div>

        {successMessage && (
          <div className="mb-4 p-3 rounded-lg bg-[var(--cb-up-soft)] border border-green/20 text-green text-sm font-medium">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={t('sales_entry_date')}
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
            <Input
              label={t('sales_total_daily')}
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
              label={t('sales_daily_expenses')}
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
                {t('sales_expense_category')}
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
          </div>

          <div className="p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-muted block">{t('sales_net_profit_day')}</span>
              <span
                className={`text-xl font-semibold tabular-nums ${
                  liveProfit >= 0 ? 'text-green' : 'text-red'
                }`}
              >
                ₹{liveProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <Button variant="primary" size="md" type="submit" disabled={submitting}>
              {submitting ? t('sales_saving_entry') : t('sales_save_entry')}
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t('sales_today')}
          value={`₹${(todaySummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={t('sales_stat_sales_exp', {
            sales: (todaySummary?.sales_total || 0).toLocaleString('en-IN'),
            exp: (todaySummary?.expense_total || 0).toLocaleString('en-IN'),
          })}
        />
        <StatCard
          label={t('sales_this_week')}
          value={`₹${(weekSummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={t('sales_stat_avg_day', {
            avg: Math.round(weekSummary?.average_daily_profit || 0).toLocaleString('en-IN'),
            count: weekSummary?.entries_count || 0,
          })}
        />
        <StatCard
          label={t('sales_this_month')}
          value={`₹${(monthSummary?.profit_total || 0).toLocaleString('en-IN')}`}
          sub={t('sales_stat_sales_exp', {
            sales: (monthSummary?.sales_total || 0).toLocaleString('en-IN'),
            exp: (monthSummary?.expense_total || 0).toLocaleString('en-IN'),
          })}
        />
        <StatCard
          label={t('sales_streak')}
          value={`${streak} ${streak === 1 ? t('common_day') : t('common_days')}`}
          sub={streak > 0 ? t('sales_streak_active') : t('sales_streak_empty')}
        />
      </div>

      <Card className="!p-0 overflow-hidden">
        <div className="p-5 border-b border-[var(--cb-line)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-section-title text-navy">{t('sales_entries_title')}</h2>
            <p className="text-xs text-muted mt-0.5">
              {t('sales_entries_sub')}
            </p>
          </div>
          <InfoChip color="muted">{t('sales_entries_count', { count: entries.length })}</InfoChip>
        </div>

        {loading && entries.length === 0 ? (
          <div className="p-5">
            <LoadingSkeleton variant="table" count={1} />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title={t('sales_empty_title')}
            message={t('sales_empty_msg')}
          />
        ) : (
          <div className="cb-scroll overflow-x-auto max-h-[540px]">
            <table className="w-full text-[13.5px] border-collapse">
              <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_date')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_sales')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_expenses')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_category')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_profit')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_notes')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('sales_col_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)]">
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
                      <tr
                        key={item.id}
                        style={{ background: 'color-mix(in srgb, var(--cb-primary-soft) 50%, transparent)' }}
                      >
                        <td className="py-2.5 px-4 font-medium text-navy whitespace-nowrap tabular-nums">
                          {item.entry_date}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label={t('sales_col_sales')}
                            value={inlineDraft.sales_amount}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, sales_amount: e.target.value }))
                            }
                            className="cb-input w-24 h-8 px-2 text-right text-sm tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            aria-label={t('sales_col_expenses')}
                            value={inlineDraft.expense_amount}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, expense_amount: e.target.value }))
                            }
                            className="cb-input w-24 h-8 px-2 text-right text-sm tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            aria-label={t('sales_col_category')}
                            value={inlineDraft.expense_category}
                            onChange={(e) =>
                              setInlineDraft((d) => ({ ...d, expense_category: e.target.value }))
                            }
                            className="cb-input h-8 px-2 text-xs"
                          >
                            {categoryIds.map((catId) => (
                              <option key={catId} value={catId}>
                                {t(`cat_${catId}`)}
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
                            aria-label={t('sales_col_notes')}
                            value={inlineDraft.note}
                            onChange={(e) => setInlineDraft((d) => ({ ...d, note: e.target.value }))}
                            placeholder={t('common_optional_note')}
                            className="cb-input h-8 min-w-[120px] px-2 text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            disabled={inlineSaving}
                            onClick={saveInlineEdit}
                            className="font-bold text-xs disabled:opacity-50"
                            style={{ color: 'var(--cb-primary-ink)' }}
                          >
                            {inlineSaving ? t('common_saving') : t('common_save')}
                          </button>
                          <button
                            type="button"
                            disabled={inlineSaving}
                            onClick={cancelInlineEdit}
                            className="text-muted hover:text-navy font-medium text-xs"
                          >
                            {t('common_cancel')}
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={item.id} className="cb-row">
                      <td className="py-3 px-4 font-medium text-navy whitespace-nowrap tabular-nums">
                        {item.entry_date}
                        {item.entry_date === todayStr && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-tint text-indigo text-[10px] font-semibold">
                            {t('common_today')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-navy tabular-nums">
                        ₹{item.sales_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right text-muted tabular-nums">
                        ₹{item.expense_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-muted">
                        {getCategoryLabel(item.expense_category)}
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
                          {t('common_edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSaleId(item.id)}
                          className="text-red hover:underline font-medium text-xs transition-colors"
                        >
                          {t('common_delete')}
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
        title={t('sales_del_title')}
        message={t('sales_del_msg')}
        confirmLabel={t('sales_del_confirm')}
        loading={isDeleting}
        onConfirm={confirmDeleteSale}
        onCancel={() => setDeletingSaleId(null)}
      />
    </div>
  );
}
