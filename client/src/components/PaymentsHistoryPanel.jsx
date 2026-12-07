import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Card from './Card';
import Button from './Button';
import Select from './Select';
import InfoChip from './InfoChip';
import EmptyState from './EmptyState';
import ConfirmModal from './ConfirmModal';
import LoadingSkeleton from './LoadingSkeleton';
import RecordPaymentModal from './RecordPaymentModal';
import PaidStampToast from './PaidStampToast';

export default function PaymentsHistoryPanel({
  loanId = '',
  loanClosed = false,
  onPaymentsChanged,
}) {
  const { token } = useAuth();
  const { t } = useLanguage();
  const isScoped = Boolean(loanId);

  const [payments, setPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [totals, setTotals] = useState({ count: 0, total_amount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLoanId, setSelectedLoanId] = useState(loanId ? String(loanId) : '');
  const [selectedMode, setSelectedMode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showPayModal, setShowPayModal] = useState(false);
  const [toastPayment, setToastPayment] = useState(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setSelectedLoanId(loanId ? String(loanId) : '');
  }, [loanId]);

  useEffect(() => {
    if (isScoped || !token) return;
    async function loadLoans() {
      try {
        const res = await fetch('/api/loans', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setLoans(data.loans || []);
      } catch (err) {
        console.error('Failed to load loans:', err);
      }
    }
    loadLoans();
  }, [token, isScoped]);

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      const effectiveLoanId = isScoped ? String(loanId) : selectedLoanId;
      if (effectiveLoanId) params.append('loan_id', effectiveLoanId);
      if (selectedMode) params.append('mode', selectedMode);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const url = `/api/payments${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(t('common_unable_connect'));

      const data = await res.json();
      setPayments(data.payments || []);
      setTotals(data.totals || { count: 0, total_amount: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, isScoped, loanId, selectedLoanId, selectedMode, startDate, endDate, t]);

  useEffect(() => {
    fetchPayments();
    const onUpdated = () => fetchPayments();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchPayments]);

  const confirmDeletePayment = async () => {
    if (!deletingPaymentId) return;
    setIsDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/payments/${deletingPaymentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(t('common_unable_connect'));
      setDeletingPaymentId(null);
      await fetchPayments();
      onPaymentsChanged?.();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'payment-deleted' } }));
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
      setDeletingPaymentId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    if (!isScoped) setSelectedLoanId('');
    setSelectedMode('');
    setStartDate('');
    setEndDate('');
  };

  const hasFilters = (!isScoped && selectedLoanId) || selectedMode || startDate || endDate;
  const getModeLabel = (mode) => t(`mode_${mode}`) || mode;
  const getLenderLabel = (type) => t(`lender_${type}`) || type;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <InfoChip color="green">
            {t('ph_total_repaid', { amount: (totals.total_amount || 0).toLocaleString('en-IN') })}
          </InfoChip>
          <InfoChip color="muted">
            {totals.count} {totals.count === 1 ? t('ph_receipt') : t('ph_receipts')}
          </InfoChip>
          {!isScoped && selectedLoanId && (
            <InfoChip color="indigo">{t('ph_filtered_loan', { id: selectedLoanId })}</InfoChip>
          )}
        </div>

        {isScoped && !loanClosed && (
          <Button variant="primary" size="sm" onClick={() => setShowPayModal(true)}>
            {t('ph_record_payment')}
          </Button>
        )}
      </div>

      <Card className="!p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            {t('ph_filter_title')}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs text-red font-medium hover:underline"
            >
              {t('ph_clear_filters')}
            </button>
          )}
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isScoped ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-3 text-sm`}>
          {!isScoped && (
            <div>
              <label htmlFor="pay-filter-loan" className="block text-xs font-semibold text-muted mb-1">
                {t('ph_filter_loan')}
              </label>
              <Select
                id="pay-filter-loan"
                value={selectedLoanId}
                onChange={(e) => setSelectedLoanId(e.target.value)}
                className="h-10 px-3 text-sm"
              >
                <option value="">{t('ph_all_loans', { count: loans.length })}</option>
                {loans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <label htmlFor="pay-filter-mode" className="block text-xs font-semibold text-muted mb-1">
              {t('ph_filter_mode')}
            </label>
            <Select
              id="pay-filter-mode"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="h-10 px-3 text-sm"
            >
              <option value="">{t('ph_all_modes')}</option>
              <option value="UPI">{t('mode_UPI')}</option>
              <option value="cash">{t('mode_cash')}</option>
              <option value="bank">{t('mode_bank')}</option>
              <option value="other">{t('mode_other')}</option>
            </Select>
          </div>

          <div>
            <label htmlFor="pay-filter-start" className="block text-xs font-semibold text-muted mb-1">
              {t('ph_from_date')}
            </label>
            <input
              id="pay-filter-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="cb-input h-10 px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pay-filter-end" className="block text-xs font-semibold text-muted mb-1">
              {t('ph_to_date')}
            </label>
            <input
              id="pay-filter-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="cb-input h-10 px-3 text-sm"
            />
          </div>
        </div>
      </Card>

      {loading && <LoadingSkeleton variant="table" count={1} />}

      {error && (
        <div className="p-4 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <Card>
          <EmptyState
            title={hasFilters ? t('ph_empty_filtered_title') : t('ph_empty_title')}
            message={hasFilters ? t('ph_empty_filtered_msg') : t('ph_empty_msg')}
            actionLabel={hasFilters ? t('ph_reset_filters') : !loanClosed ? t('ph_record_payment') : undefined}
            onAction={hasFilters ? handleClearFilters : !loanClosed ? () => setShowPayModal(true) : undefined}
          />
        </Card>
      )}

      {!loading && payments.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="cb-scroll overflow-x-auto max-h-[520px]">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_date')}</th>
                  {!isScoped && (
                    <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_lender')}</th>
                  )}
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_amount')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_mode')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_ref')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_notes')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)]">
                {payments.map((p) => (
                  <tr key={p.id} className="cb-row">
                    <td className="py-3 px-4 text-navy tabular-nums whitespace-nowrap">{p.payment_date}</td>
                    {!isScoped && (
                      <td className="py-3 px-4">
                        <strong className="font-medium text-navy block">{p.lender_name}</strong>
                        <span className="text-xs text-muted">{getLenderLabel(p.lender_type)}</span>
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-semibold text-green tabular-nums whitespace-nowrap">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <InfoChip color="muted">{getModeLabel(p.mode)}</InfoChip>
                    </td>
                    <td className="py-3 px-4 text-muted whitespace-nowrap">{p.reference_no || '-'}</td>
                    <td className="py-3 px-4 text-muted max-w-xs truncate">{p.note || '-'}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDeletingPaymentId(p.id)}
                        className="text-red hover:underline font-medium text-xs"
                      >
                        {t('common_delete')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <RecordPaymentModal
        isOpen={showPayModal}
        preselectedLoanId={loanId || undefined}
        onClose={() => setShowPayModal(false)}
        onPaymentSuccess={(data) => {
          setToastPayment(data);
          fetchPayments();
          onPaymentsChanged?.(data);
        }}
      />

      {toastPayment && (
        <PaidStampToast payment={toastPayment} onClose={() => setToastPayment(null)} />
      )}

      <ConfirmModal
        isOpen={!!deletingPaymentId}
        title={t('ph_del_title')}
        message={t('ph_del_msg')}
        confirmLabel={t('ph_del_confirm')}
        loading={isDeleting}
        onConfirm={confirmDeletePayment}
        onCancel={() => setDeletingPaymentId(null)}
      />
    </div>
  );
}
