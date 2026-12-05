import React from 'react';

const colorMap = {
  indigo: 'bg-indigo-tint text-indigo border-indigo/20',
  green: 'bg-green/10 text-green border-green/20',
  amber: 'bg-amber/10 text-amber border-amber/20',
  red: 'bg-red/10 text-red border-red/20',
  muted: 'bg-surface text-muted border-border',
  sage: 'bg-sage/15 text-navy border-sage/40',
  // Legacy aliases for smooth transition
  danger: 'bg-red/10 text-red border-red/20',
  mustard: 'bg-amber/10 text-amber border-amber/20',
  ink: 'bg-surface text-navy border-border',
};

export default function InfoChip({
  children,
  color = 'muted',
  icon: IconOrNode,
  className = '',
  ...props
}) {
  const classes = colorMap[color] || colorMap.muted;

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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${classes} ${className}`}
      {...props}
    >
      {renderIcon()}
      {children}
    </span>
  );
}
