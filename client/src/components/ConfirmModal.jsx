import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import Button from './Button';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { theme, palette } = useTheme();
  const { t } = useLanguage();

  const resolvedTitle = title || t('common_confirm');
  const resolvedConfirm = confirmLabel || t('common_confirm');
  const resolvedCancel = cancelLabel || t('common_cancel');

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
    danger: 'bg-red text-white hover:opacity-90',
    warning: 'bg-amber text-white hover:opacity-90',
    primary: 'cb-btn-ink',
  };

  const modalContent = (
    <div
      data-theme={theme}
      data-palette={palette}
      className="cb fixed inset-0 z-[70] flex justify-center items-start p-4 bg-[rgba(14,24,32,0.28)] backdrop-blur-[6px] overflow-y-auto overscroll-contain animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel?.();
      }}
    >
      <div className="cb-float my-auto rounded-xl w-full max-w-md p-6 animate-slide-down">
        <h2 id="confirm-modal-title" className="text-lg font-semibold tracking-tight text-navy mb-2">
          {resolvedTitle}
        </h2>
        {message && <p className="text-sm text-muted mb-6 leading-relaxed">{message}</p>}

        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={loading}>
            {resolvedCancel}
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 h-[34px] px-4 text-[13px] font-medium rounded-lg transition-all duration-150 disabled:opacity-50 ${
              variantStyles[variant] || variantStyles.danger
            }`}
          >
            {loading && (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {loading ? t('common_processing') : resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
