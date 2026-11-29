import { useEffect } from 'react';

/**
 * High-tactile "PAID" rubber-stamp confirmation toast.
 * Features a stamp pressing down animation (.animate-stamp-press)
 * with ink stamp rings and summary feedback.
 */
export default function PaidStampToast({ payment, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!payment) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-50 max-w-sm w-full p-4 bg-white/95 backdrop-blur border-2 border-ink rounded-2xl shadow-sticker overflow-hidden select-none"
      role="alert"
    >
      <div className="flex items-start gap-4">
        {/* Animated Rubber Stamp */}
        <div className="shrink-0 animate-stamp-press">
          <div className="w-16 h-16 rounded-full border-4 border-double border-sage flex flex-col items-center justify-center text-sage font-heading font-black text-center bg-sage-soft/30 shadow-sm">
            <span className="text-[8px] tracking-widest uppercase">★ VLT ★</span>
            <span className="text-sm tracking-wider uppercase leading-none">PAID</span>
            <span className="text-[7px] font-mono tracking-tighter opacity-80">VERIFIED</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 font-body">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-ink">
              Repayment Applied!
            </h4>
            <button
              onClick={onClose}
              className="text-ink/40 hover:text-ink text-xs font-bold p-1"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
          <p className="font-heading text-lg font-black text-ink mt-0.5">
            ₹{payment.payment?.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-ink/70 mt-1">
            Mode: <strong className="uppercase">{payment.payment?.mode}</strong>
            {payment.payment?.reference_no && ` • Ref: ${payment.payment.reference_no}`}
          </p>
          {payment.totals && (
            <p className="text-[11px] text-ink/50 mt-1">
              New Remaining Balance: ₹{payment.totals.balance?.toLocaleString('en-IN')}
              {payment.loan_status === 'closed' && (
                <span className="text-sage font-bold block mt-0.5">🎉 Loan is fully paid and closed!</span>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

