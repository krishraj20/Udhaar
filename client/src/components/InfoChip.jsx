const colorMap = {
  sage: 'bg-sage-soft text-ink border-sage/30',
  mustard: 'bg-mustard/15 text-ink border-mustard/30',
  danger: 'bg-danger/10 text-danger border-danger/30',
  ink: 'bg-ink/5 text-ink border-ink/15',
};

/**
 * Small info pill — used for metrics, tags, and inline data.
 *
 * @param {'sage'|'mustard'|'danger'|'ink'} color
 */
export default function InfoChip({
  children,
  color = 'sage',
  icon,
  className = '',
  ...props
}) {
  const style = colorMap[color] || colorMap.sage;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${style} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </span>
  );
}

