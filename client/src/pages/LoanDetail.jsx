import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import Tabs from '../components/Tabs';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import AddLoanModal from '../components/AddLoanModal';
import PaymentsHistoryPanel from '../components/PaymentsHistoryPanel';

export default function LoanDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loanData, setLoanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const fetchLoan = useCallback(async () => {
    if (!token || !id) return;
    try {
      setError('');
      const res = await fetch(`/api/loans/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to load loan details.');
      }

      const data = await res.json();
      setLoanData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    setLoading(true);
    fetchLoan();
    const onUpdated = () => fetchLoan();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchLoan]);

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      const res = await fetch(`/api/loans/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete loan');
      setShowDeleteModal(false);
      navigate('/loans');
    } catch (err) {
      setActionError(err.message || 'Error deleting loan.');
      setShowDeleteModal(false);
      setDeleting(false);
    }
  };

  if (loading && !loanData) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="banner" />
        <LoadingSkeleton variant="stat" count={4} />
        <LoadingSkeleton variant="table" count={1} />
      </div>
    );
  }

  if (error || !loanData) {
    return (
      <div className="py-12 max-w-lg mx-auto text-center">
        <Card>
          <p className="text-red font-semibold mb-2">Error Loading Loan</p>
          <p className="text-sm text-muted mb-5">{error || 'Loan record could not be found.'}</p>
          <Link to="/loans">
            <Button variant="secondary" size="sm">
              ← Back to All Loans
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const { loan, schedule, totals } = loanData;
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

  const overviewTab = (
    <div className="space-y-6">
      {isOverdue && (
        <div className="p-4 sm:p-5 bg-red/8 border border-red/20 rounded-card flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-red">
              Payment Overdue by {maxLateDays} {maxLateDays === 1 ? 'day' : 'days'}
            </h3>
            <p className="text-sm text-navy mt-0.5">
              You have {overdueItems.length} past-due {overdueItems.length === 1 ? 'installment' : 'installments'}. Open the Payments tab or "+ New" menu to clear dues.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Principal Sum"
          value={`₹${(totals.principal || 0).toLocaleString('en-IN')}`}
          sub="Base borrowed"
        />
        <StatCard
          label="Total Interest"
          value={`₹${(totals.total_interest || 0).toLocaleString('en-IN')}`}
          sub={`${loan.interest_rate}% ${loan.interest_type}`}
        />
        <StatCard
          label="Total Payable"
          value={`₹${(totals.total_payable || 0).toLocaleString('en-IN')}`}
          sub={`${totals.installment_count} installments`}
        />
        <StatCard
          label="Remaining Balance"
          value={`₹${(totals.balance || 0).toLocaleString('en-IN')}`}
          sub={`${totals.remaining_installments_count} left to pay`}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-navy">Repayment Progress</span>
            <InfoChip color="indigo">{totals.progress_percent}% Repaid</InfoChip>
          </div>
          <span className="text-xs text-muted tabular-nums">
            ₹{totals.total_paid?.toLocaleString('en-IN')} paid of ₹{totals.total_payable?.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="w-full h-2.5 bg-surface rounded-full border border-border overflow-hidden">
          <div
            className="h-full bg-indigo rounded-full transition-all duration-500"
            style={{ width: `${totals.progress_percent}%` }}
          />
        </div>

        {totals.next_due_date && totals.balance > 0 && (
          <div className="mt-3 pt-3 border-t border-border flex flex-wrap items-center justify-between text-xs text-muted">
            <span>
              Next Installment Due:{' '}
              <strong className="text-navy tabular-nums">{totals.next_due_date}</strong>
            </span>
            <span>
              Installment Amount:{' '}
              <strong className="text-navy tabular-nums">
                ₹{totals.next_due_amount?.toLocaleString('en-IN')}
              </strong>
            </span>
          </div>
        )}
      </Card>

      {loan.notes && (
        <Card className="bg-surface">
          <strong className="text-xs font-semibold uppercase tracking-wider text-muted block mb-1">
            Lender Notes & Terms
          </strong>
          <p className="text-sm text-navy">{loan.notes}</p>
        </Card>
      )}
    </div>
  );

  const scheduleTab = (
    <Card className="!p-0 overflow-hidden">
      <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-navy">Repayment Installment Schedule</h2>
          <p className="text-xs text-muted mt-0.5">
            Generated based on {loan.frequency} terms and {loan.interest_type} interest.
          </p>
        </div>
        <InfoChip color="muted">{schedule.length} Installments</InfoChip>
      </div>

      {schedule.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No installments generated"
            message="Edit the loan terms to regenerate a repayment schedule."
            actionLabel="Edit loan"
            onAction={() => setShowEditModal(true)}
          />
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-surface border-b border-border sticky top-0 z-10">
              <tr>
                <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">#</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Due Date</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Amount Due</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Principal</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Interest</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Paid</th>
                <th className="py-3 px-4 text-center text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {schedule.map((item) => (
                <tr
                  key={item.id || item.installment_no}
                  className={`hover:bg-surface transition-colors ${
                    item.status === 'overdue' ? 'bg-red/5' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-medium text-navy tabular-nums">#{item.installment_no}</td>
                  <td className="py-3 px-4 text-navy tabular-nums">{item.due_date}</td>
                  <td className="py-3 px-4 text-right font-semibold text-navy tabular-nums">
                    ₹{item.amount_due?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-muted tabular-nums">
                    ₹{item.principal_part?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-amber font-medium tabular-nums">
                    ₹{item.interest_part?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-navy font-medium tabular-nums">
                    ₹{(item.amount_paid || 0)?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Badge status={item.status} lateDays={item.late_days} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-surface text-xs font-semibold text-navy">
                <td className="py-3.5 px-4" colSpan={2}>TOTALS</td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  ₹{totals.total_payable?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  ₹{totals.principal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-right text-amber tabular-nums">
                  ₹{totals.total_interest?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  ₹{totals.total_paid?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3.5 px-4 text-center">
                  {totals.remaining_installments_count === 0
                    ? 'Fully Paid'
                    : `${totals.remaining_installments_count} Left`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Card>
  );

  const paymentsTab = (
    <PaymentsHistoryPanel
      loanId={loan.id}
      loanClosed={loan.status === 'closed'}
      onPaymentsChanged={fetchLoan}
    />
  );

  const tabs = [
    { label: 'Overview', content: overviewTab },
    { label: `Schedule (${schedule.length})`, content: scheduleTab },
    { label: 'Payments', content: paymentsTab },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div>
        <Link
          to="/loans"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-navy mb-3 transition-colors"
        >
          ← Back to Loans
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-1.5">
              <h1 className="text-page-title text-navy tracking-tight">{loan.lender_name}</h1>
              {isOverdue ? (
                <Badge status="overdue" lateDays={maxLateDays} />
              ) : (
                <Badge status={loan.status} />
              )}
              <InfoChip color="indigo">
                {lenderTypeNames[loan.lender_type] || loan.lender_type}
              </InfoChip>
            </div>
            <p className="text-sm text-muted">
              Started {new Date(loan.start_date).toLocaleDateString()} · {loan.tenure_count} {loan.frequency} installments · {loan.interest_rate}% {loan.interest_type} interest
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setShowEditModal(true)}>
              Edit loan
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-btn bg-red/8 border border-red/25 text-red text-sm font-medium" role="alert">
          {actionError}
        </div>
      )}

      {/* Tabs: Overview, Schedule, Payments */}
      <Tabs tabs={tabs} />

      <AddLoanModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        initialLoan={loan}
        totalPaid={totals.total_paid || 0}
        onUpdated={fetchLoan}
      />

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
