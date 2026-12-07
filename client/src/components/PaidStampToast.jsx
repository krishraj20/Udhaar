import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function PaidStampToast({ payment, onClose }) {
  const { theme, palette } = useTheme();
  const { t } = useLanguage();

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

  const modeLabel = mode ? t(`mode_${mode}`) || mode : null;

  const toastContent = (
    <div
      data-theme={theme}
      data-palette={palette}
      className="cb fixed bottom-[92px] lg:bottom-5 left-4 right-4 sm:left-auto sm:right-6 z-[90] pointer-events-none animate-slide-down"
      role="alert"
    >
      <div className="pointer-events-auto rounded-xl bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-card border border-[var(--cb-line)] p-3.5 pr-4 sm:min-w-[300px] max-w-sm ml-auto flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[var(--cb-up)] text-white flex items-center justify-center shrink-0 mt-0.5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{t('toast_recorded')}</p>
          {amount !== undefined && (
            <p className="text-base font-semibold tabular-nums mt-0.5">
              ₹{Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="text-xs opacity-80 mt-0.5">
            {modeLabel && <span className="font-semibold">{modeLabel}</span>}
            {refNo && <span> · {t('toast_ref', { ref: refNo })}</span>}
          </p>
          {balance !== undefined && (
            <p className="text-xs opacity-80 mt-1 tabular-nums">
              {t('toast_remaining', { balance: Number(balance).toLocaleString('en-IN') })}
            </p>
          )}
          {loanStatus === 'closed' && (
            <p className="text-xs font-semibold text-emerald-300 mt-1">
              {t('toast_closed')}
            </p>
          )}
        </div>

        <button
          onClick={onClose}
          className="shrink-0 opacity-70 hover:opacity-100 transition-opacity p-1 rounded-lg"
          aria-label={t('common_close')}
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
