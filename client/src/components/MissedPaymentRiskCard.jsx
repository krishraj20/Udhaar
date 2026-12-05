import Card from './Card';
import Badge from './Badge';
import EmptyState from './EmptyState';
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
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p30.x} ${p30.y}`}
          fill="none"
          stroke="#1A8F5C"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p30.x} ${p30.y} A ${r} ${r} 0 0 1 ${p60.x} ${p60.y}`}
          fill="none"
          stroke="#B7791F"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p60.x} ${p60.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="#C53030"
          strokeWidth="14"
          strokeLinecap="butt"
        />
        <path
          d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p100.x} ${p100.y}`}
          fill="none"
          stroke="#0A2540"
          strokeWidth="1"
          strokeOpacity="0.15"
        />
        <line
          x1={cx}
          y1={cy}
          x2={needleX}
          y2={needleY}
          stroke="#0A2540"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="5.5" fill="#0A2540" />
        <text x={p0.x - 2} y={cy + 16} fontSize="10" fontWeight="600" fill="#5B6B7F" textAnchor="middle">
          0%
        </text>
        <text x={p30.x - 8} y={p30.y - 12} fontSize="9" fontWeight="600" fill="#5B6B7F" textAnchor="middle">
          30%
        </text>
        <text x={p60.x + 8} y={p60.y - 12} fontSize="9" fontWeight="600" fill="#5B6B7F" textAnchor="middle">
          60%
        </text>
        <text x={p100.x + 2} y={cy + 16} fontSize="10" fontWeight="600" fill="#5B6B7F" textAnchor="middle">
          100%
        </text>
      </svg>

      <div className="text-center -mt-1">
        <span className="text-3xl font-semibold text-navy tabular-nums">{`${clamped}%`}</span>
        <span className="block text-xs font-medium text-muted mt-0.5">Estimated Risk</span>
      </div>
    </div>
  );
}

/**
 * Missed-Payment Risk Card shared across Dashboard (compact) and Insights (detailed).
 */
export default function MissedPaymentRiskCard({
  risk,
  loading = false,
  detailed = false,
  compact = false,
  onLogSales,
  onViewInsights,
}) {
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
                <h3 className="text-section-title text-navy">Missed-Payment Risk</h3>
                <Badge status="pending" label="Pending data" />
              </div>
              <p className="text-sm text-muted mt-1">
                Add at least 14 days of sales to see your risk prediction.
              </p>
            </div>
            {onViewInsights && (
              <button
                type="button"
                onClick={onViewInsights}
                className="text-sm font-medium text-indigo hover:text-indigo-hover transition-colors shrink-0"
              >
                View details →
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
            <h3 className="text-section-title text-navy">Missed-Payment Risk</h3>
            <Badge status="pending" label="Pending data" />
          </div>
          <EmptyState
            title="Not enough sales history yet"
            message="Add at least 14 days of sales to see your risk."
            actionLabel={onLogSales ? '+ Log Daily Sales' : undefined}
            onAction={onLogSales}
            className="py-8"
          />
        </Card>
        <p className="mt-2 px-1 text-xs text-muted">
          This is a prediction to help you plan. It is not a loan decision.
        </p>
      </div>
    );
  }

  const level = risk.level || 'Low';
  const badgeStatus = level.toLowerCase();
  const primaryReason =
    risk.reasons && risk.reasons.length > 0
      ? risk.reasons[0]
      : 'Your recent payments and sales look steady with no major warning signs.';

  if (compact) {
    return (
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="px-4 py-2.5 rounded-card bg-surface border border-border text-center shrink-0">
              <span className="text-2xl font-semibold text-navy tabular-nums leading-none block">
                {`${risk.percent}%`}
              </span>
              <span className="text-[11px] text-muted block mt-1">Risk</span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h3 className="text-section-title text-navy">Missed-Payment Risk</h3>
                <Badge status={badgeStatus} label={level} />
              </div>
              <p className="text-sm text-muted truncate">{primaryReason}</p>
            </div>
          </div>

          {onViewInsights && (
            <button
              type="button"
              onClick={onViewInsights}
              className="text-sm font-medium text-indigo hover:text-indigo-hover transition-colors shrink-0 self-start sm:self-center"
            >
              View details →
            </button>
          )}
        </div>
      </Card>
    );
  }

  const tipText =
    level === 'High'
      ? 'Try to reduce your installment or save a little each day'
      : risk.tip ||
        (level === 'Medium'
          ? 'Set aside a small amount from daily sales before other expenses'
          : 'Keep logging your daily sales and paying installments on time');

  const boxTone =
    level === 'High'
      ? 'bg-red/8 border-red/20 text-navy'
      : level === 'Medium'
        ? 'bg-amber/8 border-amber/20 text-navy'
        : 'bg-green/8 border-green/20 text-navy';

  const maxAbsContribution =
    risk.parts && risk.parts.length > 0
      ? Math.max(0.5, ...risk.parts.map((p) => Math.abs(p.contribution)))
      : 1;

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <span className="text-xs font-medium text-muted block mb-0.5">Smart Early Warning</span>
            <h3 className="text-section-title text-navy">Missed-Payment Risk</h3>
          </div>
          <Badge status={badgeStatus} label={level} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-card bg-surface border border-border">
            <RiskGauge percent={risk.percent} />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Why this score?
              </h4>
              {risk.reasons && risk.reasons.length > 0 ? (
                <ul className="space-y-2">
                  {risk.reasons.map((reason, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-navy bg-surface px-3.5 py-2.5 rounded-btn border border-border"
                    >
                      <span
                        className={`shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full ${
                          level === 'High' ? 'bg-red' : level === 'Medium' ? 'bg-amber' : 'bg-green'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm text-navy bg-green/8 px-3.5 py-2.5 rounded-btn border border-green/20">
                  Your recent payments and sales look steady with no major warning signs.
                </div>
              )}
            </div>

            <div className={`p-3.5 rounded-btn border ${boxTone}`}>
              <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-0.5">
                Recommended action
              </span>
              <p className="text-sm font-medium text-navy">{tipText}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Clean Risk Factor Contributions Table with Diverging Horizontal Bars */}
      {detailed && risk.parts && risk.parts.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-section-title text-navy">All Risk Factors & Contributions</h4>
              <p className="text-xs text-muted mt-0.5">
                Positive (+) contributions raise missed-payment risk; negative (−) contributions lower risk.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-green inline-block" />
                Lowers risk (−)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red inline-block" />
                Raises risk (+)
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead className="bg-surface border-b border-border sticky top-0">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">
                    Factor
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">
                    Current Value
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">
                    Contribution
                  </th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wider min-w-[200px]">
                    Impact Direction (− / +)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {risk.parts.map((part) => {
                  const isRiskUp = part.contribution > 0;
                  const pct = Math.min(
                    100,
                    Math.max(4, Math.round((Math.abs(part.contribution) / maxAbsContribution) * 100))
                  );

                  return (
                    <tr key={part.name} className="hover:bg-surface transition-colors">
                      <td className="py-3 px-4 font-medium text-navy">{part.label}</td>
                      <td className="py-3 px-4 text-right text-muted tabular-nums whitespace-nowrap">
                        {formatFeatureValue(part.name, part.value)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                            isRiskUp ? 'bg-red/10 text-red' : 'bg-green/10 text-green'
                          }`}
                        >
                          {part.contribution > 0 ? '+' : ''}
                          {part.contribution.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {/* Centered diverging horizontal bar */}
                        <div className="grid grid-cols-2 items-center w-full h-3 bg-surface rounded-full border border-border overflow-hidden">
                          {/* Negative side (lowers risk, grows left from center) */}
                          <div className="flex justify-end h-full border-r border-navy/20">
                            {!isRiskUp && (
                              <div
                                className="h-full bg-green rounded-l-full"
                                style={{ width: `${pct}%` }}
                              />
                            )}
                          </div>
                          {/* Positive side (raises risk, grows right from center) */}
                          <div className="flex justify-start h-full">
                            {isRiskUp && (
                              <div
                                className="h-full bg-red rounded-r-full"
                                style={{ width: `${pct}%` }}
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
        This is a prediction to help you plan. It is not a loan decision.
      </p>
    </div>
  );
}
