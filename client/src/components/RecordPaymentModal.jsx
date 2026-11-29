import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import StampCard from './StampCard';
import Button from './Button';
import InfoChip from './InfoChip';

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

  // Fetch active loans for dropdown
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

        if (!selectedLoanId && activeLoans.length > 0) {
          setSelectedLoanId(preselectedLoanId || activeLoans[0].id);
        }
      } catch (err) {
        console.error('Failed to load loans for payment:', err);
      }
    }

    if (isOpen) {
      loadLoans();
    }
  }, [isOpen, token, preselectedLoanId]);

  // When selected loan changes, pre-fill next due amount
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

    if (selectedLoanId) {
      loadDueInfo();
    }
  }, [selectedLoanId, token]);

  // Check for warnings whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (dueInfo?.balance && numAmount > dueInfo.balance) {
      setWarning(`Amount (₹${numAmount.toLocaleString('en-IN')}) is higher than the remaining loan balance (₹${dueInfo.balance.toLocaleString('en-IN')}). Excess funds will close the loan.`);
    } else {
      setWarning('');
    }
  }, [amount, dueInfo]);

  if (!isOpen) return null;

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

      onPaymentSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg my-8">
        <StampCard className="!p-6 sm:!p-8 shadow-2xl relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-bg border border-ink/20 flex items-center justify-center font-bold text-ink hover:bg-sage-soft transition-colors"
            aria-label="Close modal"
          >
            ✕
          </button>

          <div className="mb-6">
            <InfoChip color="sage" className="mb-2">
              Payment Voucher
            </InfoChip>
            <h2 className="font-heading text-2xl font-bold text-ink">
              Record Repayment
            </h2>
            <p className="text-xs text-ink/60 font-body mt-1">
              Apply funds to the oldest unpaid installment first. Balance updates immediately.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {warning && (
            <div className="mb-5 p-3 rounded-xl bg-mustard/20 border border-mustard text-ink text-xs font-semibold flex items-center gap-2">
              <span>ℹ️</span>
              <span>{warning}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 font-body">
            {/* Loan Selector */}
            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Select Loan <span className="text-danger">*</span>
              </label>
              <select
                value={selectedLoanId}
                onChange={(e) => setSelectedLoanId(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
              >
                {loans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lender_name} (Bal: ₹{l.balance?.toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>

            {/* Next Due Hint Banner */}
            {dueInfo && dueInfo.has_due && (
              <div className="p-3 bg-sage-soft/60 rounded-xl border border-ink/15 flex items-center justify-between text-xs">
                <div>
                  <span className="text-ink/50 block text-[10px] uppercase font-bold">
                    Next Due Installment #{dueInfo.next_installment?.installment_no}
                  </span>
                  <span className="font-heading font-bold text-ink">
                    ₹{dueInfo.next_installment?.suggested_amount?.toLocaleString('en-IN')} Due on {dueInfo.next_installment?.due_date}
                  </span>
                </div>
                {dueInfo.next_installment?.late_days > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger text-white">
                    {dueInfo.next_installment.late_days}d Overdue
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAmount(String(dueInfo.next_installment.suggested_amount))}
                    className="text-sage font-bold underline hover:text-ink text-[11px]"
                  >
                    Match Due
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Payment Amount */}
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Amount Paid (₹) <span className="text-danger">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-heading font-bold"
                />
              </div>

              {/* Payment Date */}
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Payment Date <span className="text-danger">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Payment Mode <span className="text-danger">*</span>
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                >
                  <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="cash">Cash in Hand</option>
                  <option value="bank">Bank Transfer / NEFT / IMPS</option>
                  <option value="other">Other / Cheque</option>
                </select>
              </div>

              {/* Reference Number */}
              <div>
                <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Reference / UTR # <span className="text-ink/40 font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder="e.g. UPI Ref / Receipt #"
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm"
                />
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Notes <span className="text-ink/40 font-normal lowercase">(optional)</span>
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Paid at SHG weekly gathering"
                className="w-full px-4 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-3">
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                type="submit"
                disabled={submitting || loadingDue}
              >
                {submitting ? 'Applying Repayment…' : 'Confirm Repayment →'}
              </Button>
            </div>
          </form>
        </StampCard>
      </div>
    </div>
  );
}

