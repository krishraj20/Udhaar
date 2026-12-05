import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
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
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-border rounded-card shadow-dropdown text-xs">
        <p className="font-semibold text-navy mb-1.5">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2 h-2 rounded-full bg-indigo inline-block" />
              <span>Sales</span>
            </span>
            <span className="font-semibold text-navy tabular-nums">₹{data.sales?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2 h-2 rounded-full bg-sage inline-block" />
              <span>Expenses</span>
            </span>
            <span className="font-semibold text-navy tabular-nums">₹{data.expenses?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-1 mt-1 font-semibold">
            <span className="text-navy">Net Profit</span>
            <span className={`tabular-nums ${data.profit >= 0 ? 'text-green' : 'text-red'}`}>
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
      <div className="bg-white p-2.5 border border-border rounded-card shadow-dropdown text-xs">
        <p className="font-medium text-muted">{item.name}</p>
        <p className="text-navy font-semibold tabular-nums mt-0.5">₹{Number(item.value).toLocaleString('en-IN')}</p>
      </div>
    );
  }
  return null;
}

export default function Dashboard() {
  const { token, user } = useAuth();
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
        throw new Error(data.error || 'Failed to load dashboard data.');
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
      setError(err.message || 'Unable to connect to server.');
    } finally {
      setLoading(false);
      setRiskLoading(false);
    }
  }, [token]);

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
      <div className="space-y-6">
        <LoadingSkeleton variant="stat" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
          title="Could Not Load Dashboard"
          message={error}
          actionLabel="Retry"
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
          { name: 'Repaid', value: stats.total_repaid || 0, color: '#9CAF88' },
          { name: 'Remaining', value: stats.total_outstanding || 0, color: '#4F46E5' },
        ]
      : [{ name: 'No Active Debt', value: 1, color: '#E3E8EE' }];

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title={`Welcome back, ${user?.name || 'Vendor'}`}
        subtitle="Overview of your loan balances, upcoming dues, and business cashflow."
      />

      {/* 1. Row of 4 StatCards: Total outstanding, Next due, Overdue amount, This month's sales & profit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total outstanding"
          value={`₹${(stats.total_outstanding || 0).toLocaleString('en-IN')}`}
          sub={`${stats.active_loans_count || 0} active ${
            stats.active_loans_count === 1 ? 'loan' : 'loans'
          }`}
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          }
        />

        <StatCard
          label="Next due"
          value={resolvedNextDue ? `₹${(resolvedNextDue.amount || 0).toLocaleString('en-IN')}` : '₹0'}
          sub={
            resolvedNextDue
              ? `${resolvedNextDue.due_date} · ${resolvedNextDue.lender_name}`
              : 'No upcoming dues'
          }
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          }
        />

        <StatCard
          label="Overdue amount"
          value={`₹${Math.round(overdueTotal).toLocaleString('en-IN')}`}
          sub={
            activeOverdueInstallments.length > 0
              ? `${activeOverdueInstallments.length} overdue installment${
                  activeOverdueInstallments.length === 1 ? '' : 's'
                }`
              : 'All dues on track'
          }
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          }
        />

        <StatCard
          label="This month's sales & profit"
          value={`₹${(monthSummary?.sales_total || 0).toLocaleString('en-IN')}`}
          sub={`Profit: ₹${(monthSummary?.profit_total || 0).toLocaleString('en-IN')}`}
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
          }
        />
      </div>

      {/* 2. Conditional Overdue Alert Banner with "Record payment" action */}
      {activeOverdueInstallments.length > 0 && (
        <div className="p-5 bg-red/8 border border-red/20 rounded-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Badge status="overdue" lateDays={activeOverdueInstallments[0].late_days} className="shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red">Overdue Payment Alert</h3>
              <p className="text-sm text-navy mt-0.5">
                {activeOverdueInstallments.length} installment
                {activeOverdueInstallments.length > 1 ? 's are' : ' is'} past due totaling{' '}
                <strong className="tabular-nums text-red">
                  ₹{Math.round(overdueTotal).toLocaleString('en-IN')}
                </strong>
                . Oldest due is for <span className="font-medium">{activeOverdueInstallments[0].lender_name}</span> (
                {activeOverdueInstallments[0].late_days}d late).
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleOpenPayModal(activeOverdueInstallments[0].loan_id)}
            className="w-full sm:w-auto shrink-0"
          >
            Record payment
          </Button>
        </div>
      )}

      {/* 3. Main Chart (Sales vs Expenses, Last 30 Days) beside Repayment Progress Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-section-title text-navy">Sales vs. Expenses (Last 30 Days)</h3>
              <p className="text-xs text-muted mt-0.5">
                Daily sales revenue and operating expenses over the past month.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium shrink-0">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo" />
                Sales
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2.5 h-2.5 rounded-full bg-sage" />
                Expenses
              </span>
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={charts.last_30_days_sales || []}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="indigoGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="sageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9CAF88" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#9CAF88" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8EE" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5B6B7F', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#E3E8EE' }}
                  interval={4}
                />
                <YAxis
                  tick={{ fill: '#5B6B7F', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip content={<CustomSalesTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="#4F46E5"
                  strokeWidth={2}
                  fill="url(#indigoGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#9CAF88"
                  strokeWidth={2}
                  fill="url(#sageGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="text-section-title text-navy">Repayment Progress</h3>
            <p className="text-xs text-muted mt-0.5 mb-3">
              Total repaid vs remaining loan balance.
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
                      <Cell key={`donut-cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomDonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold text-navy tabular-nums">{repaidPercent}%</span>
              <span className="text-xs text-muted">Repaid</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
            <div className="text-center p-2.5 rounded-btn bg-surface">
              <div className="flex items-center justify-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full bg-sage" />
                <span>Repaid</span>
              </div>
              <p className="font-semibold text-navy tabular-nums mt-0.5 text-sm">
                ₹{(stats.total_repaid || 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-center p-2.5 rounded-btn bg-surface">
              <div className="flex items-center justify-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-full bg-indigo" />
                <span>Remaining</span>
              </div>
              <p className="font-semibold text-navy tabular-nums mt-0.5 text-sm">
                ₹{(stats.total_outstanding || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* 4. Upcoming dues (next 7 days) & Recent activity lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-section-title text-navy">Upcoming dues (next 7 days)</h3>
              <p className="text-xs text-muted mt-0.5">Installments due within the next week.</p>
            </div>
            <InfoChip color="amber">{upcoming_7_days?.length || 0} Scheduled</InfoChip>
          </div>

          {upcoming_7_days && upcoming_7_days.length > 0 ? (
            <div className="space-y-2.5">
              {upcoming_7_days.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/loans/${item.loan_id}`)}
                  className="p-3.5 bg-surface/60 rounded-btn border border-border flex items-center justify-between gap-3 hover:border-indigo/30 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy text-sm truncate">{item.lender_name}</span>
                      <span className="text-xs text-muted tabular-nums">#{item.installment_no}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted">
                      <span className="tabular-nums">Due {item.due_date}</span>
                      <Badge status={item.status} />
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-semibold text-navy text-sm tabular-nums">
                      ₹{item.balance_due?.toLocaleString('en-IN')}
                    </p>
                    {item.amount_paid > 0 && (
                      <p className="text-[11px] text-muted tabular-nums">
                        ₹{item.amount_paid?.toLocaleString('en-IN')} paid
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No dues in next 7 days"
              message="You are up to date with upcoming weekly installments."
              className="py-8"
            />
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-section-title text-navy">Recent activity</h3>
              <p className="text-xs text-muted mt-0.5">Latest recorded repayments and daily sales.</p>
            </div>
            <InfoChip color="muted">Live Feed</InfoChip>
          </div>

          {recent_activities && recent_activities.length > 0 ? (
            <div className="divide-y divide-border max-h-[380px] overflow-y-auto pr-1">
              {recent_activities.map((act) => {
                const isPayment = act.type === 'payment';
                return (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`shrink-0 w-8 h-8 rounded-btn flex items-center justify-center font-semibold text-xs ${
                          isPayment ? 'bg-green/10 text-green' : 'bg-indigo-tint text-indigo'
                        }`}
                      >
                        {isPayment ? '₹' : '+'}
                      </span>
                      <div className="min-w-0 truncate">
                        <p className="font-medium text-navy truncate">{act.title}</p>
                        <p className="text-xs text-muted truncate">{act.subtitle}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`font-semibold tabular-nums ${isPayment ? 'text-green' : 'text-navy'}`}>
                        {isPayment ? '-' : '+'}₹{act.amount?.toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-muted tabular-nums">{act.date}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No recent activity"
              message="Use + New in the top bar to record a repayment or log today's sales."
              className="py-8"
            />
          )}
        </Card>
      </div>

      {/* 5. Compact Missed-Payment Risk Card with "View details" link to Insights */}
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
