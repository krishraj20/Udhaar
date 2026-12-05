import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function PaidStampToast({ payment, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose?.();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!payment) return null;

  const amount = payment.payment?.amount ?? payment.amount;
  const mode = payment.payment?.mode ?? payment.mode;
  const refNo = payment.payment?.reference_no ?? payment.reference_no;
  const balance = payment.totals?.balance ?? payment.balance;
  const loanStatus = payment.loan_status;

  const toastContent = (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-[70] animate-slide-down" role="alert">
      <div className="bg-white rounded-card shadow-dropdown border border-border p-4 sm:min-w-[300px] max-w-sm ml-auto flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="16" cy="16" r="16" fill="#1A8F5C" />
            <path
              d="M10 16.5L14 20.5L22 12.5"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-navy">Payment Recorded</p>
          {amount !== undefined && (
            <p className="text-lg font-semibold text-navy tabular-nums mt-0.5">
              ₹{Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="text-xs text-muted mt-0.5">
            {mode && <span className="uppercase font-medium text-navy">{mode}</span>}
            {refNo && <span> · Ref: {refNo}</span>}
          </p>
          {balance !== undefined && (
            <p className="text-xs text-muted mt-1 tabular-nums">
              Remaining balance: ₹{Number(balance).toLocaleString('en-IN')}
            </p>
          )}
          {loanStatus === 'closed' && (
            <p className="text-xs font-medium text-green mt-1">
              Loan fully paid and closed
            </p>
          )}
        </div>

        <button
          onClick={onClose}
          className="flex-shrink-0 text-muted hover:text-navy transition-colors p-1 rounded-btn"
          aria-label="Dismiss"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(toastContent, document.body) : toastContent;
}
