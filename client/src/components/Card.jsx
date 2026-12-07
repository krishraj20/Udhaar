const TONE_MAP = {
  default: 'cb-pane',
};

/**
 * Neutral surface card with 1px border.
 */
export default function Card({
  children,
  tone = 'default',
  hover = false,
  className = '',
  as: Tag = 'div',
  ...props
}) {
  const surfaceClass = TONE_MAP[tone] || TONE_MAP.default;

  return (
    <Tag
      className={`${surfaceClass} p-5 sm:p-6 transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-[var(--cb-line-2)] hover:shadow-card-hover ${
        hover ? 'hover:-translate-y-0.5' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
