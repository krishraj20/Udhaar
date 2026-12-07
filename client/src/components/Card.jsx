const TONE_MAP = {
  default: 'cb-pane',
};

/**
 * Neutral surface card with 1px border.
 */
export default function Card({
  children,
  tone = 'default',
  className = '',
  as: Tag = 'div',
  ...props
}) {
  const surfaceClass = TONE_MAP[tone] || TONE_MAP.default;

  return (
    <Tag
      className={`${surfaceClass} p-5 sm:p-6 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
