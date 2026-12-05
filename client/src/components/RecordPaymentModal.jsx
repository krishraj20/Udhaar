import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import Badge from './Badge';

export default function RecordPaymentModal({
  isOpen,
  onClose,
  preselectedLoanId,
  onPaymentSuccess,
}) {
  const { token } = useAuth();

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
        `Amount (₹${numAmount.toLocaleString('en-IN')}) exceeds the remaining balance (₹${dueInfo.balance.toLocaleString('en-IN')}). Excess funds will close the loan.`
      );
    } else {
      setWarning('');
    }
  }, [amount, dueInfo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }

    if (!selectedLoanId) {
      setError('Please select a loan.');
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
        throw new Error(data.error || 'Failed to record repayment.');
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
      title="Record Repayment"
      subtitle="Apply funds to the oldest unpaid installment first. Balance updates immediately."
      size="lg"
    >
      {error && (
        <div className="mb-4 p-3 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
          {error}
        </div>
      )}

      {warning && (
        <div className="mb-4 p-3 rounded-btn bg-amber/8 border border-amber/20 text-amber text-xs font-medium">
          {warning}
        </div>
      )}

      {loans.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm text-muted mb-4">You have no active loans to record a payment against.</p>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pay-loan-select" className="block text-sm font-medium text-navy mb-1.5">
              Select Loan <span className="text-red">*</span>
            </label>
            <select
              id="pay-loan-select"
              value={selectedLoanId}
              onChange={(e) => setSelectedLoanId(e.target.value)}
              required
              className="w-full rounded-btn border border-border bg-white px-3.5 py-2 text-sm text-navy hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none transition-colors"
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lender_name} (Bal: ₹{l.balance?.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          {dueInfo && dueInfo.has_due && (
            <div className="p-3.5 bg-surface rounded-btn border border-border flex items-center justify-between gap-3">
              <div>
                <span className="text-xs text-muted block">
                  Next Due Installment #{dueInfo.next_installment?.installment_no}
                </span>
                <span className="text-sm font-semibold text-navy tabular-nums">
                  ₹{dueInfo.next_installment?.suggested_amount?.toLocaleString('en-IN')} due on{' '}
                  {dueInfo.next_installment?.due_date}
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
                  Match Due
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Amount Paid (₹)"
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
              label="Payment Date"
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-mode-select" className="block text-sm font-medium text-navy mb-1.5">
                Payment Mode <span className="text-red">*</span>
              </label>
              <select
                id="pay-mode-select"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full rounded-btn border border-border bg-white px-3.5 py-2 text-sm text-navy hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none transition-colors"
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="cash">Cash in Hand</option>
                <option value="bank">Bank Transfer / NEFT / IMPS</option>
                <option value="other">Other / Cheque</option>
              </select>
            </div>

            <Input
              label="Reference / UTR #"
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. UPI Ref / Receipt #"
            />
          </div>

          <Input
            label="Notes (optional)"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Paid at SHG weekly gathering"
          />

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button variant="secondary" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" disabled={submitting || loadingDue}>
              {submitting ? 'Applying Repayment…' : 'Confirm Repayment'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
