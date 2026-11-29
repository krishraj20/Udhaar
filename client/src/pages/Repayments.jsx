import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';
import RecordPaymentModal from '../components/RecordPaymentModal';
import PaidStampToast from '../components/PaidStampToast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Repayments() {
  const { token } = useAuth();

  const [payments, setPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [totals, setTotals] = useState({ count: 0, total_amount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [selectedMode, setSelectedMode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals & Toasts
  const [showModal, setShowModal] = useState(false);
  const [lastPaymentToast, setLastPaymentToast] = useState(null);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch loans for filter dropdown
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

  // Fetch payments with active filters
  const fetchPayments = async () => {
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

      if (!res.ok) {
        throw new Error('Failed to load payments history');
      }

      const data = await res.json();
      setPayments(data.payments || []);
      setTotals(data.totals || { count: 0, total_amount: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [token, selectedLoanId, selectedMode, startDate, endDate]);

  const confirmDeletePayment = async () => {
    if (!deletingPaymentId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/payments/${deletingPaymentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('Failed to delete payment');
      }

      setDeletingPaymentId(null);
      fetchPayments();
    } catch (err) {
      alert(err.message || 'Error deleting payment.');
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

  return (
    <div className="space-y-8">
      {/* ── Page Header with Action Button ─────────────────── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Repayments"
          subtitle="Track payments against micro-loans, log vouchers, and monitor installment history."
          className="!mb-0"
        />
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowModal(true)}
          className="!text-xs shrink-0"
        >
          + Record Payment
        </Button>
      </div>

      {/* ── Summary Metrics Chips ───────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        <InfoChip color="sage">
          ₹{totals.total_amount?.toLocaleString('en-IN')} Total Repaid
        </InfoChip>
        <InfoChip color="ink">
          {totals.count} {totals.count === 1 ? 'Voucher' : 'Vouchers'} Logged
        </InfoChip>
        {selectedLoanId && (
          <InfoChip color="mustard">
            Filtered by Loan #{selectedLoanId}
          </InfoChip>
        )}
      </div>

      {/* ── Filter Bar ──────────────────────────────────────── */}
      <div className="p-4 bg-white rounded-2xl border-2 border-ink shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-heading font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
            <span>🔍</span> Filter Payment History
          </span>
          {hasFilters && (
            <button
              onClick={handleClearFilters}
              className="text-xs text-danger font-bold hover:underline"
            >
              Clear All Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-body text-xs">
          {/* Loan Filter */}
          <div>
            <label className="block text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 mb-1">
              Filter by Loan
            </label>
            <select
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage text-xs font-medium"
            >
              <option value="">All Loans ({loans.length})</option>
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          {/* Mode Filter */}
          <div>
            <label className="block text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 mb-1">
              Payment Mode
            </label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage text-xs font-medium"
            >
              <option value="">All Modes</option>
              <option value="UPI">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Date Range: From */}
          <div>
            <label className="block text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage text-xs font-medium"
            />
          </div>

          {/* Date Range: To */}
          <div>
            <label className="block text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage text-xs font-medium"
            />
          </div>
        </div>
      </div>

      {/* ── Loading State ───────────────────────────────────── */}
      {loading && (
        <div className="space-y-4">
          <LoadingSkeleton variant="table" count={5} />
        </div>
      )}

      {/* ── Error State ─────────────────────────────────────── */}
      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* ── Empty State ─────────────────────────────────────── */}
      {!loading && !error && payments.length === 0 && (
        <StampCard>
          <EmptyState
            icon="💰"
            title={hasFilters ? 'No payments match your filters' : 'No repayments recorded yet'}
            message={
              hasFilters
                ? 'Try resetting your loan, mode, or date range filters to view all entries.'
                : 'Log your first installment repayment. Funds will automatically apply to the oldest scheduled due dates.'
            }
            actionLabel={hasFilters ? 'Reset Filters' : '+ Record First Repayment'}
            onAction={hasFilters ? handleClearFilters : () => setShowModal(true)}
          />
        </StampCard>
      )}

      {/* ── Payment History Table (Un-rotated per design rules) ─ */}
      {!loading && payments.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-ink shadow-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-ink/20 bg-bg/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base sm:text-lg font-bold text-ink">
                Payment History Ledgers
              </h2>
              <p className="text-xs text-ink/60 font-body">
                Showing {payments.length} verified payment entries.
              </p>
            </div>
            <InfoChip color="ink">
              ₹{totals.total_amount?.toLocaleString('en-IN')} Total
            </InfoChip>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body border-collapse">
              <thead>
                <tr className="border-b border-ink/20 bg-sage-soft/30 font-heading text-[11px] uppercase tracking-wider text-ink">
                  <th className="py-3.5 px-4 font-bold">Date</th>
                  <th className="py-3.5 px-4 font-bold">Lender / Loan</th>
                  <th className="py-3.5 px-4 font-bold">Amount Paid</th>
                  <th className="py-3.5 px-4 font-bold">Mode</th>
                  <th className="py-3.5 px-4 font-bold">Reference #</th>
                  <th className="py-3.5 px-4 font-bold">Notes</th>
                  <th className="py-3.5 px-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {payments.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-sage-soft/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-ink">
                      {p.payment_date}
                    </td>
                    <td className="py-3 px-4">
                      <strong className="font-heading text-ink block">{p.lender_name}</strong>
                      <span className="text-[10px] text-ink/50 uppercase tracking-wider">{p.lender_type}</span>
                    </td>
                    <td className="py-3 px-4 font-heading font-extrabold text-ink text-sm">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-bg border border-ink/20 text-ink uppercase">
                        {p.mode === 'UPI' && '⚡ '}
                        {p.mode === 'cash' && '💵 '}
                        {p.mode === 'bank' && '🏦 '}
                        {p.mode}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-ink/70">
                      {p.reference_no || '—'}
                    </td>
                    <td className="py-3 px-4 text-ink/70 max-w-xs truncate">
                      {p.note || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setDeletingPaymentId(p.id)}
                        className="text-danger hover:underline font-bold text-xs"
                        title="Delete repayment and recalculate"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Record Payment Modal ─────────────────────────────── */}
      <RecordPaymentModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onPaymentSuccess={(data) => {
          setLastPaymentToast(data);
          fetchPayments();
        }}
      />

      {/* ── "PAID" Stamp Confirmation Toast ─────────────────── */}
      {lastPaymentToast && (
        <PaidStampToast
          payment={lastPaymentToast}
          onClose={() => setLastPaymentToast(null)}
        />
      )}

      {/* ── Delete Payment Confirmation Modal ─────────────────── */}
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
