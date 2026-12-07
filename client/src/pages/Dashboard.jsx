import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import RecordPaymentModal from '../components/RecordPaymentModal';
import PaidStampToast from '../components/PaidStampToast';
import MissedPaymentRiskCard from '../components/MissedPaymentRiskCard';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function CustomSalesTooltip({ active, payload, label }) {
  const { t } = useLanguage();
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-lg bg-[var(--cb-pill)] text-[var(--cb-on-pill)] px-3.5 py-2.5 border border-[var(--cb-line)] shadow-card text-xs min-w-[160px]">
        <p className="font-semibold mb-1.5">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="opacity-75">{t('dash_legend_sales')}</span>
            <span className="font-semibold tabular-nums">₹{data.sales?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="opacity-75">{t('dash_legend_expenses')}</span>
            <span className="font-semibold tabular-nums">₹{data.expenses?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-1 mt-1 font-semibold">
            <span>{t('dash_tooltip_net_profit')}</span>
            <span className="tabular-nums">
              ₹{data.profit?.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function CustomDonutTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className="rounded-lg bg-[var(--cb-pill)] text-[var(--cb-on-pill)] px-3 py-2 border border-[var(--cb-line)] shadow-card text-xs">
        <p className="opacity-75">{item.name}</p>
        <p className="font-semibold tabular-nums mt-0.5">₹{Number(item.value).toLocaleString('en-IN')}</p>
      </div>
    );
  }
  return null;
}

export default function Dashboard() {
  const { token, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [monthSummary, setMonthSummary] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [riskLoading, setRiskLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [preselectedLoanId, setPreselectedLoanId] = useState('');
  const [toastPayment, setToastPayment] = useState(null);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setRiskLoading(true);
      setError('');
      const [dashRes, monthRes, riskRes] = await Promise.all([
        fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/sales/summary?period=monthly', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
        fetch('/api/ai/risk', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);

      const data = await dashRes.json();
      if (!dashRes.ok) {
        throw new Error(data.error || t('common_unable_connect'));
      }
      setDashboardData(data);

      if (monthRes && monthRes.ok) {
        setMonthSummary(await monthRes.json());
      }
      if (riskRes && riskRes.ok) {
        setRiskData(await riskRes.json());
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoading(false);
      setRiskLoading(false);
    }
  }, [token, t]);

  useEffect(() => {
    fetchDashboard();
    const onUpdated = () => fetchDashboard();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchDashboard]);

  const handleOpenPayModal = (loanId = '') => {
    setPreselectedLoanId(loanId);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (paymentResult) => {
    setToastPayment(paymentResult);
    fetchDashboard();
  };

  if (loading && !dashboardData) {
    return (
      <div className="space-y-5">
        <LoadingSkeleton variant="stat" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <LoadingSkeleton variant="card" count={1} />
          </div>
          <LoadingSkeleton variant="card" count={1} />
        </div>
      </div>
    );
  }

  if (error && !dashboardData) {
    return (
      <div className="py-12">
        <EmptyState
          title={t('dash_load_error')}
          message={error}
          actionLabel={t('common_retry')}
          onAction={fetchDashboard}
        />
      </div>
    );
  }

  const {
    stats,
    next_due,
    overdue_installments,
    next_upcoming_installments,
    upcoming_7_days,
    charts,
    recent_activities,
  } = dashboardData || {
    stats: {
      total_borrowed: 0,
      total_repaid: 0,
      total_outstanding: 0,
      active_loans_count: 0,
    },
    next_due: null,
    overdue_installments: [],
    next_upcoming_installments: [],
    upcoming_7_days: [],
    charts: {
      last_30_days_sales: [],
      repaid_vs_remaining: [],
    },
    recent_activities: [],
  };

  const activeOverdueInstallments = (overdue_installments || []).filter(
    (o) => (o.balance_due || 0) > 0
  );

  const overdueTotal = activeOverdueInstallments.reduce(
    (sum, o) => sum + (o.balance_due || 0),
    0
  );

  const firstUnpaidOverdue = activeOverdueInstallments[0];
  const firstUnpaidUpcoming = (next_upcoming_installments || []).find(
    (u) => (u.balance_due || 0) > 0
  );

  const resolvedNextDue =
    next_due && (next_due.amount || 0) > 0
      ? next_due
      : firstUnpaidOverdue
        ? {
            due_date: firstUnpaidOverdue.due_date,
            amount: firstUnpaidOverdue.balance_due,
            lender_name: firstUnpaidOverdue.lender_name,
            loan_id: firstUnpaidOverdue.loan_id,
          }
        : firstUnpaidUpcoming
          ? {
              due_date: firstUnpaidUpcoming.due_date,
              amount: firstUnpaidUpcoming.balance_due,
              lender_name: firstUnpaidUpcoming.lender_name,
              loan_id: firstUnpaidUpcoming.loan_id,
            }
          : null;

  const totalPayableCalc = (stats.total_repaid || 0) + (stats.total_outstanding || 0);
  const repaidPercent =
    totalPayableCalc > 0 ? Math.round(((stats.total_repaid || 0) / totalPayableCalc) * 100) : 0;

  const donutData =
    totalPayableCalc > 0
      ? [
          { name: t('dash_repaid'), value: stats.total_repaid || 0, color: 'var(--cb-c1)' },
          { name: t('dash_remaining'), value: stats.total_outstanding || 0, color: 'var(--cb-c2)' },
        ]
      : [{ name: t('dash_no_active_debt'), value: 1, color: 'var(--cb-line-2)' }];

  const activeCount = stats.active_loans_count || 0;
  const overdueCount = activeOverdueInstallments.length;

  const formatActivity = (act) => {
    if (act.type === 'payment') {
      const lender = String(act.title || '').replace(/^Repayment to\s+/i, '');
      const [rawModePart, rawRefPart] = String(act.subtitle || '').split('• Ref:');
      const rawMode = (rawModePart || '').trim();
      const modeKey = rawMode.toUpperCase() === 'UPI' ? 'mode_UPI' : `mode_${rawMode.toLowerCase()}`;
      const localizedMode = t(modeKey) || rawMode;
      const localizedSub = rawRefPart
        ? `${localizedMode} · ${t('dash_act_ref', { ref: rawRefPart.trim() })}`
        : localizedMode;
      return {
        title: t('dash_act_repayment_to', { lender }),
        subtitle: localizedSub,
      };
    }
    const netProfit = Math.round(((act.amount || 0) - (act.expense || 0)) * 100) / 100;
    return {
      title: t('dash_act_daily_sales'),
      subtitle: t('dash_act_net_profit', { amount: netProfit.toLocaleString('en-IN') }),
    };
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={t('dash_welcome', { name: user?.name || t('header_vendor_fallback') })}
        subtitle={t('dash_subtitle')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t('dash_total_outstanding')}
          value={`₹${(stats.total_outstanding || 0).toLocaleString('en-IN')}`}
          sub={t('dash_active_loan_sub', {
            count: activeCount,
            word: activeCount === 1 ? t('dash_loan_singular') : t('dash_loan_plural'),
          })}
          actionLabel={t('dash_see_loans')}
          onAction={() => navigate('/loans')}
        />

        <StatCard
          label={t('dash_next_due')}
          value={resolvedNextDue ? `₹${(resolvedNextDue.amount || 0).toLocaleString('en-IN')}` : '₹0'}
          sub={
            resolvedNextDue
              ? `${resolvedNextDue.due_date} · ${resolvedNextDue.lender_name}`
              : t('dash_no_upcoming_dues')
          }
          actionLabel={resolvedNextDue ? t('dash_view_schedule') : t('dash_open_loans')}
          onAction={() => navigate(resolvedNextDue ? `/loans/${resolvedNextDue.loan_id}` : '/loans')}
        />

        <StatCard
          label={t('dash_overdue_amount')}
          value={`₹${Math.round(overdueTotal).toLocaleString('en-IN')}`}
          sub={
            overdueCount > 0
              ? t('dash_overdue_inst_sub', {
                  count: overdueCount,
                  word: overdueCount === 1 ? t('common_installment') : t('common_installments'),
                })
              : t('dash_all_on_track')
          }
          actionLabel={t('dash_see_insights')}
          onAction={() => navigate('/insights')}
        />

        <StatCard
          label={t('dash_month_sales_profit')}
          value={`₹${(monthSummary?.sales_total || 0).toLocaleString('en-IN')}`}
          sub={t('dash_profit_sub', {
            amount: (monthSummary?.profit_total || 0).toLocaleString('en-IN'),
          })}
          actionLabel={t('dash_open_daily_sales')}
          onAction={() => navigate('/sales')}
        />
      </div>

      {overdueCount > 0 && (
        <div
          className="p-4 sm:p-5 rounded-xl border border-red/25 bg-[var(--cb-down-soft)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <Badge status="overdue" lateDays={activeOverdueInstallments[0].late_days} className="shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red">{t('dash_overdue_alert_title')}</h3>
              <p className="text-sm text-navy mt-0.5">
                {overdueCount === 1
                  ? t('dash_overdue_alert_single')
                  : t('dash_overdue_alert_multi', { count: overdueCount })}{' '}
                <strong className="tabular-nums text-red">
                  ₹{Math.round(overdueTotal).toLocaleString('en-IN')}
                </strong>
                . {t('dash_overdue_oldest')}{' '}
                <span className="font-semibold">{activeOverdueInstallments[0].lender_name}</span> (
                {t('dash_late_suffix', { days: activeOverdueInstallments[0].late_days })}).
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleOpenPayModal(activeOverdueInstallments[0].loan_id)}
            className="w-full sm:w-auto shrink-0"
          >
            {t('dash_record_payment')}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-section-title text-navy">{t('dash_sales_vs_expenses')}</h3>
              <p className="text-xs text-muted mt-0.5">
                {t('dash_sales_vs_expenses_sub')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium shrink-0">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--cb-c1)' }} />
                {t('dash_legend_sales')}
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--cb-c3)' }} />
                {t('dash_legend_expenses')}
              </span>
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={charts.last_30_days_sales || []}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--cb-line)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--cb-faint)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--cb-line-2)' }}
                  interval={4}
                />
                <YAxis
                  tick={{ fill: 'var(--cb-faint)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip content={<CustomSalesTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name={t('dash_legend_sales')}
                  stroke="var(--cb-c1)"
                  strokeWidth={2}
                  fill="var(--cb-c1)"
                  fillOpacity={0.08}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name={t('dash_legend_expenses')}
                  stroke="var(--cb-c3)"
                  strokeWidth={2}
                  fill="var(--cb-c3)"
                  fillOpacity={0.08}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="text-section-title text-navy">{t('dash_repayment_progress')}</h3>
            <p className="text-xs text-muted mt-0.5 mb-3">
              {t('dash_repayment_progress_sub')}
            </p>
          </div>

          <div className="relative flex items-center justify-center my-2">
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={84}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {donutData.map((entry, index) => (
                      <Cell
                        key={`donut-cell-${index}`}
                        fill={entry.color}
                        stroke="var(--cb-surface)"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomDonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-semibold text-navy tabular-nums">{`${repaidPercent}%`}</span>
              <span className="text-xs text-muted">{t('dash_repaid')}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[var(--cb-line)] text-xs">
            <div className="text-center p-2.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
              <div className="flex items-center justify-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--cb-c1)' }} />
                <span>{t('dash_repaid')}</span>
              </div>
              <p className="font-semibold text-navy tabular-nums mt-0.5 text-sm">
                ₹{(stats.total_repaid || 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-center p-2.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
              <div className="flex items-center justify-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--cb-c2)' }} />
                <span>{t('dash_remaining')}</span>
              </div>
              <p className="font-semibold text-navy tabular-nums mt-0.5 text-sm">
                ₹{(stats.total_outstanding || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-section-title text-navy">{t('dash_upcoming_7d')}</h3>
              <p className="text-xs text-muted mt-0.5">{t('dash_upcoming_7d_sub')}</p>
            </div>
            <span className="text-xs font-medium text-muted">
              {t('dash_scheduled_count', { count: upcoming_7_days?.length || 0 })}
            </span>
          </div>

          {upcoming_7_days && upcoming_7_days.length > 0 ? (
            <div className="space-y-2.5">
              {upcoming_7_days.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/loans/${item.loan_id}`)}
                  className="cb-row p-3.5 rounded-lg border border-[var(--cb-line)] hover:border-[var(--cb-line-2)] hover:-translate-y-0.5 transition-[transform,background-color,border-color] duration-150 bg-[var(--cb-surface)] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy text-sm truncate">{item.lender_name}</span>
                      <span className="text-xs text-muted tabular-nums">#{item.installment_no}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted">
                      <span className="tabular-nums">{t('dash_due_date_prefix', { date: item.due_date })}</span>
                      <Badge status={item.status} />
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-semibold text-navy text-sm tabular-nums">
                      ₹{item.balance_due?.toLocaleString('en-IN')}
                    </p>
                    {item.amount_paid > 0 && (
                      <p className="text-xs text-muted tabular-nums">
                        {t('dash_paid_amt_suffix', { amount: item.amount_paid?.toLocaleString('en-IN') })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title={t('dash_no_dues_7d_title')}
              message={t('dash_no_dues_7d_msg')}
              className="py-8"
            />
          )}
        </Card>

        <Card>
          <div className="mb-4">
            <h3 className="text-section-title text-navy">{t('dash_recent_activity')}</h3>
            <p className="text-xs text-muted mt-0.5">{t('dash_recent_activity_sub')}</p>
          </div>

          {recent_activities && recent_activities.length > 0 ? (
            <div className="cb-scroll divide-y divide-[var(--cb-line)] max-h-[380px] overflow-y-auto pr-1">
              {recent_activities.map((act) => {
                const isPayment = act.type === 'payment';
                const localized = formatActivity(act);
                return (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="cb-av shrink-0 w-9 h-9 text-xs">
                        {isPayment ? '₹' : '+'}
                      </span>
                      <div className="min-w-0 truncate">
                        <p className="font-semibold text-navy truncate">{localized.title}</p>
                        <p className="text-xs text-muted truncate">{localized.subtitle}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`font-semibold tabular-nums ${isPayment ? 'text-green' : 'text-navy'}`}>
                        {isPayment ? '-' : '+'}₹{act.amount?.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-[var(--cb-faint)] tabular-nums">{act.date}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title={t('dash_no_activity_title')}
              message={t('dash_no_activity_msg')}
              className="py-8"
            />
          )}
        </Card>
      </div>

      <MissedPaymentRiskCard
        risk={riskData}
        loading={riskLoading}
        compact={true}
        onViewInsights={() => navigate('/insights')}
      />

      <RecordPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        preselectedLoanId={preselectedLoanId}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <PaidStampToast payment={toastPayment} onClose={() => setToastPayment(null)} />
    </div>
  );
}
