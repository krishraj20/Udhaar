import React from 'react';

export default function StatCard({ label, value, sub, icon, trend }) {
  const trendPositive = trend > 0;
  const trendNegative = trend < 0;

  return (
    <div className="bg-white border border-border rounded-card shadow-card p-5 flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-sm text-muted">{label}</span>
        <span className="text-2xl font-semibold text-navy tabular-nums">
          {value}
        </span>

        {(sub || trend != null) && (
          <div className="flex items-center gap-2 mt-0.5">
            {trend != null && (
              <span
                className={`text-xs font-medium ${
                  trendPositive
                    ? 'text-green'
                    : trendNegative
                    ? 'text-red'
                    : 'text-muted'
                }`}
              >
                {trendPositive ? '↑' : trendNegative ? '↓' : ''}
                {Math.abs(trend)}%
              </span>
            )}
            {sub && <span className="text-xs text-muted">{sub}</span>}
          </div>
        )}
      </div>

      {icon && (
        <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-tint text-indigo">
          {icon}
        </div>
      )}
    </div>
  );
}
