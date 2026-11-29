/**
 * Page-level header — big Unbounded heading + small muted subtitle.
 */
export default function PageHeader({ title, subtitle, children, className = '' }) {
  return (
    <header className={`mb-8 ${className}`}>
      <h1 className="font-heading text-display text-ink leading-none tracking-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 text-sm text-ink/60 font-body max-w-xl">{subtitle}</p>
      )}
      {children && <div className="mt-4">{children}</div>}
    </header>
  );
}

