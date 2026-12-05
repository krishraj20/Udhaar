import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Tabs from '../components/Tabs';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import MissedPaymentRiskCard from '../components/MissedPaymentRiskCard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

function CustomForecastTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const row = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-border rounded-card shadow-dropdown text-xs">
        <p className="font-semibold text-navy mb-1.5">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2 h-2 rounded-full bg-sage inline-block" />
              <span>Scheduled Due</span>
            </span>
            <span className="font-semibold text-navy tabular-nums">
              ₹{(row.due || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2 h-2 rounded-full bg-indigo inline-block" />
              <span>Repaid</span>
            </span>
            <span className="font-semibold text-indigo tabular-nums">
              ₹{(row.paid || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export default function Insights() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const hasLoaded = useRef(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [monthlyForecast, setMonthlyForecast] = useState([]);
  const [riskData, setRiskData] = useState(null);
  const [riskLoading, setRiskLoading] = useState(true);

  const [extraDailySales, setExtraDailySales] = useState(500);
  const [projectionResult, setProjectionResult] = useState(null);

  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [repayMode, setRepayMode] = useState('extra');
  const [extraMonthlyAmount, setExtraMonthlyAmount] = useState('500');
  const [targetPayoffDate, setTargetPayoffDate] = useState('');
  const [repaymentResult, setRepaymentResult] = useState(null);
  const [calculatingRepayment, setCalculatingRepayment] = useState(false);

  const fetchInsights = useCallback(async () => {
    if (!token) return;
    try {
      if (!hasLoaded.current) setLoading(true);
      setRiskLoading(true);
      setError('');
      const [res, riskRes, dashRes] = await Promise.all([
        fetch('/api/insights', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/ai/risk', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
        fetch('/api/dashboard', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load smart insights.');

      setData(json);
      setProjectionResult(json.projection);
      if (json.active_loans && json.active_loans.length > 0) {
        setSelectedLoanId((prev) => prev || String(json.active_loans[0].id));
      }
      if (riskRes && riskRes.ok) {
        setRiskData(await riskRes.json());
      }
      if (dashRes && dashRes.ok) {
        const dashJson = await dashRes.json();
        setMonthlyForecast(dashJson.charts?.monthly_repayments_6_months || []);
      }
      hasLoaded.current = true;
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
    const onUpdated = () => fetchInsights();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchInsights]);

  const handleSliderChange = async (value) => {
    const num = Number(value);
    setExtraDailySales(num);
    if (!token) return;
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
      if (res.ok) setProjectionResult(result);
    } catch (err) {
      console.error('Projection calculation failed:', err);
    }
  };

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
      if (!res.ok) throw new Error(result.error || 'Failed to calculate early repayment.');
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
        <LoadingSkeleton variant="card" count={2} />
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

  const affordColor =
    affordability?.level === 'safe'
      ? 'green'
      : affordability?.level === 'watch'
        ? 'amber'
        : 'red';

  const affordMarkerPercent = Math.min(100, Math.max(0, affordability?.ratio || 0));

  const riskTab = (
    <MissedPaymentRiskCard
      risk={riskData}
      loading={riskLoading}
      detailed={true}
      onLogSales={() => navigate('/sales')}
    />
  );

  const forecastTab = (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-medium text-muted block mb-1">Debt-Free Forecast</span>
            <h3 className="text-xl font-semibold text-navy">
              {debt_free_countdown?.is_debt_free
                ? 'Congratulations — You are 100% Debt-Free'
                : `${debt_free_countdown?.days_remaining || 0} Days Until Debt-Free`}
            </h3>
            <p className="text-sm text-muted mt-0.5">
              {debt_free_countdown?.is_debt_free
                ? 'You have zero active loan balances.'
                : `Target Finish Date: ${debt_free_countdown?.target_date} · Based on scheduled installments`}
            </p>
          </div>

          <div className="shrink-0 text-left md:text-right">
            <span className="text-3xl font-semibold text-indigo tabular-nums">
              {debt_free_countdown?.percentage_paid || 0}%
            </span>
            <span className="block text-xs text-muted">Debt Cleared</span>
          </div>
        </div>

        <div className="w-full h-3 bg-surface rounded-full border border-border overflow-hidden">
          <div
            className="h-full bg-indigo rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(2, debt_free_countdown?.percentage_paid || 0))}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-border text-sm">
          <div>
            <span className="text-muted text-xs block">Total Paid So Far</span>
            <strong className="font-semibold text-navy tabular-nums">
              ₹{(debt_free_countdown?.total_paid || 0).toLocaleString('en-IN')}
            </strong>
          </div>
          <div>
            <span className="text-muted text-xs block">Remaining Debt</span>
            <strong className="font-semibold text-navy tabular-nums">
              ₹{(debt_free_countdown?.total_outstanding || 0).toLocaleString('en-IN')}
            </strong>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-muted text-xs block">Milestone Target</span>
            <strong className="font-semibold text-navy tabular-nums">
              {debt_free_countdown?.target_date || 'All Clear'}
            </strong>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-section-title text-navy">6-Month Repayment Forecast</h3>
            <p className="text-xs text-muted mt-0.5">
              Scheduled installment amounts due vs repayments completed across past and upcoming months.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium shrink-0">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2.5 h-2.5 rounded-full bg-sage inline-block" />
              Scheduled Due
            </span>
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo inline-block" />
              Repaid
            </span>
          </div>
        </div>

        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyForecast} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E8EE" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#5B6B7F', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#E3E8EE' }} />
              <YAxis
                tick={{ fill: '#5B6B7F', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip content={<CustomForecastTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#5B6B7F' }} />
              <Bar dataKey="due" name="Scheduled Due" fill="#9CAF88" radius={[4, 4, 0, 0]} />
              <Bar dataKey="paid" name="Repaid" fill="#4F46E5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );

  const affordabilityAndScoreTab = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-section-title text-navy">Loan Affordability Meter</h3>
            <Badge
              status={
                affordability?.level === 'safe'
                  ? 'paid'
                  : affordability?.level === 'watch'
                    ? 'pending'
                    : 'overdue'
              }
              label={affordability?.level_label || affordability?.level}
            />
          </div>
          <p className="text-xs text-muted mb-6">
            Share of your weekly net profit going toward scheduled micro-loan installments.
          </p>

          <div className="mb-4">
            <div className="flex justify-between text-xs font-medium text-muted mb-2">
              <span>0%</span>
              <span className="text-green">Safe (&lt;30%)</span>
              <span className="text-amber">Watch (30–50%)</span>
              <span className="text-red">Risky (&gt;50%)</span>
              <span>100%</span>
            </div>

            <div className="relative w-full h-3.5 bg-surface rounded-full border border-border overflow-hidden flex">
              <div className="w-[30%] bg-green h-full border-r border-white" title="Safe zone" />
              <div className="w-[20%] bg-amber h-full border-r border-white" title="Watch zone" />
              <div className="w-[50%] bg-red/85 h-full" title="Risky zone" />
            </div>

            <div className="relative w-full h-5 mt-1">
              <div
                className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${Math.min(98, Math.max(2, affordMarkerPercent))}%` }}
              >
                <span className="w-0 h-0 border-x-4 border-x-transparent border-b-[6px] border-b-navy inline-block" />
                <span className="text-xs font-semibold text-navy tabular-nums">
                  {affordMarkerPercent}%
                </span>
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-btn border mt-4 text-sm leading-relaxed ${
              affordability?.level === 'safe'
                ? 'bg-green/8 border-green/20 text-navy'
                : affordability?.level === 'watch'
                  ? 'bg-amber/8 border-amber/20 text-navy'
                  : 'bg-red/8 border-red/20 text-navy'
            }`}
          >
            {affordability?.message}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 mt-6">
          <div className="p-3 rounded-btn bg-surface border border-border">
            <span className="text-muted text-xs block">Weekly Loan Dues</span>
            <p className="font-semibold text-navy text-base tabular-nums mt-0.5">
              ₹{(affordability?.weekly_installment || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-3 rounded-btn bg-surface border border-border">
            <span className="text-muted text-xs block">Weekly Net Profit</span>
            <p className="font-semibold text-navy text-base tabular-nums mt-0.5">
              ₹{(affordability?.weekly_profit || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-section-title text-navy">Vendor Repayment Score</h3>
            <span className="text-xs font-medium text-muted">Scale 0–100</span>
          </div>
          <p className="text-xs text-muted mb-4">
            Creditworthiness calculated from on-time payments, delays, and sales consistency.
          </p>

          <div className="my-4 p-4 rounded-card bg-surface border border-border flex items-center justify-between">
            <div>
              <span className="text-xs text-muted uppercase tracking-wider font-medium block">
                Repayment Score
              </span>
              <div className="text-3xl font-semibold text-navy tabular-nums mt-0.5">
                {score} <span className="text-base text-muted font-normal">/ 100</span>
              </div>
            </div>
            <Badge
              status={score >= 65 ? 'paid' : score >= 50 ? 'pending' : 'overdue'}
              label={scoreLabel}
            />
          </div>

          <div className="space-y-3 mt-4 text-xs">
            {[
              { label: '1. On-Time Payment Rate (40%)', val: breakdown?.on_time_rate?.score || 0, max: 40, color: 'bg-green' },
              { label: '2. Payment Delay Record (20%)', val: breakdown?.average_delay?.score || 0, max: 20, color: 'bg-green' },
              { label: '3. Loan Completion & Health (20%)', val: breakdown?.loan_health?.score || 0, max: 20, color: 'bg-indigo' },
              { label: '4. Sales Logging Consistency (10%)', val: breakdown?.sales_consistency?.score || 0, max: 10, color: 'bg-sage' },
              { label: '5. Account Age (10%)', val: breakdown?.account_age?.score || 0, max: 10, color: 'bg-muted' },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-navy">{item.label}</span>
                  <span className="font-semibold text-navy tabular-nums">
                    {item.val} / {item.max}
                  </span>
                </div>
                <div className="w-full h-2 bg-surface rounded-full overflow-hidden border border-border">
                  <div
                    className={`h-full ${item.color} rounded-full`}
                    style={{ width: `${(item.val / item.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {tips && tips.length > 0 && (
          <div className="mt-5 p-3.5 bg-surface rounded-btn border border-border text-xs">
            <span className="font-semibold text-navy block mb-0.5">Tip to improve score</span>
            <p className="text-muted">{tips[0]}</p>
          </div>
        )}
      </Card>
    </div>
  );

  const whatIfAndEarlyTab = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <div className="mb-4">
          <InfoChip color="indigo" className="mb-2">Interactive Planner</InfoChip>
          <h3 className="text-section-title text-navy">“If I Sell ₹X More per Day…”</h3>
          <p className="text-xs text-muted mt-0.5">
            Adjust daily extra sales to see how much earlier you can become debt-free.
          </p>
        </div>

        <div className="space-y-3 bg-surface p-4 rounded-card border border-border">
          <div className="flex items-center justify-between">
            <label htmlFor="sales-slider" className="text-xs font-semibold uppercase tracking-wider text-muted">
              Extra Daily Sales
            </label>
            <span className="text-lg font-semibold text-indigo tabular-nums">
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
            className="w-full accent-indigo cursor-pointer h-2 bg-border rounded-lg"
          />

          <div className="flex justify-between text-xs text-muted tabular-nums">
            <span>+₹0</span>
            <span>+₹2,500</span>
            <span>+₹5,000</span>
          </div>
        </div>

        {projectionResult && (
          <div className="mt-4 p-4 rounded-card border border-border bg-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Projected Acceleration
              </span>
              {projectionResult.days_saved > 0 ? (
                <InfoChip color="green">{projectionResult.days_saved} Days Sooner</InfoChip>
              ) : (
                <span className="text-xs text-muted">Standard Timeline</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm pt-1">
              <div>
                <span className="text-muted text-xs block">Extra Daily Profit</span>
                <strong className="font-semibold text-navy tabular-nums">
                  +₹{(projectionResult.extra_daily_profit || 0).toLocaleString('en-IN')} / day
                </strong>
              </div>
              <div>
                <span className="text-muted text-xs block">New Debt-Free Date</span>
                <strong className="font-semibold text-green tabular-nums">
                  {projectionResult.new_debt_free_date}
                </strong>
              </div>
            </div>

            <div className="border-t border-border pt-3 text-xs text-muted leading-relaxed">
              {projectionResult.summary}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4">
          <span className="text-xs font-medium text-muted block mb-1">Interest Saver</span>
          <h3 className="text-section-title text-navy">Early Repayment Calculator</h3>
          <p className="text-xs text-muted mt-0.5">
            Estimate interest saved and shortened end date when prepaying extra.
          </p>
        </div>

        <form onSubmit={handleCalculateEarlyRepay} className="space-y-4">
          <div>
            <label htmlFor="early-loan-select" className="block text-sm font-medium text-navy mb-1.5">
              Select Loan
            </label>
            <select
              id="early-loan-select"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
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

          <div className="flex rounded-btn border border-border p-1 bg-surface">
            <button
              type="button"
              onClick={() => setRepayMode('extra')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-[6px] transition-colors ${
                repayMode === 'extra' ? 'bg-white text-indigo shadow-sm' : 'text-muted hover:text-navy'
              }`}
            >
              + Extra Per Installment
            </button>
            <button
              type="button"
              onClick={() => setRepayMode('lump_sum')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-[6px] transition-colors ${
                repayMode === 'lump_sum' ? 'bg-white text-indigo shadow-sm' : 'text-muted hover:text-navy'
              }`}
            >
              Target Payoff Date
            </button>
          </div>

          {repayMode === 'extra' ? (
            <div>
              <label htmlFor="extra-amt-input" className="block text-sm font-medium text-navy mb-1.5">
                Extra Amount per Installment (₹)
              </label>
              <input
                id="extra-amt-input"
                type="number"
                min="50"
                step="50"
                value={extraMonthlyAmount}
                onChange={(e) => setExtraMonthlyAmount(e.target.value)}
                placeholder="e.g. 500"
                className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm tabular-nums focus:border-indigo focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="target-payoff-input" className="block text-sm font-medium text-navy mb-1.5">
                Target Finish Date
              </label>
              <input
                id="target-payoff-input"
                type="date"
                value={targetPayoffDate}
                onChange={(e) => setTargetPayoffDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm focus:border-indigo focus:outline-none"
              />
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={calculatingRepayment || !selectedLoanId}
            className="w-full"
          >
            {calculatingRepayment ? 'Calculating…' : 'Calculate Savings'}
          </Button>
        </form>

        {repaymentResult && (
          <div className="mt-4 p-4 rounded-card border border-border bg-surface space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Results</span>
              <span className="font-semibold text-green tabular-nums">
                ₹{(repaymentResult.interest_saved || 0).toLocaleString('en-IN')} Saved
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-muted text-xs block">Installments Saved</span>
                <strong className="font-semibold text-navy tabular-nums">
                  {repaymentResult.months_saved} installment(s)
                </strong>
              </div>
              <div>
                <span className="text-muted text-xs block">New End Date</span>
                <strong className="font-semibold text-navy tabular-nums">
                  {repaymentResult.new_end_date}
                </strong>
              </div>
            </div>
            <p className="border-t border-border pt-2.5 text-xs text-muted leading-relaxed">
              {repaymentResult.summary}
            </p>
          </div>
        )}
      </Card>
    </div>
  );

  const tabs = [
    { label: 'Risk', content: riskTab },
    { label: 'Forecast', content: forecastTab },
    { label: 'Affordability & Score', content: affordabilityAndScoreTab },
    { label: 'What-if & Early repayment', content: whatIfAndEarlyTab },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title="Smart Insights"
        subtitle="Risk analysis, repayment forecasts, credit score, and what-if calculators."
      />

      <div className="flex flex-wrap items-center gap-2.5">
        {riskData?.status === 'ok' && (
          <InfoChip
            color={riskData.level === 'High' ? 'red' : riskData.level === 'Medium' ? 'amber' : 'green'}
          >
            Missed-Payment Risk: {riskData.percent}% · {riskData.level}
          </InfoChip>
        )}

        <InfoChip color={affordColor}>
          Affordability: {affordability?.level_label || 'Safe'} ({affordability?.ratio || 0}%)
        </InfoChip>

        <InfoChip color={score >= 65 ? 'green' : score >= 50 ? 'amber' : 'red'}>
          Repayment Score: {score}/100 · {scoreLabel}
        </InfoChip>

        <InfoChip color="indigo">
          {debt_free_countdown?.is_debt_free
            ? 'Debt Status: 100% Clear'
            : `Debt-Free in ${debt_free_countdown?.days_remaining || 0} Days`}
        </InfoChip>
      </div>

      <Tabs tabs={tabs} />
    </div>
  );
}
