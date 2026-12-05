import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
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
      if (!res.ok) throw new Error('Failed to load payments history');

      const data = await res.json();
      setPayments(data.payments || []);
      setTotals(data.totals || { count: 0, total_amount: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, selectedLoanId, selectedMode, startDate, endDate]);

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
      if (!res.ok) throw new Error('Failed to delete payment');
      setDeletingPaymentId(null);
      fetchPayments();
    } catch (err) {
      setError(err.message || 'Error deleting payment.');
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

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title="Repayments"
        subtitle="Track payments against micro-loans, log vouchers, and monitor installment history."
      >
        <Button variant="primary" size="md" onClick={() => setShowModal(true)}>
          + Record Payment
        </Button>
      </PageHeader>

      <div className="flex flex-wrap gap-2.5">
        <InfoChip color="green">
          ₹{totals.total_amount?.toLocaleString('en-IN')} Total Repaid
        </InfoChip>
        <InfoChip color="muted">
          {totals.count} {totals.count === 1 ? 'Voucher' : 'Vouchers'} Logged
        </InfoChip>
        {selectedLoanId && (
          <InfoChip color="indigo">Filtered by Loan #{selectedLoanId}</InfoChip>
        )}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Filter Payment History
          </span>
          {hasFilters && (
            <button
              onClick={handleClearFilters}
              className="text-xs text-red font-medium hover:underline"
            >
              Clear All Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div>
            <label htmlFor="filter-loan" className="block text-xs font-medium text-muted mb-1">
              Filter by Loan
            </label>
            <select
              id="filter-loan"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm focus:border-indigo focus:outline-none"
            >
              <option value="">All Loans ({loans.length})</option>
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-mode" className="block text-xs font-medium text-muted mb-1">
              Payment Mode
            </label>
            <select
              id="filter-mode"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm focus:border-indigo focus:outline-none"
            >
              <option value="">All Modes</option>
              <option value="UPI">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-start" className="block text-xs font-medium text-muted mb-1">
              From Date
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm focus:border-indigo focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-xs font-medium text-muted mb-1">
              To Date
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-btn border border-border bg-white text-navy text-sm focus:border-indigo focus:outline-none"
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
                ? 'Try resetting your loan, mode, or date range filters.'
                : 'Log your first installment repayment. Funds automatically apply to oldest scheduled dues.'
            }
            actionLabel={hasFilters ? 'Reset Filters' : '+ Record First Repayment'}
            onAction={hasFilters ? handleClearFilters : () => setShowModal(true)}
          />
        </Card>
      )}

      {!loading && payments.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-section-title text-navy">Payment History Ledgers</h2>
              <p className="text-xs text-muted mt-0.5">
                Showing {payments.length} payment entries.
              </p>
            </div>
            <InfoChip color="muted">
              ₹{totals.total_amount?.toLocaleString('en-IN')} Total
            </InfoChip>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-surface border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase">Date</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase">Lender / Loan</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase">Amount Paid</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase">Mode</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase">Reference #</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase">Notes</th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface transition-colors">
                    <td className="py-3 px-4 text-navy tabular-nums">{p.payment_date}</td>
                    <td className="py-3 px-4">
                      <strong className="font-medium text-navy block">{p.lender_name}</strong>
                      <span className="text-xs text-muted uppercase">{p.lender_type}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-navy tabular-nums">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      <InfoChip color="muted" className="uppercase">{p.mode}</InfoChip>
                    </td>
                    <td className="py-3 px-4 text-muted">{p.reference_no || '—'}</td>
                    <td className="py-3 px-4 text-muted max-w-xs truncate">{p.note || '—'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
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
