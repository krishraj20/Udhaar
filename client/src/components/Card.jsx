const TONE_MAP = {
  glass: 'cb-pane',
  sky: 'cb-tile cb-sky',
  mint: 'cb-tile cb-mint',
  lemon: 'cb-tile cb-lemon',
  coral: 'cb-tile cb-coral',
  ocean: 'cb-ocean',
};

/**
 * Corbel surface card: frosted glass pane by default, or tinted tile (`tone="sky|mint|lemon|coral|ocean"`).
 */
export default function Card({
  children,
  tone = 'glass',
  className = '',
  hover = false,
  as: Tag = 'div',
  ...props
}) {
  const surfaceClass = TONE_MAP[tone] || TONE_MAP.glass;

  return (
    <Tag
      className={`${surfaceClass} p-5 sm:p-6 ${
        hover ? 'hover:-translate-y-0.5 transition-transform duration-200' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
