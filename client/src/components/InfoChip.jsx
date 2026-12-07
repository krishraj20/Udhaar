import React from 'react';

const colorStyleMap = {
  indigo: { bg: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)', border: 'rgba(79, 70, 229, 0.18)' },
  green:  { bg: 'var(--cb-up-soft)',      color: 'var(--cb-up)',          border: 'rgba(21, 128, 61, 0.2)' },
  amber:  { bg: 'var(--cb-warn-soft)',    color: 'var(--cb-warn)',        border: 'rgba(180, 83, 9, 0.2)' },
  red:    { bg: 'var(--cb-down-soft)',    color: 'var(--cb-down)',        border: 'rgba(185, 28, 28, 0.2)' },
  muted:  { bg: 'var(--cb-well)',         color: 'var(--cb-muted)',       border: 'var(--cb-line)' },
  sage:   { bg: 'var(--cb-sea-soft)',     color: 'var(--cb-sea)',         border: 'rgba(15, 118, 110, 0.2)' },
};

export default function InfoChip({
  children,
  color = 'muted',
  icon: IconOrNode,
  className = '',
  ...props
}) {
  const palette = colorStyleMap[color] || colorStyleMap.muted;

  const renderIcon = () => {
    if (!IconOrNode) return null;
    if (typeof IconOrNode === 'function') {
      const IconComponent = IconOrNode;
      return <IconComponent className="w-3.5 h-3.5 shrink-0" />;
    }
    return <span className="shrink-0">{IconOrNode}</span>;
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-medium border ${className}`}
      style={{
        background: palette.bg,
        color: palette.color,
        borderColor: palette.border,
      }}
      {...props}
    >
      {renderIcon()}
      {children}
    </span>
  );
}
