import Button from './Button';

/**
 * Centred empty-state placeholder with icon, message, and optional CTA.
 */
export default function EmptyState({
  icon,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-16 px-6 ${className}`}
    >
      {/* Icon */}
      {icon ? (
        <span className="text-5xl mb-4" aria-hidden="true">
          {icon}
        </span>
      ) : (
        <svg
          className="w-16 h-16 mb-4 text-ink/20"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
          />
        </svg>
      )}

      <h2 className="font-heading text-subheading text-ink mb-1">{title}</h2>
      {message && <p className="text-sm text-ink/50 max-w-xs">{message}</p>}

      {actionLabel && onAction && (
        <div className="mt-6">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

