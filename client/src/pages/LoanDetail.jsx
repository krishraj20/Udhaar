import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import RecordPaymentModal from '../components/RecordPaymentModal';
import PaidStampToast from '../components/PaidStampToast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function LoanDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loanData, setLoanData] = useState(null);
  const [loanPayments, setLoanPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Record Payment Modal & Toast
  const [showPayModal, setShowPayModal] = useState(false);
  const [paymentToast, setPaymentToast] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const fetchLoan = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/loans/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to load loan details.');
      }

      const data = await res.json();
      setLoanData(data);

      // Also fetch payments for this specific loan
      const payRes = await fetch(`/api/payments?loan_id=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payData = await payRes.json();
      setLoanPayments(payData.payments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && id) {
      fetchLoan();
    }
  }, [id, token]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/loans/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('Failed to delete loan');
      }

      setShowDeleteModal(false);
      navigate('/loans');
    } catch (err) {
      alert(err.message || 'Error deleting loan.');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="banner" />
        <LoadingSkeleton variant="card" count={2} />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  if (error || !loanData) {
    return (
      <div className="py-12 max-w-lg mx-auto text-center">
        <StampCard>
          <p className="text-danger font-heading font-bold mb-3">⚠️ Error Loading Loan</p>
          <p className="text-sm text-ink/70 mb-4">{error || 'Loan record could not be found.'}</p>
          <Link to="/loans">
            <Button variant="secondary" size="sm">
              ← Back to All Loans
            </Button>
          </Link>
        </StampCard>
      </div>
    );
  }

  const { loan, schedule, totals } = loanData;

  // Detect overdue installments and highest late days
  const overdueItems = schedule.filter((i) => i.status === 'overdue');
  const maxLateDays = overdueItems.reduce((max, i) => Math.max(max, i.late_days || 0), 0);
  const isOverdue = overdueItems.length > 0;

  const lenderTypeNames = {
    bank: 'Commercial / Co-op Bank',
    SHG: 'Self-Help Group (SHG)',
    MFI: 'Microfinance Institution (MFI)',
    moneylender: 'Local Moneylender',
    friend: 'Friends / Family',
    other: 'Other Credit',
  };

  return (
    <div className="space-y-8">
      {/* ── Top Navigation & Title ─────────────────────────── */}
      <div>
        <Link
          to="/loans"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold uppercase tracking-wider text-ink/60 hover:text-ink mb-4 transition-colors"
        >
          ← Back to Loans
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
                {loan.lender_name}
              </h1>

              {/* Status Badge: OVERDUE with late days or normal status */}
              {isOverdue ? (
                <StampBadge
                  status="overdue"
                  lateDays={maxLateDays}
                  className="!text-xs animate-pulse"
                />
              ) : (
                <StampBadge status={loan.status} />
              )}

              <InfoChip color="sage">
                {lenderTypeNames[loan.lender_type] || loan.lender_type}
              </InfoChip>
            </div>
            <p className="text-xs sm:text-sm text-ink/60 font-body">
              Started {new Date(loan.start_date).toLocaleDateString()} • {loan.tenure_count} {loan.frequency} installments • {loan.interest_rate}% {loan.interest_type} interest
            </p>
          </div>

          <div className="flex items-center gap-3">
            {loan.status !== 'closed' && (
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowPayModal(true)}
                className="!text-xs"
              >
                + Record Payment
              </Button>
            )}

            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
              disabled={deleting}
              className="!text-xs"
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Overdue Warning Banner (if overdue) ─────────────── */}
      {isOverdue && (
        <div className="p-4 bg-danger/10 border-2 border-danger rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <h3 className="font-heading text-sm font-bold text-danger">
                Payment Overdue by {maxLateDays} {maxLateDays === 1 ? 'day' : 'days'}
              </h3>
              <p className="text-xs text-ink/70">
                You have {overdueItems.length} past-due {overdueItems.length === 1 ? 'installment' : 'installments'}. Clear dues to avoid penalty interest and protect your vendor trust score.
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setShowPayModal(true)}
            className="!text-xs shrink-0"
          >
            Pay Overdue Now →
          </Button>
        </div>
      )}

      {/* ── Financial Summary Cards (No rotation for tables/data) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StampCard className="!p-4">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 block mb-1">
            Principal Sum
          </span>
          <span className="font-heading text-xl sm:text-2xl font-black text-ink">
            ₹{totals.principal?.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-ink/50 block mt-1">Base borrowed</span>
        </StampCard>

        <StampCard className="!p-4">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 block mb-1">
            Total Interest
          </span>
          <span className="font-heading text-xl sm:text-2xl font-black text-mustard">
            ₹{totals.total_interest?.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-ink/50 block mt-1">
            {loan.interest_rate}% {loan.interest_type}
          </span>
        </StampCard>

        <StampCard className="!p-4">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 block mb-1">
            Total Payable
          </span>
          <span className="font-heading text-xl sm:text-2xl font-black text-ink">
            ₹{totals.total_payable?.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-ink/50 block mt-1">
            {totals.installment_count} installments
          </span>
        </StampCard>

        <StampCard className="!p-4">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-ink/50 block mb-1">
            Remaining Balance
          </span>
          <span className={`font-heading text-xl sm:text-2xl font-black ${totals.balance > 0 ? 'text-danger' : 'text-sage'}`}>
            ₹{totals.balance?.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-ink/50 block mt-1">
            {totals.remaining_installments_count} left to pay
          </span>
        </StampCard>
      </div>

      {/* ── Percentage-Repaid Progress Bar & Next Due ───────── */}
      <div className="p-5 bg-white rounded-2xl border-2 border-ink shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-ink">
              Repayment Progress
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sage-soft text-ink border border-ink/20">
              {totals.progress_percent}% Repaid
            </span>
          </div>
          <span className="text-xs text-ink/60 font-body">
            ₹{totals.total_paid?.toLocaleString('en-IN')} paid of ₹{totals.total_payable?.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Bar */}
        <div className="w-full h-3.5 bg-bg rounded-full border border-ink/20 overflow-hidden p-0.5">
          <div
            className="h-full bg-sage rounded-full transition-all duration-500"
            style={{ width: `${totals.progress_percent}%` }}
          />
        </div>

        {totals.next_due_date && totals.balance > 0 && (
          <div className="mt-3 pt-3 border-t border-ink/10 flex flex-wrap items-center justify-between text-xs text-ink/70">
            <span>
              Next Installment Due:{' '}
              <strong className="text-ink font-heading">{totals.next_due_date}</strong>
            </span>
            <span>
              Installment Amount:{' '}
              <strong className="text-ink font-heading">₹{totals.next_due_amount?.toLocaleString('en-IN')}</strong>
            </span>
          </div>
        )}
      </div>

      {/* ── Notes ───────────────────────────────────────────── */}
      {loan.notes && (
        <div className="p-4 bg-sage-soft/40 rounded-xl border border-ink/15 text-xs text-ink/80 font-body">
          <strong className="font-heading uppercase tracking-wider text-[11px] text-ink block mb-0.5">
            Lender Notes & Terms
          </strong>
          {loan.notes}
        </div>
      )}

      {/* ── Repayment Schedule Table (Strictly un-rotated) ───── */}
      <div className="bg-white rounded-2xl border-2 border-ink shadow-card overflow-hidden">
        <div className="p-5 border-b border-ink/20 bg-bg/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">
              Repayment Installment Schedule
            </h2>
            <p className="text-xs text-ink/60 font-body">
              Exact schedule generated based on {loan.frequency} terms and {loan.interest_type} interest.
            </p>
          </div>
          <InfoChip color="ink">
            {schedule.length} Installments
          </InfoChip>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-body border-collapse">
            <thead>
              <tr className="border-b border-ink/20 bg-sage-soft/30 font-heading text-[11px] uppercase tracking-wider text-ink">
                <th className="py-3.5 px-4 font-bold">#</th>
                <th className="py-3.5 px-4 font-bold">Due Date</th>
                <th className="py-3.5 px-4 font-bold">Amount Due</th>
                <th className="py-3.5 px-4 font-bold">Principal</th>
                <th className="py-3.5 px-4 font-bold">Interest</th>
                <th className="py-3.5 px-4 font-bold">Paid</th>
                <th className="py-3.5 px-4 font-bold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {schedule.map((item) => (
                <tr
                  key={item.id || item.installment_no}
                  className={`hover:bg-sage-soft/20 transition-colors ${
                    item.status === 'paid' ? 'bg-sage-soft/10' : ''
                  } ${item.status === 'overdue' ? 'bg-danger/5' : ''}`}
                >
                  <td className="py-3 px-4 font-heading font-semibold text-ink">
                    #{item.installment_no}
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-ink">
                    {item.due_date}
                  </td>
                  <td className="py-3 px-4 font-heading font-bold text-ink">
                    ₹{item.amount_due?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-ink/70">
                    ₹{item.principal_part?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-mustard font-medium">
                    ₹{item.interest_part?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-ink font-semibold">
                    ₹{(item.amount_paid || 0)?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <StampBadge
                      status={item.status}
                      lateDays={item.late_days}
                      className="!text-[10px] !px-2 !py-0.5"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-ink bg-bg font-heading text-xs font-bold text-ink">
                <td className="py-3.5 px-4" colSpan={2}>
                  TOTALS
                </td>
                <td className="py-3.5 px-4">
                  ₹{totals.total_payable?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4">
                  ₹{totals.principal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-mustard">
                  ₹{totals.total_interest?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4">
                  ₹{totals.total_paid?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-center">
                  {totals.remaining_installments_count === 0 ? 'Fully Paid' : `${totals.remaining_installments_count} Left`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ── Payments Recorded for this Loan ─────────────────── */}
      {loanPayments.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-ink shadow-card overflow-hidden">
          <div className="p-4 border-b border-ink/20 bg-bg/50 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold text-ink">
              Recorded Payment Receipts ({loanPayments.length})
            </h3>
            <span className="text-xs text-ink/60">
              Total ₹{totals.total_paid?.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body">
              <thead>
                <tr className="border-b border-ink/15 bg-sage-soft/20 text-ink/60 text-[10px] uppercase tracking-wider font-heading">
                  <th className="py-2.5 px-4">Payment Date</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Reference #</th>
                  <th className="py-2.5 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {loanPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-sage-soft/10">
                    <td className="py-2.5 px-4 font-mono">{p.payment_date}</td>
                    <td className="py-2.5 px-4 font-heading font-bold text-ink">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-4 uppercase font-semibold text-[11px]">
                      {p.mode}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-ink/60">{p.reference_no || '—'}</td>
                    <td className="py-2.5 px-4 text-ink/60">{p.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Record Payment Modal ─────────────────────────────── */}
      <RecordPaymentModal
        isOpen={showPayModal}
        preselectedLoanId={loan.id}
        onClose={() => setShowPayModal(false)}
        onPaymentSuccess={(data) => {
          setPaymentToast(data);
          fetchLoan();
        }}
      />

      {/* ── PAID Stamp Confirmation Toast ───────────────────── */}
      {paymentToast && (
        <PaidStampToast
          payment={paymentToast}
          onClose={() => setPaymentToast(null)}
        />
      )}

      {/* ── Delete Confirmation Dialog ────────────────────────── */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Loan & Schedule?"
        message="Are you sure you want to permanently delete this loan and its repayment schedule? This cannot be undone."
        confirmLabel="Delete Loan"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
