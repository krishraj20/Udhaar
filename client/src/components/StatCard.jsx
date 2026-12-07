import React from 'react';

/**
 * Clean high-contrast KPI StatCard on neutral surface with crisp 1px border.
 */
export default function StatCard({
  label,
  value,
  sub,
  icon,
  trend,
  actionLabel,
  onAction,
  className = '',
}) {
  const isNumericTrend = typeof trend === 'number' && !Number.isNaN(trend);
  const trendPositive = isNumericTrend && trend > 0;
  const trendNegative = isNumericTrend && trend < 0;

  return (
    <div
      className={`cb-pane p-5 flex flex-col justify-between gap-2.5 min-w-0 transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--cb-line-2)] hover:shadow-card-hover ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-xs font-medium text-muted">{label}</span>
          <span className="text-2xl font-semibold leading-tight tracking-tight text-navy tabular-nums">
            {value}
          </span>

          {(sub || isNumericTrend) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
              {isNumericTrend && (
                <span className={`cb-delta ${trendNegative ? 'is-down' : ''}`}>
                  <span>{trendPositive ? '↑' : trendNegative ? '↓' : ''}</span>
                  <span>{Math.abs(trend)}%</span>
                </span>
              )}
              {sub && <span className="text-xs text-[var(--cb-faint)]">{sub}</span>}
            </div>
          )}
        </div>

        {icon && (
          <div className="shrink-0 flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-left text-xs font-semibold text-indigo border-t border-[var(--cb-line)] pt-2.5 hover:underline transition-colors"
        >
          {actionLabel} →
        </button>
      )}
    </div>
  );
}
