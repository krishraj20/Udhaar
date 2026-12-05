import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Button from './Button';

export default function ConfirmModal({
  isOpen,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape' && !loading) {
        onCancel?.();
      }
    },
    [onCancel, loading]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const variantStyles = {
    danger: 'bg-red text-white hover:bg-red/90',
    warning: 'bg-amber text-white hover:bg-amber/90',
    primary: 'bg-indigo text-white hover:bg-indigo-hover',
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[60] flex justify-center items-start p-4 bg-navy/25 backdrop-blur-[2px] overflow-y-auto overscroll-contain animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel?.();
      }}
    >
      <div className="my-auto bg-white rounded-card shadow-dropdown border border-border w-full max-w-md p-6 animate-slide-down">
        <h2 id="confirm-modal-title" className="text-section-title text-navy mb-2">
          {title}
        </h2>
        {message && <p className="text-sm text-muted mb-6 leading-relaxed">{message}</p>}

        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-btn transition-all duration-150 disabled:opacity-50 ${
              variantStyles[variant] || variantStyles.danger
            }`}
          >
            {loading && (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
