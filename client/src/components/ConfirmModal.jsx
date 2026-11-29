import { useEffect } from 'react';
import Button from './Button';

/**
 * High-tactile confirmation dialog in stamp-card style.
 * Replaces default browser window.confirm with accessible, branded modal.
 */
export default function ConfirmModal({
  isOpen,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      {/* Modal Card */}
      <div className="relative w-full max-w-md bg-white border-2 border-ink rounded-2xl shadow-sticker p-6 transition-all select-none">
        {/* Scallop-style header stamp */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`font-heading text-[10px] font-black px-2.5 py-0.5 border-2 uppercase tracking-wider ${
              variant === 'danger'
                ? 'border-danger text-danger rotate-[-3deg]'
                : 'border-mustard text-ink rotate-[-3deg] bg-mustard/20'
            }`}
          >
            CONFIRMATION REQUIRED
          </span>
          <button
            onClick={onCancel}
            disabled={loading}
            className="text-ink/40 hover:text-ink text-sm font-bold p-1 disabled:opacity-50"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {/* Title */}
        <h3 id="confirm-modal-title" className="font-heading text-lg font-black text-ink">
          {title}
        </h3>

        {/* Message */}
        {message && (
          <p className="mt-2 text-sm text-ink/75 font-body leading-relaxed">
            {message}
          </p>
        )}

        {/* Actions */}
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

