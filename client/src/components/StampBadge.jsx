const statusStyles = {
  paid: 'text-sage border-sage',
  pending: 'text-mustard border-mustard',
  overdue: 'text-danger border-danger',
  closed: 'text-ink/50 border-ink/50',
  active: 'text-sage border-sage',
  partial: 'text-mustard border-mustard',
  defaulted: 'text-danger border-danger',
  low: 'text-sage border-sage',
  medium: 'text-mustard border-mustard',
  high: 'text-danger border-danger',
};

const statusLabels = {
  paid: 'Paid',
  pending: 'Pending',
  overdue: 'Overdue',
  closed: 'Closed',
  active: 'Active',
  partial: 'Partial',
  defaulted: 'Defaulted',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

/**
 * Rubber-stamp style status badge (double border, rotated ≈ -8°).
 *
 * @param {'paid'|'pending'|'overdue'|'closed'|'active'|'partial'|'defaulted'|'low'|'medium'|'high'} status
 */
export default function StampBadge({ status = 'pending', label, lateDays, className = '' }) {
  const style = statusStyles[status] || statusStyles.pending;
  let text = label || statusLabels[status] || status;

  if (status === 'overdue' && lateDays && !label) {
    text = `Overdue (${lateDays}d late)`;
  }

  return (
    <span
      className={`stamp-badge ${style} ${className}`}
      role="status"
      aria-label={text}
    >
      {text}
    </span>
  );
}

