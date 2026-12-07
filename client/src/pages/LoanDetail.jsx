import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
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
  const { t } = useLanguage();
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
        throw new Error(errData.error || t('ld_not_found'));
      }

      const data = await res.json();
      setLoanData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, token, t]);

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
      if (!res.ok) throw new Error(t('ld_error_title'));
      setShowDeleteModal(false);
      navigate('/loans');
    } catch (err) {
      setActionError(err.message || t('ld_error_title'));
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
          <p className="text-red font-semibold mb-2">{t('ld_error_title')}</p>
          <p className="text-sm text-muted mb-5">{error || t('ld_not_found')}</p>
          <Link to="/loans">
            <Button variant="secondary" size="sm">
              {t('ld_back')}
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

  const freqLabel = t(`freq_${loan.frequency}_lower`) || loan.frequency;
  const interestShort = t(`interest_${loan.interest_type}_short`) || loan.interest_type;
  const lenderLabel = t(`lender_${loan.lender_type}`) || loan.lender_type;

  const overviewTab = (
    <div className="space-y-6">
      {isOverdue && (
        <div
          className="p-4 sm:p-5 rounded-xl border border-red/25 bg-[var(--cb-down-soft)] flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <h3 className="text-sm font-semibold text-red">
              {t('ld_overdue_banner_title', {
                days: maxLateDays,
                word: maxLateDays === 1 ? t('common_day_lower') : t('common_days_lower'),
              })}
            </h3>
            <p className="text-sm text-navy mt-0.5">
              {t('ld_overdue_banner_msg', {
                count: overdueItems.length,
                word: overdueItems.length === 1 ? t('common_installment') : t('common_installments'),
              })}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t('ld_principal_sum')}
          value={`₹${(totals.principal || 0).toLocaleString('en-IN')}`}
          sub={t('ld_base_borrowed')}
        />
        <StatCard
          label={t('ld_total_interest')}
          value={`₹${(totals.total_interest || 0).toLocaleString('en-IN')}`}
          sub={`${loan.interest_rate}% ${interestShort}`}
        />
        <StatCard
          label={t('ld_total_payable')}
          value={`₹${(totals.total_payable || 0).toLocaleString('en-IN')}`}
          sub={t('ld_installments_sub', { count: totals.installment_count })}
        />
        <StatCard
          label={t('ld_remaining_balance')}
          value={`₹${(totals.balance || 0).toLocaleString('en-IN')}`}
          sub={t('ld_left_to_pay', { count: totals.remaining_installments_count })}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-navy">{t('ld_repayment_progress')}</span>
            <InfoChip color="indigo">{t('ld_repaid_pct', { pct: totals.progress_percent })}</InfoChip>
          </div>
          <span className="text-xs text-muted tabular-nums">
            {t('ld_paid_of', {
              paid: totals.total_paid?.toLocaleString('en-IN'),
              total: totals.total_payable?.toLocaleString('en-IN'),
            })}
          </span>
        </div>

        <div className="w-full h-2.5 cb-well rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${totals.progress_percent}%`, background: 'var(--cb-primary)' }}
          />
        </div>

        {totals.next_due_date && totals.balance > 0 && (
          <div className="mt-3 pt-3 border-t border-[var(--cb-line)] flex flex-wrap items-center justify-between text-xs text-muted">
            <span>
              {t('ld_next_inst_due')}{' '}
              <strong className="text-navy tabular-nums">{totals.next_due_date}</strong>
            </span>
            <span>
              {t('ld_inst_amount')}{' '}
              <strong className="text-navy tabular-nums">
                ₹{totals.next_due_amount?.toLocaleString('en-IN')}
              </strong>
            </span>
          </div>
        )}
      </Card>

      {loan.notes && (
        <Card>
          <strong className="text-xs font-semibold uppercase tracking-wider text-muted block mb-1">
            {t('ld_lender_notes')}
          </strong>
          <p className="text-sm text-navy">{loan.notes}</p>
        </Card>
      )}
    </div>
  );

  const scheduleTab = (
    <Card className="!p-0 overflow-hidden">
      <div className="p-5 border-b border-[var(--cb-line)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-navy">{t('ld_schedule_title')}</h2>
          <p className="text-xs text-muted mt-0.5">
            {t('ld_schedule_sub', { freq: freqLabel, type: interestShort })}
          </p>
        </div>
        <InfoChip color="muted">{t('ld_schedule_count', { count: schedule.length })}</InfoChip>
      </div>

      {schedule.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={t('ld_schedule_empty_title')}
            message={t('ld_schedule_empty_msg')}
            actionLabel={t('ld_edit')}
            onAction={() => setShowEditModal(true)}
          />
        </div>
      ) : (
        <div className="cb-scroll overflow-x-auto max-h-[540px]">
          <table className="w-full text-[13.5px] border-collapse">
            <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0 z-10">
              <tr>
                <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">#</th>
                <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_due_date')}</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_amount_due')}</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_principal')}</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_interest')}</th>
                <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_paid')}</th>
                <th className="py-3 px-4 text-center text-xs font-semibold text-muted uppercase tracking-wider">{t('ld_col_status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cb-line)]">
              {schedule.map((item) => (
                <tr
                  key={item.id || item.installment_no}
                  className="cb-row"
                  style={
                    item.status === 'overdue'
                      ? { background: 'color-mix(in srgb, var(--cb-down-soft) 35%, transparent)' }
                      : undefined
                  }
                >
                  <td className="py-3 px-4 font-semibold text-navy tabular-nums">#{item.installment_no}</td>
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
              <tr className="border-t border-[var(--cb-line)] bg-[var(--cb-surface-2)] text-xs font-bold text-navy">
                <td className="py-3.5 px-4" colSpan={2}>{t('ld_totals')}</td>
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
                    ? t('ld_fully_paid')
                    : t('ld_left_count', { count: totals.remaining_installments_count })}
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
    { label: t('ld_tab_overview'), content: overviewTab },
    { label: t('ld_tab_schedule', { count: schedule.length }), content: scheduleTab },
    { label: t('ld_tab_payments'), content: paymentsTab },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <div>
        <Link
          to="/loans"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-navy mb-3 transition-colors"
        >
          {t('ld_back')}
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
              <InfoChip color="indigo">{lenderLabel}</InfoChip>
            </div>
            <p className="text-sm text-muted">
              {t('ld_started_summary', {
                date: new Date(loan.start_date).toLocaleDateString(),
                tenure: loan.tenure_count,
                freq: freqLabel,
                rate: loan.interest_rate,
                type: interestShort,
              })}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setShowEditModal(true)}>
              {t('ld_edit')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
              disabled={deleting}
            >
              {deleting ? t('ld_deleting') : t('ld_delete')}
            </Button>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-[var(--cb-down-soft)] border border-red/25 text-red text-sm font-medium" role="alert">
          {actionError}
        </div>
      )}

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
        title={t('ld_delete_title')}
        message={t('ld_delete_msg')}
        confirmLabel={t('ld_delete_confirm')}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
