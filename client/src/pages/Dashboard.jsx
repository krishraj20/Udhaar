import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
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
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

// Custom Tooltip for 30-Day Sales vs Expenses vs Profit Area Chart
function CustomSalesTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border-2 border-ink rounded-xl shadow-sticker text-xs font-body">
        <p className="font-heading font-bold text-ink uppercase tracking-wider mb-1.5">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sage border border-ink inline-block" />
              <span>Sales:</span>
            </span>
            <span className="font-bold text-ink">₹{data.sales?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-danger border border-ink inline-block" />
              <span>Expenses:</span>
            </span>
            <span className="font-bold text-danger">₹{data.expenses?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-ink/20 pt-1 mt-1 font-bold">
            <span>Net Profit:</span>
            <span className={data.profit >= 0 ? 'text-ink font-black' : 'text-danger font-black'}>
              ₹{data.profit?.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

// Custom Tooltip for 6-Month Repayments Bar Chart
function CustomMonthlyTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border-2 border-ink rounded-xl shadow-sticker text-xs font-body">
        <p className="font-heading font-bold text-ink uppercase tracking-wider mb-1.5">{data.label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-mustard border border-ink inline-block" />
              <span>Scheduled Due:</span>
            </span>
            <span className="font-bold text-ink">₹{data.due?.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sage border border-ink inline-block" />
              <span>Repaid:</span>
            </span>
            <span className="font-bold text-sage">₹{data.paid?.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

// Custom Tooltip for Donut Chart
function CustomDonutTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className="bg-white p-2.5 border-2 border-ink rounded-xl shadow-sticker text-xs font-body">
        <p className="font-heading font-bold text-ink uppercase tracking-wider">{item.name}</p>
        <p className="text-ink font-black mt-1">₹{Number(item.value).toLocaleString('en-IN')}</p>
      </div>
    );
  }
  return null;
}

export default function Dashboard() {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [riskLoading, setRiskLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Payment Modal & Toast state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [preselectedLoanId, setPreselectedLoanId] = useState('');
  const [toastPayment, setToastPayment] = useState(null);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setRiskLoading(true);
      setError('');
      const [dashRes, riskRes] = await Promise.all([
        fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/ai/risk', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);

      const data = await dashRes.json();
      if (!dashRes.ok) {
        throw new Error(data.error || 'Failed to load dashboard data.');
      }
      setDashboardData(data);

      if (riskRes && riskRes.ok) {
        const riskJson = await riskRes.json();
        setRiskData(riskJson);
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
        <LoadingSkeleton variant="banner" />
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

  const { stats, next_due, debt_free_countdown, overdue_installments, upcoming_7_days, charts, recent_activities } =
    dashboardData || {
      stats: {
        total_borrowed: 0,
        total_repaid: 0,
        total_outstanding: 0,
        active_loans_count: 0,
        today_sales: 0,
        today_expenses: 0,
        today_profit: 0,
        today_has_entry: false,
      },
      next_due: null,
      debt_free_countdown: null,
      overdue_installments: [],
      upcoming_7_days: [],
      charts: {
        last_30_days_sales: [],
        repaid_vs_remaining: [],
        monthly_repayments_6_months: [],
      },
      recent_activities: [],
    };

  // Repaid percentage calculation
  const totalPayableCalc = (stats.total_repaid || 0) + (stats.total_outstanding || 0);
  const repaidPercent =
    totalPayableCalc > 0 ? Math.round(((stats.total_repaid || 0) / totalPayableCalc) * 100) : 0;

  // Donut data with palette: Sage (#9CAF88) and Ink (#26301F)
  const donutData =
    totalPayableCalc > 0
      ? [
          { name: 'Repaid', value: stats.total_repaid || 0, color: '#9CAF88' },
          { name: 'Remaining', value: stats.total_outstanding || 0, color: '#26301F' },
        ]
      : [{ name: 'No Active Debt', value: 1, color: '#E4EBDB' }];

  return (
    <div className="space-y-8 pb-12">
      {/* ── Top Header & Quick Actions ───────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <PageHeader
            title="Dashboard"
            subtitle={`Welcome back, ${user?.name || 'Vendor'}! Here is your loan and sales pulse.`}
            className="mb-0"
          />
        </div>

        {/* Quick Sticker Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleOpenPayModal()}
          >
            + Record Repayment
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/sales')}
          >
            + Log Daily Sales
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/loans')}
          >
            View Loans
          </Button>
        </div>
      </div>

      {/* ── Top Next Due InfoChip ─────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {next_due ? (
          <InfoChip
            color={next_due.is_overdue ? 'danger' : 'mustard'}
            className="text-xs font-bold font-heading uppercase tracking-wider py-1.5 px-4 shadow-sm"
          >
            {next_due.is_overdue
              ? `NEXT DUE: OVERDUE (${next_due.late_days}d) • ₹${next_due.amount?.toLocaleString('en-IN')} (${next_due.lender_name})`
              : `NEXT DUE: ${next_due.due_date} • ₹${next_due.amount?.toLocaleString('en-IN')} (${next_due.lender_name})`}
          </InfoChip>
        ) : (
          <InfoChip
            color="sage"
            className="text-xs font-bold font-heading uppercase tracking-wider py-1.5 px-4"
          >
            NEXT DUE: ALL DUES CLEAR • ₹0
          </InfoChip>
        )}

        <InfoChip color="ink">
          {stats.active_loans_count} Active {stats.active_loans_count === 1 ? 'Loan' : 'Loans'}
        </InfoChip>

        {stats.today_has_entry ? (
          <InfoChip color="sage">
            Today's Net: ₹{stats.today_profit?.toLocaleString('en-IN')}
          </InfoChip>
        ) : (
          <InfoChip color="mustard">
            No sales entry logged today
          </InfoChip>
        )}
      </div>

      {/* ── Critical Overdue Alert Banner ─────────────────────── */}
      {overdue_installments && overdue_installments.length > 0 && (
        <div className="p-4 sm:p-5 bg-danger/10 border-2 border-danger rounded-2xl shadow-sticker flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 mt-0.5">
              <StampBadge
                status="overdue"
                lateDays={overdue_installments[0].late_days}
                className="animate-pulse"
              />
            </div>
            <div>
              <h3 className="font-heading font-black text-danger uppercase tracking-wider text-sm sm:text-base">
                Immediate Action: Overdue Payment Notice
              </h3>
              <p className="text-xs sm:text-sm text-ink/80 mt-1 font-body">
                You have {overdue_installments.length} overdue installment
                {overdue_installments.length > 1 ? 's' : ''} totaling{' '}
                <strong className="text-danger font-black">
                  ₹
                  {overdue_installments
                    .reduce((sum, o) => sum + o.balance_due, 0)
                    .toLocaleString('en-IN')}
                </strong>
                . Oldest is for{' '}
                <span className="font-bold underline">{overdue_installments[0].lender_name}</span> (
                {overdue_installments[0].late_days} days late).
              </p>
            </div>
          </div>
          <div className="shrink-0 w-full sm:w-auto flex justify-end">
            <Button
              variant="danger"
              size="sm"
              onClick={() => handleOpenPayModal(overdue_installments[0].loan_id)}
              className="w-full sm:w-auto"
            >
              Pay Now →
            </Button>
          </div>
        </div>
      )}

      {/* ── Debt-Free Countdown Progress Banner ──────────────── */}
      {debt_free_countdown && (
        <div className="p-4 sm:p-5 bg-white border-2 border-ink rounded-2xl shadow-sticker">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60">
                  Debt-Free Countdown
                </span>
                <button
                  onClick={() => navigate('/insights')}
                  className="text-[10px] font-bold text-ink underline hover:text-sage"
                >
                  Open Smart Insights →
                </button>
              </div>
              <h4 className="font-heading font-black text-lg sm:text-xl text-ink">
                {debt_free_countdown.is_debt_free
                  ? '🎉 100% Debt-Free! All Loans Cleared'
                  : `🎯 ${debt_free_countdown.days_remaining} Days Until 100% Debt-Free`}
              </h4>
              <p className="text-xs text-ink/70 font-body">
                {debt_free_countdown.is_debt_free
                  ? 'You have no outstanding micro-loan balances.'
                  : `Target Finish Date: ${debt_free_countdown.target_date} • ₹${debt_free_countdown.total_paid?.toLocaleString('en-IN')} of ₹${(debt_free_countdown.total_paid + debt_free_countdown.total_outstanding)?.toLocaleString('en-IN')} cleared`}
              </p>
            </div>
            <div className="shrink-0 text-left sm:text-right">
              <span className="font-heading font-black text-2xl text-sage">
                {debt_free_countdown.percentage_paid}%
              </span>
              <span className="block text-[10px] uppercase font-bold tracking-wider text-ink/60">
                Repaid
              </span>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="w-full h-3.5 bg-ink/10 rounded-full border border-ink overflow-hidden p-0.5">
            <div
              className="h-full bg-sage rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(2, debt_free_countdown.percentage_paid || 0))}%` }}
            />
          </div>
        </div>
      )}

      {/* ── 4 Stamp-Card Stats Row ────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Borrowed */}
        <StampCard rotate={false} className="p-5">
          <div className="flex items-center justify-between text-ink/60 mb-1">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest">
              Total Borrowed
            </span>
            <span className="text-xs font-mono font-bold text-ink/40">₹</span>
          </div>
          <p className="font-heading font-black text-2xl text-ink">
            ₹{stats.total_borrowed?.toLocaleString('en-IN')}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-ink/70 border-t border-ink/10 pt-2">
            <span>{stats.active_loans_count} Active Loan{stats.active_loans_count === 1 ? '' : 's'}</span>
            <button
              onClick={() => navigate('/loans')}
              className="font-bold text-ink underline hover:text-sage transition-colors text-[11px]"
            >
              Details
            </button>
          </div>
        </StampCard>

        {/* Total Repaid */}
        <StampCard rotate={false} className="p-5">
          <div className="flex items-center justify-between text-ink/60 mb-1">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest">
              Total Repaid
            </span>
            <span className="text-xs font-mono font-bold text-sage">✔</span>
          </div>
          <p className="font-heading font-black text-2xl text-ink">
            ₹{stats.total_repaid?.toLocaleString('en-IN')}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-ink/70 border-t border-ink/10 pt-2">
            <span>{repaidPercent}% overall cleared</span>
            <div className="w-16 h-2 bg-ink/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-sage rounded-full"
                style={{ width: `${Math.min(100, repaidPercent)}%` }}
              />
            </div>
          </div>
        </StampCard>

        {/* Balance Due */}
        <StampCard rotate={false} className="p-5">
          <div className="flex items-center justify-between text-ink/60 mb-1">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest">
              Balance Due
            </span>
            {overdue_installments?.length > 0 ? (
              <span className="text-[10px] font-bold text-danger uppercase">Alert</span>
            ) : (
              <span className="text-[10px] font-bold text-sage uppercase">Healthy</span>
            )}
          </div>
          <p className="font-heading font-black text-2xl text-ink">
            ₹{stats.total_outstanding?.toLocaleString('en-IN')}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-ink/70 border-t border-ink/10 pt-2">
            <span>
              {overdue_installments?.length > 0
                ? `${overdue_installments.length} Overdue`
                : 'All dues on track'}
            </span>
            <button
              onClick={() => handleOpenPayModal()}
              className="font-bold text-ink underline hover:text-sage transition-colors text-[11px]"
            >
              Pay
            </button>
          </div>
        </StampCard>

        {/* Today's Sales */}
        <StampCard rotate={false} className="p-5">
          <div className="flex items-center justify-between text-ink/60 mb-1">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest">
              Today's Sales
            </span>
            <span className="text-xs font-mono font-bold text-mustard">★</span>
          </div>
          <p className="font-heading font-black text-2xl text-ink">
            ₹{stats.today_sales?.toLocaleString('en-IN')}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-ink/70 border-t border-ink/10 pt-2">
            <span>
              {stats.today_has_entry
                ? `Profit: ₹${stats.today_profit?.toLocaleString('en-IN')}`
                : 'No entry logged'}
            </span>
            <button
              onClick={() => navigate('/sales')}
              className="font-bold text-ink underline hover:text-sage transition-colors text-[11px]"
            >
              {stats.today_has_entry ? 'Edit' : 'Log'}
            </button>
          </div>
        </StampCard>
      </div>

      {/* ── Missed-Payment Risk Prediction Card ───────────────── */}
      <MissedPaymentRiskCard
        risk={riskData}
        loading={riskLoading}
        onLogSales={() => navigate('/sales')}
        onViewInsights={() => navigate('/insights')}
      />

      {/* ── Charts Section (Strict Palette: Sage, Ink, Mustard, Terracotta) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: 30-Day Financial Performance (Area Chart) */}
        <StampCard rotate={false} className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-heading text-subheading font-bold text-ink">
                30-Day Financial Performance
              </h3>
              <p className="text-xs text-ink/60 font-body">
                Daily sales revenue, business expenses, and net profit over time.
              </p>
            </div>
            {/* Chart Legend */}
            <div className="flex items-center gap-3 text-xs font-medium shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-sage border border-ink" />
                <span className="text-ink">Sales</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-danger border border-ink" />
                <span className="text-ink">Expenses</span>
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
                  <linearGradient id="sageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9CAF88" stopOpacity={0.65} />
                    <stop offset="95%" stopColor="#9CAF88" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="dangerGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B5533C" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#B5533C" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#26301F" strokeOpacity={0.12} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#26301F', fontSize: 10 }}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  tick={{ fill: '#26301F', fontSize: 10 }}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip content={<CustomSalesTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="#26301F"
                  strokeWidth={2}
                  fill="url(#sageGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#B5533C"
                  strokeWidth={1.5}
                  fill="url(#dangerGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </StampCard>

        {/* Right: Repaid vs. Remaining (Donut Chart) */}
        <StampCard rotate={false} className="p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-heading text-subheading font-bold text-ink">
              Repayment Progress
            </h3>
            <p className="text-xs text-ink/60 font-body mb-3">
              Total cleared vs outstanding balance.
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
                    outerRadius={86}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {donutData.map((entry, index) => (
                      <Cell
                        key={`donut-cell-${index}`}
                        fill={entry.color}
                        stroke="#26301F"
                        strokeWidth={1.5}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomDonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Centered Percentage Indicator */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-heading font-black text-2xl text-ink leading-tight">
                {repaidPercent}%
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-ink/60">
                Repaid
              </span>
            </div>
          </div>

          {/* Donut Figures Footnote */}
          <div className="grid grid-cols-2 gap-2 border-t border-ink/10 pt-3 text-xs">
            <div className="text-center p-2 rounded-xl bg-sage-soft/40 border border-ink/10">
              <div className="flex items-center justify-center gap-1.5 text-ink/70">
                <span className="w-2.5 h-2.5 rounded-full bg-sage border border-ink" />
                <span className="font-medium text-[11px]">Repaid</span>
              </div>
              <p className="font-heading font-black text-ink mt-0.5 text-sm">
                ₹{stats.total_repaid?.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-center p-2 rounded-xl bg-ink/5 border border-ink/10">
              <div className="flex items-center justify-center gap-1.5 text-ink/70">
                <span className="w-2.5 h-2.5 rounded-full bg-ink border border-ink" />
                <span className="font-medium text-[11px]">Remaining</span>
              </div>
              <p className="font-heading font-black text-ink mt-0.5 text-sm">
                ₹{stats.total_outstanding?.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </StampCard>
      </div>

      {/* ── 6-Month Monthly Repayments Bar Chart ──────────────── */}
      <StampCard rotate={false} className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-heading text-subheading font-bold text-ink">
              6-Month Repayments Schedule
            </h3>
            <p className="text-xs text-ink/60 font-body">
              Scheduled installment amounts due vs repayments made across 6 months.
            </p>
          </div>
          {/* Bar Legend */}
          <div className="flex items-center gap-4 text-xs font-medium shrink-0">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-mustard border border-ink" />
              <span className="text-ink">Scheduled Due</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sage border border-ink" />
              <span className="text-ink">Repaid</span>
            </span>
          </div>
        </div>

        <div className="w-full h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.monthly_repayments_6_months || []}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#26301F" strokeOpacity={0.12} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#26301F', fontSize: 11 }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#26301F', fontSize: 10 }}
                tickLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip content={<CustomMonthlyTooltip />} />
              <Bar dataKey="due" name="Due" fill="#E3B448" radius={[4, 4, 0, 0]} />
              <Bar dataKey="paid" name="Paid" fill="#9CAF88" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </StampCard>

      {/* ── Upcoming Dues (Next 7 Days) & Recent Activity Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Dues (Next 7 Days) */}
        <StampCard rotate={false} className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-subheading font-bold text-ink">
                Upcoming Dues (Next 7 Days)
              </h3>
              <p className="text-xs text-ink/60 font-body">
                Installments needing attention in the coming week.
              </p>
            </div>
            <InfoChip color="mustard">{upcoming_7_days?.length || 0} Scheduled</InfoChip>
          </div>

          {upcoming_7_days && upcoming_7_days.length > 0 ? (
            <div className="space-y-3">
              {upcoming_7_days.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-white rounded-xl border border-ink/20 shadow-sm flex items-center justify-between gap-3 hover:border-sage transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-bold text-ink text-sm truncate">
                        {item.lender_name}
                      </span>
                      <span className="text-[10px] text-ink/50 uppercase font-mono">
                        Inst. #{item.installment_no}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-ink/70">
                      <span>Due: <strong>{item.due_date}</strong></span>
                      <span>•</span>
                      <StampBadge status={item.status} className="scale-75 origin-left" />
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <p className="font-heading font-black text-ink text-sm">
                        ₹{item.balance_due?.toLocaleString('en-IN')}
                      </p>
                      {item.amount_paid > 0 && (
                        <p className="text-[10px] text-ink/50">
                          ₹{item.amount_paid?.toLocaleString('en-IN')} paid
                        </p>
                      )}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleOpenPayModal(item.loan_id)}
                      className="px-3 py-1 text-[11px]"
                    >
                      Pay
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center bg-sage-soft/30 rounded-xl border border-dashed border-ink/20">
              <span className="text-2xl mb-1 block">🎉</span>
              <p className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
                No Dues in Next 7 Days
              </p>
              <p className="text-xs text-ink/60 mt-1">
                You are completely up to date with your upcoming weekly installments.
              </p>
            </div>
          )}
        </StampCard>

        {/* Recent Activity (Last 10 Payments & Sales) */}
        <StampCard rotate={false} className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-subheading font-bold text-ink">
                Recent Activity
              </h3>
              <p className="text-xs text-ink/60 font-body">
                Last 10 recorded repayments and daily sales.
              </p>
            </div>
            <InfoChip color="ink">Live Feed</InfoChip>
          </div>

          {recent_activities && recent_activities.length > 0 ? (
            <div className="divide-y divide-ink/10 max-h-[380px] overflow-y-auto pr-1">
              {recent_activities.map((act) => {
                const isPayment = act.type === 'payment';
                return (
                  <div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`shrink-0 w-7 h-7 rounded-lg border border-ink flex items-center justify-center font-bold text-xs ${
                          isPayment ? 'bg-sage-soft text-ink' : 'bg-mustard/20 text-ink'
                        }`}
                      >
                        {isPayment ? '₹' : '★'}
                      </span>
                      <div className="min-w-0 truncate">
                        <p className="font-heading font-bold text-ink truncate text-xs">
                          {act.title}
                        </p>
                        <p className="text-[11px] text-ink/60 truncate">{act.subtitle}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-heading font-black text-xs ${
                          isPayment ? 'text-sage' : 'text-ink'
                        }`}
                      >
                        {isPayment ? '-' : '+'}₹{act.amount?.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-ink/50 font-mono">{act.date}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center bg-ink/5 rounded-xl border border-dashed border-ink/20">
              <span className="text-2xl mb-1 block">📝</span>
              <p className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
                No Recent Activity
              </p>
              <p className="text-xs text-ink/60 mt-1">
                Record your first repayment or log today's sales to view real-time feed.
              </p>
            </div>
          )}
        </StampCard>
      </div>

      {/* ── Record Payment Modal ─────────────────────────────── */}
      <RecordPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        preselectedLoanId={preselectedLoanId}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* ── Tactile PAID Stamp Toast Confirmation ────────────── */}
      <PaidStampToast
        payment={toastPayment}
        onClose={() => setToastPayment(null)}
      />
    </div>
  );
}
