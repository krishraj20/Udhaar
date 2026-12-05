const statusConfig = {
  paid:     { dot: 'bg-green',  text: 'text-green',  bg: 'bg-green/8',  border: 'border-green/20',  label: 'Paid' },
  active:   { dot: 'bg-green',  text: 'text-green',  bg: 'bg-green/8',  border: 'border-green/20',  label: 'Active' },
  low:      { dot: 'bg-green',  text: 'text-green',  bg: 'bg-green/8',  border: 'border-green/20',  label: 'Low' },
  pending:  { dot: 'bg-amber',  text: 'text-amber',  bg: 'bg-amber/8',  border: 'border-amber/20',  label: 'Due soon' },
  partial:  { dot: 'bg-amber',  text: 'text-amber',  bg: 'bg-amber/8',  border: 'border-amber/20',  label: 'Partial' },
  medium:   { dot: 'bg-amber',  text: 'text-amber',  bg: 'bg-amber/8',  border: 'border-amber/20',  label: 'Medium' },
  overdue:  { dot: 'bg-red',    text: 'text-red',    bg: 'bg-red/8',    border: 'border-red/20',    label: 'Overdue' },
  high:     { dot: 'bg-red',    text: 'text-red',    bg: 'bg-red/8',    border: 'border-red/20',    label: 'High' },
  defaulted:{ dot: 'bg-red',    text: 'text-red',    bg: 'bg-red/8',    border: 'border-red/20',    label: 'Defaulted' },
  closed:   { dot: 'bg-muted',  text: 'text-muted',  bg: 'bg-muted/8',  border: 'border-muted/20',  label: 'Closed' },
};

/**
 * Status pill badge with colored dot.
 */
export default function Badge({ status = 'pending', label, lateDays, className = '' }) {
  const config = statusConfig[status] || statusConfig.pending;
  let text = label || config.label || status;

  if (status === 'overdue' && lateDays && !label) {
    text = `Overdue (${lateDays}d late)`;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border} ${className}`}
      role="status"
      aria-label={text}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      {text}
    </span>
  );
}
