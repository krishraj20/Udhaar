import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import Button from './Button';

export default function EmptyState({
  icon: IconOrNode,
  title,
  message,
  actionLabel,
  onAction,
  className = '',
}) {
  const { t } = useLanguage();
  const displayTitle = title || t('common_nothing_here');

  const renderIcon = () => {
    if (!IconOrNode) {
      return (
        <div className="cb-well w-12 h-12 rounded-xl flex items-center justify-center mb-3.5 border border-[var(--cb-line)]">
          <svg
            className="w-6 h-6 text-muted"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.6}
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
        <div className="cb-well w-12 h-12 rounded-xl flex items-center justify-center mb-3.5 border border-[var(--cb-line)]">
          <IconComponent className="w-6 h-6 text-muted" />
        </div>
      );
    }

    return (
      <div className="cb-well w-12 h-12 rounded-xl flex items-center justify-center mb-3.5 text-2xl border border-[var(--cb-line)]" aria-hidden="true">
        {IconOrNode}
      </div>
    );
  };

  return (
    <div className={`flex flex-col items-center justify-center text-center py-10 px-4 animate-fade-in ${className}`}>
      {renderIcon()}
      <h3 className="text-base font-semibold text-navy mb-1.5">{displayTitle}</h3>
      {message && <p className="text-sm text-muted max-w-sm mb-5">{message}</p>}
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
