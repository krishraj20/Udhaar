import StampCard from './StampCard';
import StampBadge from './StampBadge';
import EmptyState from './EmptyState';
import Button from './Button';
import LoadingSkeleton from './LoadingSkeleton';

function formatFeatureValue(name, value) {
  if (value === undefined || value === null) return '—';
  switch (name) {
    case 'ratio':
      return `${Math.round(value * 100)}% of profit`;
    case 'late_count':
      return `${value} of last 5`;
    case 'avg_late_days':
      return `${Number(value).toFixed(1)} days`;
    case 'sales_trend': {
      const pct = Math.round(value * 100);
      return `${pct > 0 ? '+' : ''}${pct}% vs prev 14d`;
    }
    case 'sales_cv':
      return `${Math.round(value * 100)}% swing`;
    case 'active_loans':
      return `${value} loan${value === 1 ? '' : 's'}`;
    default:
      return String(value);
  }
}

function RiskGauge({ percent }) {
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
        aria-label={`Missed-payment risk gauge showing ${clamped}%`}
      >
        {/* Low Zone (0 - 30%): Sage */}
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p30.x} ${p30.y}`}
          fill="none"
          stroke="#9CAF88"
          strokeWidth="16"
          strokeLinecap="butt"
        />
        {/* Medium Zone (30 - 60%): Mustard */}
        <path
          d={`M ${p30.x} ${p30.y} A ${r} ${r} 0 0 1 ${p60.x} ${p60.y}`}
          fill="none"
          stroke="#E3B448"
          strokeWidth="16"
          strokeLinecap="butt"
        />
        {/* High Zone (60 - 100%): Terracotta */}
        <path
          d={`M ${p60.x} ${p60.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="#B5533C"
          strokeWidth="16"
          strokeLinecap="butt"
        />
        {/* Outer ink track outline */}
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="#26301F"
          strokeWidth="1.5"
          strokeOpacity="0.35"
        />
        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleX}
          y2={needleY}
          stroke="#26301F"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#26301F" />
        {/* Labels */}
        <text x={p0.x - 2} y={cy + 16} fontSize="9" fontWeight="700" fill="#26301F" textAnchor="middle">
          0%
        </text>
        <text x={p30.x - 8} y={p30.y - 12} fontSize="8" fontWeight="700" fill="#26301F" textAnchor="middle">
          30%
        </text>
        <text x={p60.x + 8} y={p60.y - 12} fontSize="8" fontWeight="700" fill="#26301F" textAnchor="middle">
          60%
        </text>
        <text x={p100.x + 2} y={cy + 16} fontSize="9" fontWeight="700" fill="#26301F" textAnchor="middle">
          100%
        </text>
      </svg>

      <div className="text-center -mt-1">
        <span className="font-heading font-black text-3xl text-ink">
          {clamped}%
        </span>
        <span className="block text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60">
          Estimated Risk
        </span>
      </div>
    </div>
  );
}

/**
 * Missed-Payment Risk StampCard shared across Dashboard and Insights.
 *
 * @param {object|null} risk - Response from GET /api/ai/risk
 * @param {boolean} loading
 * @param {boolean} detailed - Enables semicircular gauge and full factor contributions (Insights page)
 * @param {Function} onLogSales
 * @param {Function} onViewInsights
 */
export default function MissedPaymentRiskCard({
  risk,
  loading = false,
  detailed = false,
  onLogSales,
  onViewInsights,
}) {
  if (loading && !risk) {
    return (
      <div>
        <LoadingSkeleton variant="card" count={1} />
      </div>
    );
  }

  if (!risk) return null;

  if (risk.status === 'not_enough_data') {
    return (
      <div>
        <StampCard rotate={false} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="font-heading text-subheading font-bold text-ink">
              Missed-Payment Risk
            </h3>
            <StampBadge status="pending" label="Pending Data" />
          </div>
          <EmptyState
            icon="📊"
            title="Not enough sales history yet"
            message="Add at least 14 days of sales to see your risk."
            actionLabel={onLogSales ? '+ Log Daily Sales' : undefined}
            onAction={onLogSales}
            className="py-8"
          />
        </StampCard>
        <p className="mt-2 px-1 text-[11px] text-ink/60 font-body">
          This is a prediction to help you plan. It is not a loan decision.
        </p>
      </div>
    );
  }

  const level = risk.level || 'Low';
  const badgeStatus = level.toLowerCase(); // 'low' | 'medium' | 'high'
  const tipText =
    level === 'High'
      ? 'Try to reduce your installment or save a little each day'
      : risk.tip ||
        (level === 'Medium'
          ? 'Set aside a small amount from daily sales before other expenses'
          : 'Keep logging your daily sales and paying installments on time');

  const boxTone =
    level === 'High'
      ? 'bg-danger/10 border-danger text-ink'
      : level === 'Medium'
        ? 'bg-mustard/15 border-mustard text-ink'
        : 'bg-sage-soft/60 border-sage text-ink';

  const maxAbsContribution =
    risk.parts && risk.parts.length > 0
      ? Math.max(0.5, ...risk.parts.map((p) => Math.abs(p.contribution)))
      : 1;

  return (
    <div>
      <StampCard rotate={false} className="p-5 sm:p-6">
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60 block mb-0.5">
              Smart Early Warning
            </span>
            <h3 className="font-heading text-subheading font-bold text-ink">
              Missed-Payment Risk
            </h3>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <StampBadge status={badgeStatus} label={level} />
            {onViewInsights && !detailed && (
              <button
                type="button"
                onClick={onViewInsights}
                className="text-xs font-bold text-ink underline hover:text-sage transition-colors"
              >
                All Factors →
              </button>
            )}
          </div>
        </div>

        {/* Main Body */}
        <div className={`grid grid-cols-1 ${detailed ? 'lg:grid-cols-12' : 'md:grid-cols-12'} gap-6 items-center`}>
          {/* Left Column: Gauge (detailed) OR Compact Percent Readout (dashboard) */}
          <div className={`${detailed ? 'lg:col-span-5' : 'md:col-span-4'} flex flex-col items-center justify-center p-4 rounded-xl bg-bg/70 border border-ink/15`}>
            {detailed ? (
              <RiskGauge percent={risk.percent} />
            ) : (
              <div className="w-full text-center py-2">
                <p className="font-heading font-black text-4xl sm:text-5xl text-ink leading-none">
                  {risk.percent}%
                </p>
                <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-ink/60 mt-1.5 mb-3">
                  Chance of Missing Next Due
                </p>
                {/* Segmented visual bar */}
                <div className="w-full h-3 bg-ink/10 rounded-full border border-ink overflow-hidden flex">
                  <div
                    className={`h-full transition-all duration-500 ${
                      level === 'High'
                        ? 'bg-danger'
                        : level === 'Medium'
                          ? 'bg-mustard'
                          : 'bg-sage'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(4, risk.percent))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-ink/60 font-mono mt-1">
                  <span>0% Low</span>
                  <span>30% Med</span>
                  <span>60%+ High</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Top Reasons & Actionable Tip */}
          <div className={`${detailed ? 'lg:col-span-7' : 'md:col-span-8'} space-y-4`}>
            {/* Top 2 Reasons */}
            <div>
              <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-ink/70 mb-2">
                Why this score?
              </h4>
              {risk.reasons && risk.reasons.length > 0 ? (
                <ul className="space-y-2">
                  {risk.reasons.map((reason, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm font-body text-ink bg-bg/60 px-3.5 py-2.5 rounded-xl border border-ink/15"
                    >
                      <span
                        className={`shrink-0 mt-0.5 font-bold ${
                          level === 'High' ? 'text-danger' : 'text-ink'
                        }`}
                        aria-hidden="true"
                      >
                        •
                      </span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm font-body text-ink bg-sage-soft/50 px-3.5 py-2.5 rounded-xl border border-sage">
                  Your recent payments and sales look steady with no major warning signs.
                </div>
              )}
            </div>

            {/* Single Clear Tip */}
            <div className={`p-3.5 rounded-xl border-2 ${boxTone}`}>
              <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-ink/70 block mb-0.5">
                💡 Tip for you
              </span>
              <p className="text-sm font-medium font-body text-ink">
                {tipText}
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Factors Breakdown (Insights Page) */}
        {detailed && risk.parts && risk.parts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-ink/15">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">
                All Risk Factors & Contributions
              </h4>
              <span className="text-[11px] text-ink/60 font-body">
                Positive (+) raises risk • Negative (−) lowers risk
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {risk.parts.map((part) => {
                const isRiskUp = part.contribution > 0;
                const barWidth = Math.min(
                  100,
                  Math.max(4, Math.round((Math.abs(part.contribution) / maxAbsContribution) * 100))
                );

                return (
                  <div
                    key={part.name}
                    className="p-3 rounded-xl border border-ink/15 bg-bg/60 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        <p className="font-heading font-bold text-ink truncate">
                          {part.label}
                        </p>
                        <p className="text-[11px] text-ink/65">
                          Current: <strong className="text-ink">{formatFeatureValue(part.name, part.value)}</strong>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full font-mono font-bold text-[11px] border ${
                          isRiskUp
                            ? 'bg-danger/10 text-danger border-danger/40'
                            : 'bg-sage-soft text-ink border-sage'
                        }`}
                      >
                        {part.contribution > 0 ? '+' : ''}
                        {part.contribution.toFixed(2)}
                      </span>
                    </div>

                    <div className="w-full h-2 bg-ink/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isRiskUp ? 'bg-danger' : 'bg-sage'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </StampCard>

      {/* Small note directly under the card */}
      <p className="mt-2 px-1 text-[11px] text-ink/60 font-body">
        This is a prediction to help you plan. It is not a loan decision.
      </p>
    </div>
  );
}
