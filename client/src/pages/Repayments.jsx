import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Button from '../components/Button';
import Select from '../components/Select';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';
import RecordPaymentModal from '../components/RecordPaymentModal';
import PaidStampToast from '../components/PaidStampToast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Repayments() {
  const { token } = useAuth();
  const { t } = useLanguage();

  const [payments, setPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [totals, setTotals] = useState({ count: 0, total_amount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [selectedMode, setSelectedMode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [lastPaymentToast, setLastPaymentToast] = useState(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadLoans() {
      if (!token) return;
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
  }, [token]);

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (selectedLoanId) params.append('loan_id', selectedLoanId);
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
  }, [token, selectedLoanId, selectedMode, startDate, endDate, t]);

  useEffect(() => {
    fetchPayments();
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
      fetchPayments();
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
      setDeletingPaymentId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedLoanId('');
    setSelectedMode('');
    setStartDate('');
    setEndDate('');
  };

  const hasFilters = selectedLoanId || selectedMode || startDate || endDate;
  const getModeLabel = (mode) => t(`mode_${mode}`) || mode;
  const getLenderLabel = (type) => t(`lender_${type}`) || type;

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={t('rep_page_title')}
        subtitle={t('rep_page_sub')}
      >
        <Button variant="primary" size="md" onClick={() => setShowModal(true)}>
          {t('rep_plus_record')}
        </Button>
      </PageHeader>

      <div className="flex flex-wrap gap-2.5">
        <InfoChip color="green">
          {t('ph_total_repaid', { amount: totals.total_amount?.toLocaleString('en-IN') })}
        </InfoChip>
        <InfoChip color="muted">
          {totals.count} {totals.count === 1 ? t('rep_voucher') : t('rep_vouchers')}
        </InfoChip>
        {selectedLoanId && (
          <InfoChip color="indigo">{t('ph_filtered_loan', { id: selectedLoanId })}</InfoChip>
        )}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            {t('ph_filter_title')}
          </span>
          {hasFilters && (
            <button
              onClick={handleClearFilters}
              className="text-xs text-red font-medium hover:underline"
            >
              {t('ph_clear_filters')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div>
            <label htmlFor="filter-loan" className="block text-xs font-medium text-muted mb-1">
              {t('ph_filter_loan')}
            </label>
            <Select
              id="filter-loan"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="w-full px-3.5 h-10 text-sm"
            >
              <option value="">{t('ph_all_loans', { count: loans.length })}</option>
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="filter-mode" className="block text-xs font-medium text-muted mb-1">
              {t('ph_filter_mode')}
            </label>
            <Select
              id="filter-mode"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3.5 h-10 text-sm"
            >
              <option value="">{t('ph_all_modes')}</option>
              <option value="UPI">{t('mode_UPI')}</option>
              <option value="cash">{t('mode_cash')}</option>
              <option value="bank">{t('mode_bank')}</option>
              <option value="other">{t('mode_other')}</option>
            </Select>
          </div>

          <div>
            <label htmlFor="filter-start" className="block text-xs font-medium text-muted mb-1">
              {t('ph_from_date')}
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="cb-input w-full px-3.5 h-10 text-sm"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-xs font-medium text-muted mb-1">
              {t('ph_to_date')}
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="cb-input w-full px-3.5 h-10 text-sm"
            />
          </div>
        </div>
      </Card>

      {loading && <LoadingSkeleton variant="table" count={1} />}

      {error && (
        <div className="p-4 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-[var(--cb-down)] text-sm font-medium">
          {error}
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <Card>
          <EmptyState
            title={hasFilters ? t('ph_empty_filtered_title') : t('ph_empty_title')}
            message={hasFilters ? t('ph_empty_filtered_msg') : t('rep_empty_msg')}
            actionLabel={hasFilters ? t('ph_reset_filters') : t('rep_first_cta')}
            onAction={hasFilters ? handleClearFilters : () => setShowModal(true)}
          />
        </Card>
      )}

      {!loading && payments.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-section-title text-navy">{t('rep_ledger_title')}</h2>
              <p className="text-xs text-muted mt-0.5">
                {t('rep_showing_entries', { count: payments.length })}
              </p>
            </div>
            <InfoChip color="muted">
              {t('rep_total_chip', { amount: totals.total_amount?.toLocaleString('en-IN') })}
            </InfoChip>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-[var(--cb-surface-2)] border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_date')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_lender')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_amount')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_mode')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_ref')}</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_notes')}</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ph_col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className="cb-row">
                    <td className="py-3 px-4 text-navy tabular-nums">{p.payment_date}</td>
                    <td className="py-3 px-4">
                      <strong className="font-medium text-navy block">{p.lender_name}</strong>
                      <span className="text-xs text-muted">{getLenderLabel(p.lender_type)}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-navy tabular-nums">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      <InfoChip color="muted">{getModeLabel(p.mode)}</InfoChip>
                    </td>
                    <td className="py-3 px-4 text-muted">{p.reference_no || '-'}</td>
                    <td className="py-3 px-4 text-muted max-w-xs truncate">{p.note || '-'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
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
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onPaymentSuccess={(data) => {
          setLastPaymentToast(data);
          fetchPayments();
        }}
      />

      {lastPaymentToast && (
        <PaidStampToast payment={lastPaymentToast} onClose={() => setLastPaymentToast(null)} />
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
