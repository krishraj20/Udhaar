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
import MissedPaymentRiskCard from '../components/MissedPaymentRiskCard';

export default function Insights() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [riskLoading, setRiskLoading] = useState(true);

  // What-if planner slider state
  const [extraDailySales, setExtraDailySales] = useState(500);
  const [projectionResult, setProjectionResult] = useState(null);
  const [projecting, setProjecting] = useState(false);

  // Early repayment form state
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [repayMode, setRepayMode] = useState('extra'); // 'extra' | 'lump_sum'
  const [extraMonthlyAmount, setExtraMonthlyAmount] = useState('500');
  const [targetPayoffDate, setTargetPayoffDate] = useState('');
  const [repaymentResult, setRepaymentResult] = useState(null);
  const [calculatingRepayment, setCalculatingRepayment] = useState(false);

  // Fetch full insights
  const fetchInsights = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      setRiskLoading(true);
      setError('');
      const [res, riskRes] = await Promise.all([
        fetch('/api/insights', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/ai/risk', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load smart insights.');
      }
      setData(json);
      setProjectionResult(json.projection);
      if (json.active_loans && json.active_loans.length > 0) {
        setSelectedLoanId(String(json.active_loans[0].id));
      }
      if (riskRes && riskRes.ok) {
        const riskJson = await riskRes.json();
        setRiskData(riskJson);
      }
    } catch (err) {
      console.error('Insights load error:', err);
      setError(err.message || 'Unable to connect to server.');
    } finally {
      setLoading(false);
      setRiskLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // Recalculate projection when slider moves
  const handleSliderChange = async (value) => {
    const num = Number(value);
    setExtraDailySales(num);
    if (!token) return;
    setProjecting(true);
    try {
      const res = await fetch('/api/insights/projection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ extra_daily_sales: num }),
      });
      const result = await res.json();
      if (res.ok) {
        setProjectionResult(result);
      }
    } catch (err) {
      console.error('Projection calculation failed:', err);
    } finally {
      setProjecting(false);
    }
  };

  // Calculate early repayment
  const handleCalculateEarlyRepay = async (e) => {
    if (e) e.preventDefault();
    if (!token) return;
    setCalculatingRepayment(true);
    try {
      const payload = {
        loan_id: selectedLoanId || undefined,
        extra_monthly_amount: repayMode === 'extra' ? Number(extraMonthlyAmount) || 0 : undefined,
        target_payoff_date: repayMode === 'lump_sum' && targetPayoffDate ? targetPayoffDate : undefined,
      };

      const res = await fetch('/api/insights/early-repayment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to calculate early repayment.');
      }
      setRepaymentResult(result);
    } catch (err) {
      console.error('Early repayment calculation failed:', err);
    } finally {
      setCalculatingRepayment(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="banner" />
        <LoadingSkeleton variant="stat" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LoadingSkeleton variant="card" count={2} />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="py-12">
        <EmptyState
          title="Could Not Load Insights"
          message={error}
          actionLabel="Retry"
          onAction={fetchInsights}
        />
      </div>
    );
  }

  const { affordability, repayment_score, debt_free_countdown, active_loans } = data || {};
  const { score, label: scoreLabel, breakdown, tips } = repayment_score || {
    score: 0,
    label: 'Risky',
    breakdown: {},
    tips: [],
  };

  // Affordability badge colors
  const affordColor =
    affordability?.level === 'safe'
      ? 'sage'
      : affordability?.level === 'watch'
        ? 'mustard'
        : 'danger';

  // Affordability marker position (clamped 0% to 100%)
  const affordMarkerPercent = Math.min(100, Math.max(0, affordability?.ratio || 0));

  return (
    <div className="space-y-8 pb-12">
      {/* ── Top Header ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <PageHeader
            title="Smart Insights"
            subtitle="Plain-language intelligence for your micro-loans, profit margin, and credit health."
            className="mb-0"
          />
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/dashboard')}
          >
            ← Dashboard
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/sales')}
          >
            + Log Sales
          </Button>
        </div>
      </div>

      {/* ── Summary InfoChips ─────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <InfoChip color={affordColor} className="font-heading font-bold uppercase tracking-wider text-xs">
          Affordability: {affordability?.level_label || 'Safe'} ({affordability?.ratio || 0}%)
        </InfoChip>

        <InfoChip
          color={score >= 80 ? 'sage' : score >= 65 ? 'sage' : score >= 50 ? 'mustard' : 'danger'}
          className="font-heading font-bold uppercase tracking-wider text-xs"
        >
          Repayment Score: {score}/100 • {scoreLabel}
        </InfoChip>

        <InfoChip color="ink" className="font-heading font-bold uppercase tracking-wider text-xs">
          {debt_free_countdown?.is_debt_free
            ? 'Debt Status: 100% Clear'
            : `Countdown: ${debt_free_countdown?.days_remaining || 0} Days`}
        </InfoChip>

        {riskData?.status === 'ok' && (
          <InfoChip
            color={riskData.level === 'High' ? 'danger' : riskData.level === 'Medium' ? 'mustard' : 'sage'}
            className="font-heading font-bold uppercase tracking-wider text-xs"
          >
            Missed-Payment Risk: {riskData.percent}% • {riskData.level}
          </InfoChip>
        )}
      </div>

      {/* ── 1. Debt-Free Countdown Banner ─────────────────────── */}
      <StampCard rotate={false} className="p-6 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60 block mb-1">
              Freedom Milestone
            </span>
            <h3 className="font-heading font-black text-2xl md:text-3xl text-ink">
              {debt_free_countdown?.is_debt_free
                ? '🎉 Congratulations! You are 100% Debt-Free'
                : `🎯 ${debt_free_countdown?.days_remaining} Days Until 100% Debt-Free`}
            </h3>
            <p className="text-xs md:text-sm text-ink/70 font-body mt-1">
              {debt_free_countdown?.is_debt_free
                ? 'You have zero active loan balances. All borrowed funds are fully cleared!'
                : `Target Finish Date: ${debt_free_countdown?.target_date} • Based on current regular installments`}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <span className="font-heading font-black text-3xl md:text-4xl text-sage">
              {debt_free_countdown?.percentage_paid}%
            </span>
            <span className="block text-[10px] uppercase font-bold tracking-wider text-ink/60">
              Debt Cleared
            </span>
          </div>
        </div>

        {/* Big Tactile Progress Bar */}
        <div className="w-full h-5 bg-ink/10 rounded-full border-2 border-ink overflow-hidden p-0.5">
          <div
            className="h-full bg-sage rounded-full transition-all duration-700"
            style={{ width: `${Math.min(100, Math.max(2, debt_free_countdown?.percentage_paid || 0))}%` }}
          />
        </div>

        {/* Milestone Footnote Figures */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-ink/10 text-xs">
          <div>
            <span className="text-ink/60 block text-[11px]">Total Paid So Far</span>
            <strong className="font-heading font-bold text-ink text-sm">
              ₹{debt_free_countdown?.total_paid?.toLocaleString('en-IN')}
            </strong>
          </div>
          <div>
            <span className="text-ink/60 block text-[11px]">Remaining Debt</span>
            <strong className="font-heading font-bold text-ink text-sm">
              ₹{debt_free_countdown?.total_outstanding?.toLocaleString('en-IN')}
            </strong>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-ink/60 block text-[11px]">Milestone Target</span>
            <strong className="font-heading font-bold text-ink text-sm">
              {debt_free_countdown?.target_date || 'All Clear'}
            </strong>
          </div>
        </div>
      </StampCard>

      {/* ── 2. Affordability Gauge & Repayment Score Grid ─────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Affordability Gauge */}
        <StampCard rotate={false} className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-heading text-subheading font-bold text-ink">
                Loan Affordability Meter
              </h3>
              <StampBadge
                status={
                  affordability?.level === 'safe'
                    ? 'paid'
                    : affordability?.level === 'watch'
                      ? 'pending'
                      : 'overdue'
                }
                label={affordability?.level?.toUpperCase()}
              />
            </div>
            <p className="text-xs text-ink/60 font-body mb-6">
              Shows how much of your hard-earned weekly profit is consumed by micro-loan installments.
            </p>

            {/* Visual Segmented Meter */}
            <div className="mb-4">
              <div className="flex justify-between text-[11px] font-heading font-bold uppercase tracking-wider text-ink/70 mb-1.5">
                <span>0%</span>
                <span className="text-sage">Safe (&lt;30%)</span>
                <span className="text-mustard">Watch (30-50%)</span>
                <span className="text-danger">Risky (&gt;50%)</span>
                <span>100%</span>
              </div>

              {/* Segmented Gradient Bar */}
              <div className="relative w-full h-4 bg-ink/10 rounded-full border-2 border-ink overflow-hidden flex">
                <div className="w-[30%] bg-sage h-full border-r border-ink/40" title="Safe zone" />
                <div className="w-[20%] bg-mustard h-full border-r border-ink/40" title="Watch zone" />
                <div className="w-[50%] bg-danger/80 h-full" title="Risky zone" />
              </div>

              {/* Needle Indicator */}
              <div className="relative w-full h-4 mt-1">
                <div
                  className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${Math.min(98, Math.max(2, affordMarkerPercent))}%` }}
                >
                  <span className="w-0 h-0 border-x-4 border-x-transparent border-b-6 border-b-ink inline-block" />
                  <span className="text-[10px] font-heading font-black text-ink">
                    {affordMarkerPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* Plain-Language Message Callout */}
            <div
              className={`p-4 rounded-xl border-2 mt-4 ${affordability?.level === 'safe'
                  ? 'bg-sage-soft/70 border-sage text-ink'
                  : affordability?.level === 'watch'
                    ? 'bg-mustard/15 border-mustard text-ink'
                    : 'bg-danger/10 border-danger text-ink'
                }`}
            >
              <p className="text-sm font-medium font-body leading-relaxed">
                {affordability?.message}
              </p>
            </div>
          </div>

          {/* Key Metric Chips */}
          <div className="grid grid-cols-2 gap-3 border-t border-ink/10 pt-4 mt-6 text-xs">
            <div className="p-2.5 rounded-xl bg-ink/5 border border-ink/10">
              <span className="text-ink/60 text-[11px] block">Weekly Loan Dues</span>
              <p className="font-heading font-black text-ink text-base mt-0.5">
                ₹{affordability?.weekly_installment?.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-ink/5 border border-ink/10">
              <span className="text-ink/60 text-[11px] block">Weekly Net Profit</span>
              <p className="font-heading font-black text-ink text-base mt-0.5">
                ₹{affordability?.weekly_profit?.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </StampCard>

        {/* Right: Repayment Score & Breakdown */}
        <StampCard rotate={false} className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-heading text-subheading font-bold text-ink">
                Vendor Repayment Score
              </h3>
              <span className="text-[10px] uppercase font-mono font-bold text-ink/50">
                Scale 0–100
              </span>
            </div>
            <p className="text-xs text-ink/60 font-body mb-4">
              Your overall creditworthiness based on on-time payments, delays, and bookkeeping consistency.
            </p>

            {/* Big Rubber-Stamp Style Badge */}
            <div className="my-3 text-center">
              <div
                className={`inline-block border-4 border-double rounded-2xl px-6 py-3 transform -rotate-1 ${score >= 80
                    ? 'border-sage text-ink bg-sage-soft/50 shadow-sm'
                    : score >= 65
                      ? 'border-sage text-ink bg-sage-soft/30'
                      : score >= 50
                        ? 'border-mustard text-ink bg-mustard/15'
                        : 'border-danger text-danger bg-danger/10'
                  }`}
              >
                <div className="text-[9px] font-heading font-bold uppercase tracking-widest text-ink/60">
                  ★ VENDOR CREDIT SCORE ★
                </div>
                <div className="font-heading font-black text-4xl leading-tight text-ink">
                  {score} <span className="text-lg text-ink/50 font-normal">/ 100</span>
                </div>
                <div className="text-xs font-heading font-bold uppercase tracking-wider text-ink">
                  {scoreLabel}
                </div>
              </div>
            </div>

            {/* 5-Factor Score Breakdown */}
            <div className="space-y-2.5 mt-4 text-xs">
              {/* Factor 1: On-time */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-ink">
                    1. On-Time Payment Rate (40%)
                  </span>
                  <span className="font-heading font-bold text-ink">
                    {breakdown?.on_time_rate?.score || 0} / 40 pts
                  </span>
                </div>
                <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sage rounded-full"
                    style={{ width: `${((breakdown?.on_time_rate?.score || 0) / 40) * 100}%` }}
                  />
                </div>
              </div>

              {/* Factor 2: Payment Delay */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-ink">
                    2. Payment Delay Record (20%)
                  </span>
                  <span className="font-heading font-bold text-ink">
                    {breakdown?.average_delay?.score || 0} / 20 pts
                  </span>
                </div>
                <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sage rounded-full"
                    style={{ width: `${((breakdown?.average_delay?.score || 0) / 20) * 100}%` }}
                  />
                </div>
              </div>

              {/* Factor 3: Loan Health */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-ink">
                    3. Loan Completion & Health (20%)
                  </span>
                  <span className="font-heading font-bold text-ink">
                    {breakdown?.loan_health?.score || 0} / 20 pts
                  </span>
                </div>
                <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sage rounded-full"
                    style={{ width: `${((breakdown?.loan_health?.score || 0) / 20) * 100}%` }}
                  />
                </div>
              </div>

              {/* Factor 4: Sales Consistency */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-ink">
                    4. Sales Logging Consistency (10%)
                  </span>
                  <span className="font-heading font-bold text-ink">
                    {breakdown?.sales_consistency?.score || 0} / 10 pts
                  </span>
                </div>
                <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-mustard rounded-full"
                    style={{ width: `${((breakdown?.sales_consistency?.score || 0) / 10) * 100}%` }}
                  />
                </div>
              </div>

              {/* Factor 5: Account Age */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-ink">
                    5. Account Age (10%)
                  </span>
                  <span className="font-heading font-bold text-ink">
                    {breakdown?.account_age?.score || 0} / 10 pts
                  </span>
                </div>
                <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ink/40 rounded-full"
                    style={{ width: `${((breakdown?.account_age?.score || 0) / 10) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Tips to Improve */}
          {tips && tips.length > 0 && (
            <div className="mt-5 p-3 bg-sage-soft/50 rounded-xl border border-ink/15 text-xs">
              <span className="font-heading font-bold uppercase tracking-wider text-[10px] text-ink block mb-1">
                💡 Tip to Improve Score:
              </span>
              <p className="text-ink/80 font-body">{tips[0]}</p>
            </div>
          )}
        </StampCard>
      </div>

      {/* ── 3. Missed-Payment Risk Gauge & Factor Breakdown ───── */}
      <MissedPaymentRiskCard
        risk={riskData}
        loading={riskLoading}
        detailed={true}
        onLogSales={() => navigate('/sales')}
      />

      {/* ── 4. What-if Planner & Early Repayment Calculator ───── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: What-if Planner (Slider) */}
        <StampCard rotate={false} className="p-6">
          <div className="mb-4">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-mustard bg-ink px-2 py-0.5 rounded-full inline-block mb-1">
              Interactive Planner
            </span>
            <h3 className="font-heading text-subheading font-bold text-ink">
              “If I Sell ₹X More per Day…”
            </h3>
            <p className="text-xs text-ink/60 font-body">
              Move the slider to see how boosting daily sales can drastically pull forward your debt-free date.
            </p>
          </div>

          {/* Slider Control */}
          <div className="space-y-3 bg-bg/80 p-4 rounded-xl border-2 border-ink">
            <div className="flex items-center justify-between">
              <label htmlFor="sales-slider" className="font-heading text-xs font-bold uppercase text-ink">
                Extra Daily Sales
              </label>
              <span className="font-heading font-black text-lg text-ink">
                +₹{extraDailySales.toLocaleString('en-IN')} / day
              </span>
            </div>

            <input
              id="sales-slider"
              type="range"
              min="0"
              max="5000"
              step="100"
              value={extraDailySales}
              onChange={(e) => handleSliderChange(e.target.value)}
              className="w-full accent-sage cursor-pointer h-2 bg-ink/20 rounded-lg"
            />

            <div className="flex justify-between text-[10px] text-ink/50 font-mono">
              <span>+₹0</span>
              <span>+₹2,500</span>
              <span>+₹5,000</span>
            </div>
          </div>

          {/* Dynamic Reactive Result Card */}
          {projectionResult && (
            <div className="mt-5 p-4 rounded-xl border-2 border-ink bg-white shadow-sticker space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-ink">
                  Projected Acceleration
                </span>
                {projectionResult.days_saved > 0 ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-heading font-bold bg-sage text-ink border border-ink">
                    ⚡ {projectionResult.days_saved} Days Sooner
                  </span>
                ) : (
                  <span className="text-xs text-ink/50 font-mono">Standard Timeline</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-ink/60 text-[11px] block">Extra Daily Profit</span>
                  <strong className="font-heading font-bold text-ink text-sm">
                    +₹{projectionResult.extra_daily_profit?.toLocaleString('en-IN')} / day
                  </strong>
                </div>
                <div>
                  <span className="text-ink/60 text-[11px] block">New Debt-Free Date</span>
                  <strong className="font-heading font-bold text-sage text-sm">
                    {projectionResult.new_debt_free_date}
                  </strong>
                </div>
              </div>

              <div className="border-t border-ink/15 pt-3 text-xs text-ink/80 font-body leading-relaxed bg-sage-soft/30 -mx-4 -mb-4 p-3 rounded-b-lg">
                {projectionResult.summary}
              </div>
            </div>
          )}
        </StampCard>

        {/* Right: Early Repayment Calculator */}
        <StampCard rotate={false} className="p-6">
          <div className="mb-4">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60 block mb-1">
              Interest Saver
            </span>
            <h3 className="font-heading text-subheading font-bold text-ink">
              Early Repayment Calculator
            </h3>
            <p className="text-xs text-ink/60 font-body">
              Calculate exact interest saved and shortened end date by prepaying extra.
            </p>
          </div>

          <form onSubmit={handleCalculateEarlyRepay} className="space-y-4">
            {/* Select Active Loan */}
            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Select Loan
              </label>
              <select
                value={selectedLoanId}
                onChange={(e) => setSelectedLoanId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink text-xs font-medium focus:border-sage focus:ring-1 focus:ring-sage"
              >
                {active_loans && active_loans.length > 0 ? (
                  active_loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                    </option>
                  ))
                ) : (
                  <option value="">No active loans available</option>
                )}
              </select>
            </div>

            {/* Mode Toggle: Extra per installment vs Target Payoff Date */}
            <div className="flex rounded-full border border-ink p-1 bg-ink/5">
              <button
                type="button"
                onClick={() => setRepayMode('extra')}
                className={`flex-1 py-1 text-xs font-heading font-bold rounded-full transition-colors ${repayMode === 'extra' ? 'bg-sage text-ink shadow-sm' : 'text-ink/60 hover:text-ink'
                  }`}
              >
                + Extra Per Installment
              </button>
              <button
                type="button"
                onClick={() => setRepayMode('lump_sum')}
                className={`flex-1 py-1 text-xs font-heading font-bold rounded-full transition-colors ${repayMode === 'lump_sum' ? 'bg-sage text-ink shadow-sm' : 'text-ink/60 hover:text-ink'
                  }`}
              >
                Target Payoff Date
              </button>
            </div>

            {/* Input fields based on mode */}
            {repayMode === 'extra' ? (
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Extra Amount per Installment (₹)
                </label>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={extraMonthlyAmount}
                  onChange={(e) => setExtraMonthlyAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink text-xs font-medium focus:border-sage focus:ring-1 focus:ring-sage"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Target Finish Date
                </label>
                <input
                  type="date"
                  value={targetPayoffDate}
                  onChange={(e) => setTargetPayoffDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink text-xs font-medium focus:border-sage focus:ring-1 focus:ring-sage"
                />
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={calculatingRepayment || !selectedLoanId}
              className="w-full"
            >
              {calculatingRepayment ? 'Calculating…' : 'Calculate Savings →'}
            </Button>
          </form>

          {/* Repayment Calculation Result Card */}
          {repaymentResult && (
            <div className="mt-4 p-4 rounded-xl border-2 border-ink bg-sage-soft/40 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-heading font-bold text-ink uppercase tracking-wider">
                  Calculation Results
                </span>
                <span className="font-heading font-black text-sage text-sm">
                  ₹{repaymentResult.interest_saved?.toLocaleString('en-IN')} Saved
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-ink/60 text-[11px] block">Installments Saved</span>
                  <strong className="font-heading font-bold text-ink">
                    {repaymentResult.months_saved} installment(s)
                  </strong>
                </div>
                <div>
                  <span className="text-ink/60 text-[11px] block">New End Date</span>
                  <strong className="font-heading font-bold text-ink">
                    {repaymentResult.new_end_date}
                  </strong>
                </div>
              </div>
              <p className="border-t border-ink/10 pt-2 text-[11px] text-ink/80 leading-relaxed font-body">
                {repaymentResult.summary}
              </p>
            </div>
          )}
        </StampCard>
      </div>
    </div>
  );
}
