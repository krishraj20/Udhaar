import { useLanguage } from '../context/LanguageContext';
import Card from './Card';
import Badge from './Badge';
import EmptyState from './EmptyState';
import LoadingSkeleton from './LoadingSkeleton';

const FEATURE_REASON_KEYS = {
  'Your installments take a large share of your profit': 'risk_reason_ratio',
  'You paid late on recent installments': 'risk_reason_late_count',
  'Your late payments took several days to clear': 'risk_reason_avg_late_days',
  'Your sales have been falling recently': 'risk_reason_sales_trend',
  'Your daily sales go up and down a lot': 'risk_reason_sales_cv',
  'You have several loans running at once': 'risk_reason_active_loans',
};

function formatFeatureValue(name, value, t) {
  if (value === undefined || value === null) return '—';
  switch (name) {
    case 'ratio':
      return t('risk_val_of_profit', { val: Math.round(value * 100) });
    case 'late_count':
      return t('risk_val_of_last5', { val: value });
    case 'avg_late_days':
      return t('risk_val_days', { val: Number(value).toFixed(1) });
    case 'sales_trend': {
      const pct = Math.round(value * 100);
      return t('risk_val_trend', { sign: pct > 0 ? '+' : '', val: pct });
    }
    case 'sales_cv':
      return t('risk_val_swing', { val: Math.round(value * 100) });
    case 'active_loans':
      return t('risk_val_loans', {
        count: value,
        word: value === 1 ? t('dash_loan_singular') : t('dash_loan_plural'),
      });
    default:
      return String(value);
  }
}

function RiskGauge({ percent }) {
  const { t } = useLanguage();
  const clamped = Math.min(100, Math.max(0, Number(percent) || 0));
  const cx = 110;
  const cy = 100;
  const r = 78;

  const arcPoint = (pct) => {
    const deg = 180 - (pct / 100) * 180;
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad),
    };
  };

  const p0 = arcPoint(0);
  const p30 = arcPoint(30);
  const p60 = arcPoint(60);
  const p100 = arcPoint(100);

  const needleDeg = 180 - (clamped / 100) * 180;
  const needleRad = (needleDeg * Math.PI) / 180;
  const needleX = cx + (r - 14) * Math.cos(needleRad);
  const needleY = cy - (r - 14) * Math.sin(needleRad);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 220 120"
        className="w-full max-w-[240px] overflow-visible"
        role="img"
        aria-label={`${t('risk_title')}: ${clamped}%`}
      >
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p30.x} ${p30.y}`}
          fill="none"
          stroke="var(--cb-c3)"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p30.x} ${p30.y} A ${r} ${r} 0 0 1 ${p60.x} ${p60.y}`}
          fill="none"
          stroke="var(--cb-c5)"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p60.x} ${p60.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="var(--cb-c4)"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="var(--cb-text)"
          strokeWidth="1"
          strokeOpacity="0.16"
        />
        <line
          x1={cx}
          y1={cy}
          x2={needleX}
          y2={needleY}
          stroke="var(--cb-text)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="5.5" fill="var(--cb-text)" />
        <text x={p0.x - 2} y={cy + 16} fontSize="10" fontWeight="600" fill="var(--cb-faint)" textAnchor="middle">
          0%
        </text>
        <text x={p30.x - 8} y={p30.y - 12} fontSize="9" fontWeight="600" fill="var(--cb-faint)" textAnchor="middle">
          30%
        </text>
        <text x={p60.x + 8} y={p60.y - 12} fontSize="9" fontWeight="600" fill="var(--cb-faint)" textAnchor="middle">
          60%
        </text>
        <text x={p100.x + 2} y={cy + 16} fontSize="10" fontWeight="600" fill="var(--cb-faint)" textAnchor="middle">
          100%
        </text>
      </svg>

      <div className="text-center -mt-1">
        <span className="text-3xl font-semibold text-navy tabular-nums">{`${clamped}%`}</span>
        <span className="block text-xs font-medium text-muted mt-0.5">{t('risk_est_risk')}</span>
      </div>
    </div>
  );
}

export default function MissedPaymentRiskCard({
  risk,
  loading = false,
  detailed = false,
  compact = false,
  onLogSales,
  onViewInsights,
}) {
  const { t } = useLanguage();

  if (loading && !risk) {
    return <LoadingSkeleton variant="card" count={1} />;
  }

  if (!risk) return null;

  if (risk.status === 'not_enough_data') {
    if (compact) {
      return (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h3 className="text-section-title text-navy">{t('risk_title')}</h3>
                <Badge status="pending" label={t('status_pending_data')} />
              </div>
              <p className="text-sm text-muted mt-1">
                {t('risk_pending_msg')}
              </p>
            </div>
            {onViewInsights && (
              <button
                type="button"
                onClick={onViewInsights}
                className="text-sm font-semibold hover:underline transition-colors shrink-0"
                style={{ color: 'var(--cb-primary-ink)' }}
              >
                {t('risk_view_details')}
              </button>
            )}
          </div>
        </Card>
      );
    }

    return (
      <div>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="text-section-title text-navy">{t('risk_title')}</h3>
            <Badge status="pending" label={t('status_pending_data')} />
          </div>
          <EmptyState
            title={t('risk_empty_title')}
            message={t('risk_empty_msg')}
            actionLabel={onLogSales ? t('risk_log_sales_btn') : undefined}
            onAction={onLogSales}
            className="py-8"
          />
        </Card>
        <p className="mt-2 px-1 text-xs text-muted">
          {t('risk_disclaimer')}
        </p>
      </div>
    );
  }

  const level = risk.level || 'Low';
  const badgeStatus = level.toLowerCase();

  const translateReason = (raw) => {
    const key = FEATURE_REASON_KEYS[raw];
    return key ? t(key) : raw;
  };

  const primaryReason =
    risk.reasons && risk.reasons.length > 0
      ? translateReason(risk.reasons[0])
      : t('risk_no_drivers');

  if (compact) {
    return (
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="px-3.5 py-2 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] text-center shrink-0">
              <span className="text-2xl font-semibold text-navy tabular-nums leading-none block">
                {`${risk.percent}%`}
              </span>
              <span className="text-[11px] text-muted block mt-1">{t('risk_short')}</span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h3 className="text-section-title text-navy">{t('risk_title')}</h3>
                <Badge status={badgeStatus} />
              </div>
              <p className="text-sm text-muted sm:truncate">{primaryReason}</p>
            </div>
          </div>

          {onViewInsights && (
            <button
              type="button"
              onClick={onViewInsights}
              className="text-sm font-semibold hover:underline transition-colors shrink-0 self-start sm:self-center"
              style={{ color: 'var(--cb-primary-ink)' }}
            >
              {t('risk_view_details')}
            </button>
          )}
        </div>
      </Card>
    );
  }

  const tipText =
    level === 'High'
      ? t('risk_tip_high')
      : level === 'Medium'
        ? t('risk_tip_medium')
        : t('risk_tip_low');

  const boxClass =
    level === 'High'
      ? 'border border-red/25 border-l-4 border-l-[var(--cb-down)] bg-[var(--cb-down-soft)]'
      : level === 'Medium'
        ? 'border border-amber/25 border-l-4 border-l-[var(--cb-warn)] bg-[var(--cb-warn-soft)]'
        : 'border border-[var(--cb-line)] bg-[var(--cb-surface-2)]';

  const maxAbsContribution =
    risk.parts && risk.parts.length > 0
      ? Math.max(0.5, ...risk.parts.map((p) => Math.abs(p.contribution)))
      : 1;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <span className="text-xs font-medium text-muted block mb-0.5">{t('risk_eyebrow')}</span>
            <h3 className="text-section-title text-navy">{t('risk_title')}</h3>
          </div>
          <Badge status={badgeStatus} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
            <RiskGauge percent={risk.percent} />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                {t('risk_drivers')}
              </h4>
              {risk.reasons && risk.reasons.length > 0 ? (
                <ul className="space-y-2">
                  {risk.reasons.map((reason, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-navy bg-[var(--cb-surface)] px-3.5 py-2.5 rounded-lg border border-[var(--cb-line)]"
                    >
                      <span
                        className="shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full"
                        style={{
                          background:
                            level === 'High'
                              ? 'var(--cb-down)'
                              : level === 'Medium'
                                ? 'var(--cb-warn)'
                                : 'var(--cb-up)',
                        }}
                        aria-hidden="true"
                      />
                      <span>{translateReason(reason)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-navy px-3.5 py-2.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
                  {t('risk_no_drivers')}
                </div>
              )}
            </div>

            <div className={`p-3.5 rounded-lg ${boxClass}`}>
              <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-0.5">
                {t('risk_rec_action')}
              </span>
              <p className="text-sm font-medium text-navy">{tipText}</p>
            </div>
          </div>
        </div>
      </Card>

      {detailed && risk.parts && risk.parts.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="p-5 border-b border-[var(--cb-line)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-section-title text-navy">{t('risk_factors_title')}</h4>
              <p className="text-xs text-muted mt-0.5">
                {t('risk_factors_sub')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--cb-up)' }} />
                {t('risk_lowers')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--cb-down)' }} />
                {t('risk_raises')}
              </span>
            </div>
          </div>

          <div className="cb-scroll overflow-x-auto">
            <table className="w-full text-[13.5px] border-collapse">
              <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">
                    {t('risk_col_factor')}
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">
                    {t('risk_col_value')}
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">
                    {t('risk_col_contrib')}
                  </th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider min-w-[200px]">
                    {t('risk_col_impact')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cb-line)]">
                {risk.parts.map((part) => {
                  const isRiskUp = part.contribution > 0;
                  const pct = Math.min(
                    100,
                    Math.max(4, Math.round((Math.abs(part.contribution) / maxAbsContribution) * 100))
                  );
                  const factorLabel = t(`risk_feat_${part.name}`) || part.label;

                  return (
                    <tr key={part.name} className="cb-row">
                      <td className="py-3 px-4 font-semibold text-navy">{factorLabel}</td>
                      <td className="py-3 px-4 text-right text-muted tabular-nums whitespace-nowrap">
                        {formatFeatureValue(part.name, part.value, t)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums"
                          style={{
                            background: isRiskUp ? 'var(--cb-down-soft)' : 'var(--cb-up-soft)',
                            color: isRiskUp ? 'var(--cb-down)' : 'var(--cb-up)',
                          }}
                        >
                          {part.contribution > 0 ? '+' : ''}
                          {part.contribution.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="grid grid-cols-2 items-center w-full h-3 cb-well rounded-full overflow-hidden">
                          <div className="flex justify-end h-full border-r border-[var(--cb-line-2)]">
                            {!isRiskUp && (
                              <div
                                className="h-full rounded-l-full"
                                style={{ width: `${pct}%`, background: 'var(--cb-up)' }}
                              />
                            )}
                          </div>
                          <div className="flex justify-start h-full">
                            {isRiskUp && (
                              <div
                                className="h-full rounded-r-full"
                                style={{ width: `${pct}%`, background: 'var(--cb-down)' }}
                              />
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <p className="px-1 text-xs text-muted">
        {t('risk_disclaimer')}
      </p>
    </div>
  );
}
