import React from 'react';
import Button from './Button';

export default function EmptyState({
  icon: IconOrNode,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
  className = '',
}) {
  const renderIcon = () => {
    if (!IconOrNode) {
      return (
        <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mb-4">
          <svg
            className="w-6 h-6 text-muted"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
            />
          </svg>
        </div>
      );
    }

    if (typeof IconOrNode === 'function') {
      const IconComponent = IconOrNode;
      return (
        <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mb-4">
          <IconComponent className="w-6 h-6 text-muted" />
        </div>
      );
    }

    return (
      <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center mb-4 text-2xl" aria-hidden="true">
        {IconOrNode}
      </div>
    );
  };

  return (
    <div className={`flex flex-col items-center justify-center text-center py-12 px-4 animate-fade-in ${className}`}>
      {renderIcon()}
      <h3 className="text-section-title text-navy mb-1.5">{title}</h3>
      {message && <p className="text-sm text-muted max-w-sm mb-5">{message}</p>}
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
