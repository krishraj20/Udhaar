import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import Badge from './Badge';
import Select from './Select';

export default function RecordPaymentModal({
  isOpen,
  onClose,
  preselectedLoanId,
  onPaymentSuccess,
}) {
  const { token } = useAuth();
  const { t } = useLanguage();

  const [loans, setLoans] = useState([]);
  const [selectedLoanId, setSelectedLoanId] = useState(preselectedLoanId || '');
  const [dueInfo, setDueInfo] = useState(null);
  const [loadingDue, setLoadingDue] = useState(false);

  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [mode, setMode] = useState('UPI');
  const [referenceNo, setReferenceNo] = useState('');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  useEffect(() => {
    if (preselectedLoanId) {
      setSelectedLoanId(String(preselectedLoanId));
    }
  }, [preselectedLoanId]);

  useEffect(() => {
    async function loadLoans() {
      if (!token) return;
      try {
        const res = await fetch('/api/loans', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const activeLoans = (data.loans || []).filter((l) => l.status !== 'closed');
        setLoans(activeLoans);

        if (preselectedLoanId) {
          setSelectedLoanId(String(preselectedLoanId));
        } else if (activeLoans.length > 0 && !selectedLoanId) {
          setSelectedLoanId(String(activeLoans[0].id));
        }
      } catch (err) {
        console.error('Failed to load loans for payment:', err);
      }
    }

    if (isOpen) {
      loadLoans();
    }
  }, [isOpen, token, preselectedLoanId]);

  useEffect(() => {
    async function loadDueInfo() {
      if (!selectedLoanId || !token) return;
      setLoadingDue(true);
      setError('');
      try {
        const res = await fetch(`/api/payments/next-due/${selectedLoanId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setDueInfo(data);

        if (data.has_due && data.next_installment?.suggested_amount) {
          setAmount(String(data.next_installment.suggested_amount));
        } else if (data.balance) {
          setAmount(String(data.balance));
        }
      } catch (err) {
        console.error('Failed to fetch due info:', err);
      } finally {
        setLoadingDue(false);
      }
    }

    if (isOpen && selectedLoanId) {
      loadDueInfo();
    }
  }, [isOpen, selectedLoanId, token]);

  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (dueInfo?.balance && numAmount > dueInfo.balance) {
      setWarning(
        t('pay_overpay_warn', {
          amount: numAmount.toLocaleString('en-IN'),
          balance: dueInfo.balance.toLocaleString('en-IN'),
        })
      );
    } else {
      setWarning('');
    }
  }, [amount, dueInfo, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError(t('pay_amount'));
      return;
    }

    if (!selectedLoanId) {
      setError(t('pay_select_loan'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          loan_id: selectedLoanId,
          amount: numAmount,
          payment_date: paymentDate,
          mode,
          reference_no: referenceNo.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('common_unable_connect'));
      }

      onPaymentSuccess?.(data);
      window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'payment', data } }));
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('pay_modal_title')}
      subtitle={t('pay_modal_sub')}
      size="lg"
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      {warning && (
        <div className="mb-4 p-3 rounded-lg bg-[var(--cb-warn-soft)] border border-amber/20 text-amber text-xs font-medium">
          {warning}
        </div>
      )}

      {loans.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm text-muted mb-4">{t('pay_no_active')}</p>
          <Button variant="secondary" size="sm" onClick={onClose}>{t('common_close')}</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pay-loan-select" className="block text-sm font-medium text-navy mb-1.5">
              {t('pay_select_loan')} <span className="text-red">*</span>
            </label>
            <Select
              id="pay-loan-select"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              required
              className="h-10 px-3.5 text-sm"
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lender_name} ({t('pay_bal_prefix')} ₹{l.balance?.toLocaleString('en-IN')})
                </option>
              ))}
            </Select>
          </div>

          {dueInfo && dueInfo.has_due && (
            <div className="p-3.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] flex items-center justify-between gap-3">
              <div>
                <span className="text-xs text-muted block">
                  {t('pay_next_due_inst', { num: dueInfo.next_installment?.installment_no })}
                </span>
                <span className="text-sm font-semibold text-navy tabular-nums">
                  {t('pay_due_on', {
                    amount: dueInfo.next_installment?.suggested_amount?.toLocaleString('en-IN'),
                    date: dueInfo.next_installment?.due_date,
                  })}
                </span>
              </div>
              {dueInfo.next_installment?.late_days > 0 ? (
                <Badge status="overdue" lateDays={dueInfo.next_installment.late_days} />
              ) : (
                <button
                  type="button"
                  onClick={() => setAmount(String(dueInfo.next_installment.suggested_amount))}
                  className="text-xs font-medium text-indigo hover:text-indigo-hover transition-colors shrink-0"
                >
                  {t('pay_match_due')}
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('pay_amount')}
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="tabular-nums font-semibold"
            />
            <Input
              label={t('pay_date')}
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-mode-select" className="block text-sm font-medium text-navy mb-1.5">
                {t('pay_mode')} <span className="text-red">*</span>
              </label>
              <Select
                id="pay-mode-select"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="h-10 px-3.5 text-sm"
              >
                <option value="UPI">{t('mode_UPI_full')}</option>
                <option value="cash">{t('mode_cash_full')}</option>
                <option value="bank">{t('mode_bank_full')}</option>
                <option value="other">{t('mode_other_full')}</option>
              </Select>
            </div>

            <Input
              label={t('pay_ref')}
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder={t('pay_ref_placeholder')}
            />
          </div>

          <Input
            label={t('sales_note_optional')}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('pay_notes_placeholder')}
          />

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button variant="secondary" size="sm" type="button" onClick={onClose}>
              {t('common_cancel')}
            </Button>
            <Button variant="primary" size="md" type="submit" disabled={submitting || loadingDue}>
              {submitting ? t('pay_applying') : t('pay_confirm')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
