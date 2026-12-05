import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from './Card';
import Button from './Button';
import InfoChip from './InfoChip';
import EmptyState from './EmptyState';
import ConfirmModal from './ConfirmModal';
import LoadingSkeleton from './LoadingSkeleton';
import RecordPaymentModal from './RecordPaymentModal';
import PaidStampToast from './PaidStampToast';

/**
 * Shared Payment History + Filter + Record + Delete panel.
 * Can operate across all loans (Loans -> "All payments" tab) or scoped to a single loan (LoanDetail -> "Payments" tab).
 */
export default function PaymentsHistoryPanel({
  loanId = '',
  loanClosed = false,
  onPaymentsChanged,
}) {
  const { token } = useAuth();
  const isScoped = Boolean(loanId);

  const [payments, setPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [totals, setTotals] = useState({ count: 0, total_amount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedLoanId, setSelectedLoanId] = useState(loanId ? String(loanId) : '');
  const [selectedMode, setSelectedMode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals & Toasts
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
      if (!res.ok) throw new Error('Failed to load payments history');

      const data = await res.json();
      setPayments(data.payments || []);
      setTotals(data.totals || { count: 0, total_amount: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, isScoped, loanId, selectedLoanId, selectedMode, startDate, endDate]);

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
      if (!res.ok) throw new Error('Failed to delete payment');
      setDeletingPaymentId(null);
      await fetchPayments();
      onPaymentsChanged?.();
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'payment-deleted' } }));
    } catch (err) {
      setError(err.message || 'Error deleting payment.');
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

  return (
    <div className="space-y-5">
      {/* Top summary & optional contextual record payment button when scoped */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <InfoChip color="green">
            ₹{(totals.total_amount || 0).toLocaleString('en-IN')} Total Repaid
          </InfoChip>
          <InfoChip color="muted">
            {totals.count} {totals.count === 1 ? 'Receipt' : 'Receipts'}
          </InfoChip>
          {!isScoped && selectedLoanId && (
            <InfoChip color="indigo">Filtered by Loan #{selectedLoanId}</InfoChip>
          )}
        </div>

        {isScoped && !loanClosed && (
          <Button variant="primary" size="sm" onClick={() => setShowPayModal(true)}>
            Record payment
          </Button>
        )}
      </div>

      {/* Filters Card */}
      <Card className="!p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Filter Payment History
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs text-red font-medium hover:underline"
            >
              Clear All Filters
            </button>
          )}
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isScoped ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-3 text-sm`}>
          {!isScoped && (
            <div>
              <label htmlFor="pay-filter-loan" className="block text-xs font-medium text-muted mb-1">
                Filter by Loan
              </label>
              <select
                id="pay-filter-loan"
                value={selectedLoanId}
                onChange={(e) => setSelectedLoanId(e.target.value)}
                className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
              >
                <option value="">All Loans ({loans.length})</option>
                {loans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="pay-filter-mode" className="block text-xs font-medium text-muted mb-1">
              Payment Mode
            </label>
            <select
              id="pay-filter-mode"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
            >
              <option value="">All Modes</option>
              <option value="UPI">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="pay-filter-start" className="block text-xs font-medium text-muted mb-1">
              From Date
            </label>
            <input
              id="pay-filter-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pay-filter-end" className="block text-xs font-medium text-muted mb-1">
              To Date
            </label>
            <input
              id="pay-filter-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {loading && <LoadingSkeleton variant="table" count={1} />}

      {error && (
        <div className="p-4 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      {!loading && !error && payments.length === 0 && (
        <Card>
          <EmptyState
            title={hasFilters ? 'No payments match your filters' : 'No repayments recorded yet'}
            message={
              hasFilters
                ? 'Try resetting your mode, loan, or date range filters.'
                : 'Record an installment payment to track receipts and reduce your balance.'
            }
            actionLabel={hasFilters ? 'Reset Filters' : !loanClosed ? 'Record payment' : undefined}
            onAction={hasFilters ? handleClearFilters : !loanClosed ? () => setShowPayModal(true) : undefined}
          />
        </Card>
      )}

      {!loading && payments.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-surface border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Date</th>
                  {!isScoped && (
                    <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Lender / Loan</th>
                  )}
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Amount Paid</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Mode</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Reference #</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Notes</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface transition-colors">
                    <td className="py-3 px-4 text-navy tabular-nums whitespace-nowrap">{p.payment_date}</td>
                    {!isScoped && (
                      <td className="py-3 px-4">
                        <strong className="font-medium text-navy block">{p.lender_name}</strong>
                        <span className="text-xs text-muted uppercase">{p.lender_type}</span>
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-semibold text-green tabular-nums whitespace-nowrap">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <InfoChip color="muted" className="uppercase">{p.mode}</InfoChip>
                    </td>
                    <td className="py-3 px-4 text-muted whitespace-nowrap">{p.reference_no || '—'}</td>
                    <td className="py-3 px-4 text-muted max-w-xs truncate">{p.note || '—'}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDeletingPaymentId(p.id)}
                        className="text-red hover:underline font-medium text-xs"
                      >
                        Delete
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
        title="Delete Repayment Record?"
        message="Deleting this payment will automatically unroll any applied installments and recalculate the remaining loan balance."
        confirmLabel="Delete Payment"
        loading={isDeleting}
        onConfirm={confirmDeletePayment}
        onCancel={() => setDeletingPaymentId(null)}
      />
    </div>
  );
}
