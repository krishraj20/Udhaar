import { useLanguage } from '../context/LanguageContext';

const statusConfig = {
  paid:      { dot: 'var(--cb-up)',    text: 'var(--cb-up)',    bg: 'var(--cb-up-soft)',    border: 'rgba(21, 128, 61, 0.2)',   key: 'status_paid' },
  active:    { dot: 'var(--cb-up)',    text: 'var(--cb-up)',    bg: 'var(--cb-up-soft)',    border: 'rgba(21, 128, 61, 0.2)',   key: 'status_active' },
  low:       { dot: 'var(--cb-up)',    text: 'var(--cb-up)',    bg: 'var(--cb-up-soft)',    border: 'rgba(21, 128, 61, 0.2)',   key: 'status_low' },
  pending:   { dot: 'var(--cb-warn)',  text: 'var(--cb-warn)',  bg: 'var(--cb-warn-soft)',  border: 'rgba(180, 83, 9, 0.2)',    key: 'status_pending' },
  partial:   { dot: 'var(--cb-warn)',  text: 'var(--cb-warn)',  bg: 'var(--cb-warn-soft)',  border: 'rgba(180, 83, 9, 0.2)',    key: 'status_partial' },
  medium:    { dot: 'var(--cb-warn)',  text: 'var(--cb-warn)',  bg: 'var(--cb-warn-soft)',  border: 'rgba(180, 83, 9, 0.2)',    key: 'status_medium' },
  overdue:   { dot: 'var(--cb-down)',  text: 'var(--cb-down)',  bg: 'var(--cb-down-soft)',  border: 'rgba(185, 28, 28, 0.2)',   key: 'status_overdue' },
  high:      { dot: 'var(--cb-down)',  text: 'var(--cb-down)',  bg: 'var(--cb-down-soft)',  border: 'rgba(185, 28, 28, 0.2)',   key: 'status_high' },
  defaulted: { dot: 'var(--cb-down)',  text: 'var(--cb-down)',  bg: 'var(--cb-down-soft)',  border: 'rgba(185, 28, 28, 0.2)',   key: 'status_defaulted' },
  closed:    { dot: 'var(--cb-faint)', text: 'var(--cb-muted)', bg: 'var(--cb-well)',       border: 'var(--cb-line)',           key: 'status_closed' },
};

/**
 * Understated semantic status indicator tag with small dot and 1px hairline border.
 */
export default function Badge({ status = 'pending', label, lateDays, className = '' }) {
  const { t } = useLanguage();
  const config = statusConfig[status] || statusConfig.pending;

  let text = label;
  if (!text) {
    text =
      status === 'overdue' && lateDays
        ? t('status_overdue_late', { days: lateDays })
        : t(config.key) || status;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-medium whitespace-nowrap border ${className}`}
      style={{
        background: config.bg,
        color: config.text,
        borderColor: config.border,
      }}
      role="status"
      aria-label={text}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ background: config.dot }}
        aria-hidden="true"
      />
      {text}
    </span>
  );
}
