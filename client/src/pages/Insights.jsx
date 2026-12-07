import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Tabs from '../components/Tabs';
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
  const { t } = useLanguage();
  if (active && payload && payload.length) {
    const row = payload[0].payload;
    return (
      <div className="rounded-lg bg-[var(--cb-pill)] text-[var(--cb-on-pill)] px-3 py-2 shadow-lg text-xs min-w-[150px]">
        <p className="font-semibold mb-1">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="opacity-75">{t('ins_sched_due')}</span>
            <span className="font-semibold tabular-nums">
              ₹{(row.due || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="opacity-75">{t('ins_repaid_word')}</span>
            <span className="font-semibold tabular-nums">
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
  const { t } = useLanguage();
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
      if (!res.ok) throw new Error(json.error || t('common_unable_connect'));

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
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoading(false);
      setRiskLoading(false);
    }
  }, [token, t]);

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
      if (!res.ok) throw new Error(result.error || t('common_unable_connect'));
      setRepaymentResult(result);
    } catch (err) {
      console.error('Early repayment calculation failed:', err);
    } finally {
      setCalculatingRepayment(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <LoadingSkeleton variant="banner" />
        <LoadingSkeleton variant="card" count={2} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="py-12">
        <EmptyState
          title={t('ins_load_err_title')}
          message={error}
          actionLabel={t('common_retry')}
          onAction={fetchInsights}
        />
      </div>
    );
  }

  const { affordability, repayment_score, debt_free_countdown, active_loans } = data || {};
  const { score, label: scoreLabelRaw, breakdown, tips } = repayment_score || {
    score: 0,
    label: 'Risky',
    breakdown: {},
    tips: [],
  };

  const isAffordabilityMissing =
    Boolean(affordability?.has_loans) &&
    (affordability?.level_label === 'Needs Sales Log' || (affordability?.weekly_profit ?? 0) <= 0);

  const affordMarkerPercent = Math.min(100, Math.max(0, affordability?.ratio || 0));

  const getScoreBadgeLabel = (raw) => {
    const low = String(raw || '').toLowerCase();
    if (low === 'excellent') return t('score_excellent');
    if (low === 'good') return t('score_good');
    if (low === 'fair') return t('score_fair');
    return t('score_risky');
  };

  const getAffordabilityBadgeLabel = () => {
    if (!affordability?.has_loans || affordability?.level === 'safe') return t('afford_safe');
    if (affordability?.level === 'watch') return t('afford_watch');
    return t('afford_risky');
  };

  const getAffordabilityMessage = () => {
    if (!affordability?.has_loans) return t('afford_msg_none');
    const ratio = affordability?.ratio ?? 0;
    if (affordability?.level === 'safe') return t('afford_msg_safe', { ratio });
    if (affordability?.level === 'watch') return t('afford_msg_watch', { ratio });
    return t('afford_msg_risky', { ratio });
  };

  const getLocalizedTip = () => {
    if (!tips || tips.length === 0) return '';
    const first = tips[0];
    if (first.includes('overdue')) return t('ins_tip_overdue');
    if (first.includes('1 day before')) return t('ins_tip_ontime');
    if (first.includes('you logged')) {
      return t('ins_tip_sales', { logged: breakdown?.sales_consistency?.days_logged ?? 0 });
    }
    if (first.includes('Adding a loan')) return t('ins_tip_noloans');
    return t('ins_tip_great');
  };

  const getLocalizedProjectionSummary = () => {
    if (!projectionResult) return '';
    if (debt_free_countdown?.is_debt_free || projectionResult.summary?.includes('already debt-free')) {
      return t('ins_proj_already_clear');
    }
    if (!projectionResult.extra_daily_sales || !projectionResult.extra_daily_profit) {
      return t('ins_proj_move_slider');
    }
    return t('ins_proj_summary', {
      sales: (projectionResult.extra_daily_sales || 0).toLocaleString('en-IN'),
      profit: (projectionResult.extra_daily_profit || 0).toLocaleString('en-IN'),
      days: projectionResult.days_saved || 0,
      date: projectionResult.new_debt_free_date || '',
    });
  };

  const getLocalizedEarlySummary = () => {
    if (!repaymentResult) return '';
    if (repaymentResult.summary?.includes('already been fully repaid')) return t('ins_early_cleared');
    if (repaymentResult.summary?.includes('Enter an extra payment')) return t('ins_early_enter_amt');
    if (repaymentResult.summary?.includes('Paying off this loan by')) {
      return t('ins_early_lump_summary', {
        date: repaymentResult.new_end_date || '',
        interest: (repaymentResult.interest_saved || 0).toLocaleString('en-IN'),
        count: repaymentResult.months_saved || 0,
      });
    }
    if ((repaymentResult.months_saved || 0) > 0) {
      return t('ins_early_saved_summary', {
        extra: Number(extraMonthlyAmount || 0).toLocaleString('en-IN'),
        count: repaymentResult.months_saved || 0,
        interest: (repaymentResult.interest_saved || 0).toLocaleString('en-IN'),
      });
    }
    return t('ins_early_principal_summary', {
      extra: Number(extraMonthlyAmount || 0).toLocaleString('en-IN'),
    });
  };

  const riskTab = (
    <MissedPaymentRiskCard
      risk={riskData}
      loading={riskLoading}
      detailed={true}
      onLogSales={() => navigate('/sales')}
    />
  );

  const forecastTab = (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-medium text-muted block mb-1">{t('ins_debt_free_forecast')}</span>
            <h3 className="text-lg font-semibold text-navy">
              {debt_free_countdown?.is_debt_free
                ? t('ins_all_settled')
                : t('ins_days_until_debt_free', { days: debt_free_countdown?.days_remaining || 0 })}
            </h3>
            <p className="text-sm text-muted mt-0.5">
              {debt_free_countdown?.is_debt_free
                ? t('ins_zero_balance')
                : t('ins_target_finish_date', { date: debt_free_countdown?.target_date || '' })}
            </p>
          </div>

          <div className="shrink-0 text-left md:text-right">
            <span className="text-3xl font-semibold text-navy tabular-nums">
              {debt_free_countdown?.percentage_paid || 0}%
            </span>
            <span className="block text-xs text-muted">{t('ins_cleared_label')}</span>
          </div>
        </div>

        <div className="w-full h-2.5 cb-well rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(2, debt_free_countdown?.percentage_paid || 0))}%`,
              background: 'var(--cb-primary)',
            }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-[var(--cb-line)] text-sm">
          <div>
            <span className="text-muted text-xs block">{t('ins_total_paid_so_far')}</span>
            <strong className="font-semibold text-navy tabular-nums">
              ₹{(debt_free_countdown?.total_paid || 0).toLocaleString('en-IN')}
            </strong>
          </div>
          <div>
            <span className="text-muted text-xs block">{t('ins_remaining_debt')}</span>
            <strong className="font-semibold text-navy tabular-nums">
              ₹{(debt_free_countdown?.total_outstanding || 0).toLocaleString('en-IN')}
            </strong>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-muted text-xs block">{t('ins_milestone_target')}</span>
            <strong className="font-semibold text-navy tabular-nums">
              {debt_free_countdown?.target_date || t('ins_all_clear')}
            </strong>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-section-title text-navy">{t('ins_6mo_title')}</h3>
            <p className="text-xs text-muted mt-0.5">
              {t('ins_6mo_sub')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium shrink-0">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--cb-c2)' }} />
              {t('ins_sched_due')}
            </span>
            <span className="flex items-center gap-1.5 text-muted">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--cb-c1)' }} />
              {t('ins_repaid_word')}
            </span>
          </div>
        </div>

        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyForecast} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--cb-line)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--cb-faint)', fontSize: 11 }} tickLine={false} axisLine={{ stroke: 'var(--cb-line-2)' }} />
              <YAxis
                tick={{ fill: 'var(--cb-faint)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip content={<CustomForecastTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--cb-muted)' }} />
              <Bar dataKey="due" name={t('ins_sched_due')} fill="var(--cb-c2)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="paid" name={t('ins_repaid_word')} fill="var(--cb-c1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );

  const affordabilityAndScoreTab = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card className="flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3 mb-2">
            <h3 className="text-section-title text-navy">{t('ins_afford_title')}</h3>
            {isAffordabilityMissing ? (
              <Badge status="closed" label={t('ins_sales_required')} />
            ) : (
              <Badge
                status={
                  affordability?.level === 'safe'
                    ? 'paid'
                    : affordability?.level === 'watch'
                      ? 'pending'
                      : 'overdue'
                }
                label={getAffordabilityBadgeLabel()}
              />
            )}
          </div>
          <p className="text-xs text-muted mb-5">
            {t('ins_afford_sub')}
          </p>

          {isAffordabilityMissing ? (
            <div className="p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] space-y-3">
              <p className="text-sm font-semibold text-navy">
                {t('ins_log_sales_cta')}
              </p>
              <p className="text-xs text-muted leading-relaxed">
                {t('ins_afford_missing_desc', {
                  amount: (affordability?.weekly_installment || 0).toLocaleString('en-IN'),
                })}
              </p>
              <Button variant="primary" size="sm" onClick={() => navigate('/sales')}>
                {t('ins_log_daily_sales_btn')}
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <div className="flex justify-between text-xs font-medium text-muted mb-2">
                  <span>0%</span>
                  <span className="text-green">{t('ins_safe_zone')}</span>
                  <span className="text-amber">{t('ins_watch_zone')}</span>
                  <span className="text-red">{t('ins_risky_zone')}</span>
                  <span>100%</span>
                </div>

                <div className="relative w-full h-3 cb-well rounded-full overflow-hidden flex border border-[var(--cb-line)]">
                  <div className="w-[30%] h-full border-r border-white/60" style={{ background: 'var(--cb-c3)' }} />
                  <div className="w-[20%] h-full border-r border-white/60" style={{ background: 'var(--cb-c5)' }} />
                  <div className="w-[50%] h-full" style={{ background: 'var(--cb-c4)' }} />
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
                className={`p-3.5 rounded-lg border mt-4 text-sm leading-relaxed ${
                  affordability?.level === 'safe'
                    ? 'bg-[var(--cb-surface-2)] border-[var(--cb-line)] text-navy'
                    : affordability?.level === 'watch'
                      ? 'bg-[var(--cb-warn-soft)] border-amber/25 text-navy'
                      : 'bg-[var(--cb-down-soft)] border-red/25 text-navy'
                }`}
              >
                {getAffordabilityMessage()}
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--cb-line)] pt-4 mt-6">
          <div className="p-3 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
            <span className="text-muted text-xs block">{t('ins_weekly_dues')}</span>
            <p className="font-semibold text-navy text-base tabular-nums mt-0.5">
              ₹{(affordability?.weekly_installment || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-3 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
            <span className="text-muted text-xs block">{t('ins_weekly_profit')}</span>
            <p className="font-semibold text-navy text-base tabular-nums mt-0.5">
              {isAffordabilityMissing
                ? t('ins_needs_sales_log')
                : `₹${(affordability?.weekly_profit || 0).toLocaleString('en-IN')}`}
            </p>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-section-title text-navy">{t('ins_score_title')}</h3>
            <span className="text-xs font-medium text-muted">{t('ins_score_scale')}</span>
          </div>
          <p className="text-xs text-muted mb-4">
            {t('ins_score_sub')}
          </p>

          <div className="my-4 p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] flex items-center justify-between">
            <div>
              <span className="text-xs text-muted uppercase tracking-wider font-medium block">
                {t('ins_score_label')}
              </span>
              <div className="text-3xl font-semibold text-navy tabular-nums mt-0.5">
                {score} <span className="text-base text-muted font-normal">/ 100</span>
              </div>
            </div>
            <Badge
              status={score >= 65 ? 'paid' : score >= 50 ? 'pending' : 'overdue'}
              label={getScoreBadgeLabel(scoreLabelRaw)}
            />
          </div>

          <div className="space-y-3 mt-4 text-xs">
            {[
              { label: t('ins_score_f1'), val: breakdown?.on_time_rate?.score || 0, max: 40, color: 'bg-green' },
              { label: t('ins_score_f2'), val: breakdown?.average_delay?.score || 0, max: 20, color: 'bg-green' },
              { label: t('ins_score_f3'), val: breakdown?.loan_health?.score || 0, max: 20, color: 'bg-indigo' },
              { label: t('ins_score_f4'), val: breakdown?.sales_consistency?.score || 0, max: 10, color: 'bg-sage' },
              { label: t('ins_score_f5'), val: breakdown?.account_age?.score || 0, max: 10, color: 'bg-muted' },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-medium text-navy">{item.label}</span>
                  <span className="font-semibold text-navy tabular-nums">
                    {item.val} / {item.max}
                  </span>
                </div>
                <div className="w-full h-2 cb-well rounded-full overflow-hidden border border-[var(--cb-line)]">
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
          <div className="mt-5 p-3.5 bg-[var(--cb-surface-2)] rounded-lg border border-[var(--cb-line)] text-xs">
            <span className="font-semibold text-navy block mb-0.5">{t('ins_score_tip_title')}</span>
            <p className="text-muted">{getLocalizedTip()}</p>
          </div>
        )}
      </Card>
    </div>
  );

  const whatIfAndEarlyTab = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card>
        <div className="mb-4">
          <span className="text-xs font-medium text-muted block mb-1">{t('ins_whatif_eyebrow')}</span>
          <h3 className="text-section-title text-navy">{t('ins_whatif_title')}</h3>
          <p className="text-xs text-muted mt-0.5">
            {t('ins_whatif_sub')}
          </p>
        </div>

        <div className="space-y-3 border border-[var(--cb-line)] bg-[var(--cb-surface-2)] p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <label htmlFor="sales-slider" className="text-xs font-semibold uppercase tracking-wider text-muted">
              {t('ins_extra_daily_sales')}
            </label>
            <span className="text-lg font-semibold text-indigo tabular-nums">
              +₹{extraDailySales.toLocaleString('en-IN')} {t('ins_per_day')}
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
            className="w-full accent-[var(--cb-primary)] cursor-pointer h-2 rounded-lg"
          />

          <div className="flex justify-between text-xs text-muted tabular-nums">
            <span>+₹0</span>
            <span>+₹2,500</span>
            <span>+₹5,000</span>
          </div>
        </div>

        {projectionResult && (
          <div className="mt-4 p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                {t('ins_proj_accel')}
              </span>
              {projectionResult.days_saved > 0 ? (
                <Badge status="paid" label={t('ins_days_sooner', { days: projectionResult.days_saved })} />
              ) : (
                <span className="text-xs text-muted">{t('ins_std_timeline')}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm pt-1">
              <div>
                <span className="text-muted text-xs block">{t('ins_extra_daily_profit')}</span>
                <strong className="font-semibold text-navy tabular-nums">
                  +₹{(projectionResult.extra_daily_profit || 0).toLocaleString('en-IN')} {t('ins_per_day')}
                </strong>
              </div>
              <div>
                <span className="text-muted text-xs block">{t('ins_new_debt_free_date')}</span>
                <strong className="font-semibold text-green tabular-nums">
                  {projectionResult.new_debt_free_date}
                </strong>
              </div>
            </div>

            <div className="border-t border-[var(--cb-line)] pt-3 text-xs text-muted leading-relaxed">
              {getLocalizedProjectionSummary()}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4">
          <span className="text-xs font-medium text-muted block mb-1">{t('ins_early_eyebrow')}</span>
          <h3 className="text-section-title text-navy">{t('ins_early_title')}</h3>
          <p className="text-xs text-muted mt-0.5">
            {t('ins_early_sub')}
          </p>
        </div>

        <form onSubmit={handleCalculateEarlyRepay} className="space-y-4">
          <div>
            <label htmlFor="early-loan-select" className="block text-sm font-medium text-navy mb-1.5">
              {t('ins_select_loan')}
            </label>
            <select
              id="early-loan-select"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              className="cb-input h-10 px-3 text-sm"
            >
              {active_loans && active_loans.length > 0 ? (
                active_loans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')})
                  </option>
                ))
              ) : (
                <option value="">{t('ins_no_active_loans')}</option>
              )}
            </select>
          </div>

          <div className="flex rounded-lg p-1 bg-[var(--cb-well)] border border-[var(--cb-line)]">
            <button
              type="button"
              onClick={() => setRepayMode('extra')}
              className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${
                repayMode === 'extra'
                  ? 'bg-[var(--cb-surface)] text-navy font-semibold shadow-sm'
                  : 'text-muted font-medium hover:text-navy'
              }`}
            >
              {t('ins_extra_per_inst')}
            </button>
            <button
              type="button"
              onClick={() => setRepayMode('lump_sum')}
              className={`flex-1 py-1.5 text-xs rounded-md transition-colors ${
                repayMode === 'lump_sum'
                  ? 'bg-[var(--cb-surface)] text-navy font-semibold shadow-sm'
                  : 'text-muted font-medium hover:text-navy'
              }`}
            >
              {t('ins_target_payoff_date')}
            </button>
          </div>

          {repayMode === 'extra' ? (
            <div>
              <label htmlFor="extra-amt-input" className="block text-xs font-medium text-muted mb-1.5">
                {t('ins_extra_amt_label')}
              </label>
              <input
                id="extra-amt-input"
                type="number"
                min="50"
                step="50"
                value={extraMonthlyAmount}
                onChange={(e) => setExtraMonthlyAmount(e.target.value)}
                placeholder="500"
                className="cb-input h-10 px-3 text-sm tabular-nums"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="target-payoff-input" className="block text-xs font-medium text-muted mb-1.5">
                {t('ins_target_date_label')}
              </label>
              <input
                id="target-payoff-input"
                type="date"
                value={targetPayoffDate}
                onChange={(e) => setTargetPayoffDate(e.target.value)}
                className="cb-input h-10 px-3 text-sm"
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
            {calculatingRepayment ? t('ins_calculating') : t('ins_calculate_savings')}
          </Button>
        </form>

        {repaymentResult && (
          <div className="mt-4 p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">{t('ins_results')}</span>
              <span className="font-semibold text-green tabular-nums">
                {t('ins_saved', { amount: (repaymentResult.interest_saved || 0).toLocaleString('en-IN') })}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-muted text-xs block">{t('ins_inst_saved')}</span>
                <strong className="font-semibold text-navy tabular-nums">
                  {t('ins_inst_count_label', { count: repaymentResult.months_saved || 0 })}
                </strong>
              </div>
              <div>
                <span className="text-muted text-xs block">{t('ins_new_end_date')}</span>
                <strong className="font-semibold text-navy tabular-nums">
                  {repaymentResult.new_end_date}
                </strong>
              </div>
            </div>
            <p className="border-t border-[var(--cb-line)] pt-2.5 text-xs text-muted leading-relaxed">
              {getLocalizedEarlySummary()}
            </p>
          </div>
        )}
      </Card>
    </div>
  );

  const tabs = [
    { label: t('ins_tab_risk'), content: riskTab },
    { label: t('ins_tab_forecast'), content: forecastTab },
    { label: t('ins_tab_afford_score'), content: affordabilityAndScoreTab },
    { label: t('ins_tab_whatif'), content: whatIfAndEarlyTab },
  ];

  const riskDotColor =
    riskData?.level === 'High'
      ? 'var(--cb-down)'
      : riskData?.level === 'Medium'
        ? 'var(--cb-warn)'
        : 'var(--cb-up)';

  const riskLevelText =
    riskData?.level === 'High'
      ? t('status_high')
      : riskData?.level === 'Medium'
        ? t('status_medium')
        : t('status_low');

  const affordDotColor =
    affordability?.level === 'risky'
      ? 'var(--cb-down)'
      : affordability?.level === 'watch'
        ? 'var(--cb-warn)'
        : 'var(--cb-up)';

  return (
    <div className="space-y-5 pb-8 animate-fade-in">
      <PageHeader
        title={t('insights_title')}
        subtitle={t('insights_subtitle')}
      />

      <div className="flex flex-wrap items-center gap-2.5">
        {riskData?.status === 'ok' && (
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--cb-line)] bg-[var(--cb-surface)] px-2.5 py-1 text-xs font-medium text-navy">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: riskDotColor }}
              aria-hidden="true"
            />
            <span>
              {t('ins_repayment_risk')} <strong className="font-semibold">{riskLevelText}</strong>{' '}
              <span className="text-muted tabular-nums">({riskData.percent}%)</span>
            </span>
          </div>
        )}

        {isAffordabilityMissing ? (
          <div className="inline-flex flex-wrap items-center gap-2 rounded-md border border-[var(--cb-line)] bg-[var(--cb-surface)] px-3 py-1 text-xs text-muted">
            <span>{t('ins_afford_pending')}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/sales')}
              className="font-semibold text-indigo hover:underline"
            >
              {t('ins_log_sales_cta')} →
            </button>
          </div>
        ) : affordability?.has_loans ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--cb-line)] bg-[var(--cb-surface)] px-2.5 py-1 text-xs font-medium text-navy">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: affordDotColor }}
              aria-hidden="true"
            />
            <span>
              {t('ins_weekly_loan_load')}{' '}
              <strong className="font-semibold tabular-nums">{affordability.ratio}%</strong>{' '}
              <span className="text-muted">{t('ins_of_net_profit')}</span>
            </span>
          </div>
        ) : debt_free_countdown?.is_debt_free ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--cb-line)] bg-[var(--cb-surface)] px-2.5 py-1 text-xs font-medium text-navy">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: 'var(--cb-up)' }}
              aria-hidden="true"
            />
            <span>{t('ins_no_active_debt')}</span>
          </div>
        ) : null}
      </div>

      <Tabs tabs={tabs} />
    </div>
  );
}
