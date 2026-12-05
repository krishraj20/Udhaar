import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';

const lenderTypes = [
  { id: 'bank', label: 'Commercial / Co-op Bank' },
  { id: 'SHG', label: 'Self-Help Group (SHG)' },
  { id: 'MFI', label: 'Microfinance Institution (MFI)' },
  { id: 'moneylender', label: 'Local Moneylender' },
  { id: 'friend', label: 'Friends & Family' },
  { id: 'other', label: 'Other Micro-Credit' },
];

/**
 * Dual-purpose Add / Edit Micro-Loan modal.
 * Pass `initialLoan` + `totalPaid` to edit an existing loan (calls PUT /api/loans/:id).
 */
export default function AddLoanModal({
  isOpen,
  onClose,
  onCreated,
  onUpdated,
  initialLoan = null,
  totalPaid = 0,
}) {
  const { token } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];
  const isEdit = Boolean(initialLoan);
  const termsLocked = isEdit && Number(totalPaid) > 0;

  const getDefaultState = () => ({
    lender_name: initialLoan?.lender_name || '',
    lender_type: initialLoan?.lender_type || 'bank',
    principal: initialLoan ? String(initialLoan.principal) : '25000',
    interest_rate: initialLoan ? String(initialLoan.interest_rate) : '12',
    interest_type: initialLoan?.interest_type || 'flat',
    start_date: initialLoan?.start_date || todayStr,
    tenure_count: initialLoan ? String(initialLoan.tenure_count) : '6',
    frequency: initialLoan?.frequency || 'monthly',
    notes: initialLoan?.notes || '',
  });

  const [formData, setFormData] = useState(getDefaultState);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData(getDefaultState());
      setFormError('');
    }
  }, [isOpen, initialLoan]);

  const livePreview = useMemo(() => {
    const P = parseFloat(formData.principal) || 0;
    const rate = parseFloat(formData.interest_rate) || 0;
    const n = parseInt(formData.tenure_count, 10) || 1;
    const freq = formData.frequency;
    const type = formData.interest_type;
    const start = formData.start_date;

    if (P <= 0 || n <= 0 || !start) return null;

    const N_map = { daily: 365, weekly: 52, monthly: 12 };
    const N = N_map[freq] || 12;
    const r = rate / 100 / N;
    const totalYears = n / N;

    let totalInterest = 0;
    let installmentAmt = 0;

    if (type === 'flat') {
      totalInterest = P * (rate / 100) * totalYears;
      const totalPayable = P + totalInterest;
      installmentAmt = totalPayable / n;
    } else {
      if (r > 0) {
        const compound = Math.pow(1 + r, n);
        installmentAmt = (P * (r * compound)) / (compound - 1);
        totalInterest = installmentAmt * n - P;
      } else {
        installmentAmt = P / n;
        totalInterest = 0;
      }
    }

    let endDate = start;
    try {
      if (freq === 'daily') {
        const d = new Date(start + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + n);
        endDate = d.toISOString().split('T')[0];
      } else if (freq === 'weekly') {
        const d = new Date(start + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + n * 7);
        endDate = d.toISOString().split('T')[0];
      } else {
        const parts = start.split('-').map(Number);
        const y = parts[0];
        const m = parts[1] - 1;
        const d = parts[2];
        const targetMonthIdx = m + n;
        const targetYear = y + Math.floor(targetMonthIdx / 12);
        const targetMonth = ((targetMonthIdx % 12) + 12) % 12;
        const maxDays = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
        const finalDay = Math.min(d, maxDays);
        endDate = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(finalDay).padStart(2, '0')}`;
      }
    } catch {
      endDate = '—';
    }

    return {
      installment_amount: Math.round(installmentAmt * 100) / 100,
      total_interest: Math.max(0, Math.round(totalInterest * 100) / 100),
      total_payable: Math.round((P + Math.max(0, totalInterest)) * 100) / 100,
      end_date: endDate,
    };
  }, [formData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.lender_name.trim()) {
      setFormError('Please enter the lender name.');
      return;
    }
    if (!formData.principal || parseFloat(formData.principal) <= 0) {
      setFormError('Please enter a valid loan principal amount.');
      return;
    }
    if (!formData.tenure_count || parseInt(formData.tenure_count, 10) < 1) {
      setFormError('Tenure count must be at least 1 installment.');
      return;
    }

    setSubmitting(true);
    try {
      const url = isEdit ? `/api/loans/${initialLoan.id}` : '/api/loans';
      const method = isEdit ? 'PUT' : 'POST';

      const payload = termsLocked
        ? {
            lender_name: formData.lender_name,
            lender_type: formData.lender_type,
            notes: formData.notes,
          }
        : formData;

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to ${isEdit ? 'update' : 'create'} loan.`);
      }

      if (isEdit) {
        onUpdated?.(data);
        window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'loan-updated', data } }));
      } else {
        setFormData({
          lender_name: '',
          lender_type: 'bank',
          principal: '25000',
          interest_rate: '12',
          interest_type: 'flat',
          start_date: todayStr,
          tenure_count: '6',
          frequency: 'monthly',
          notes: '',
        });
        onCreated?.(data);
        window.dispatchEvent(new CustomEvent('vlt:data-updated', { detail: { type: 'loan', data } }));
      }
      onClose?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Micro-Loan' : 'Add Micro-Loan'}
      subtitle={
        isEdit
          ? 'Update lender details, notes, or terms.'
          : 'Enter lender details to generate your repayment schedule automatically.'
      }
      size="xl"
    >
      {formError && (
        <div className="mb-4 p-3 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium">
          {formError}
        </div>
      )}

      {termsLocked && (
        <div className="mb-4 p-3 rounded-btn bg-surface border border-border text-xs text-muted">
          Principal, interest rate, and tenure cannot be edited because repayments have already been recorded. You can still update the lender name, type, and notes.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Lender Name"
            name="lender_name"
            required
            value={formData.lender_name}
            onChange={handleInputChange}
            placeholder="e.g. Canara Bank, Gramin SHG"
          />

          <div>
            <label htmlFor="loan-lender-type" className="block text-sm font-medium text-navy mb-1.5">
              Lender Type <span className="text-red">*</span>
            </label>
            <select
              id="loan-lender-type"
              name="lender_type"
              value={formData.lender_type}
              onChange={handleInputChange}
              className="w-full rounded-btn border border-border bg-white px-3.5 py-2 text-sm text-navy hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none transition-colors"
            >
              {lenderTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Principal (₹)"
            name="principal"
            type="number"
            required
            disabled={termsLocked}
            min={100}
            step={100}
            value={formData.principal}
            onChange={handleInputChange}
            className={`tabular-nums ${termsLocked ? 'bg-surface text-muted cursor-not-allowed' : ''}`}
          />
          <Input
            label="Annual Interest (%)"
            name="interest_rate"
            type="number"
            disabled={termsLocked}
            min={0}
            step={0.1}
            value={formData.interest_rate}
            onChange={handleInputChange}
            placeholder="e.g. 12"
            className={`tabular-nums ${termsLocked ? 'bg-surface text-muted cursor-not-allowed' : ''}`}
          />
          <div>
            <label htmlFor="loan-interest-type" className="block text-sm font-medium text-navy mb-1.5">
              Interest Method
            </label>
            <select
              id="loan-interest-type"
              name="interest_type"
              disabled={termsLocked}
              value={formData.interest_type}
              onChange={handleInputChange}
              className={`w-full rounded-btn border border-border px-3.5 py-2 text-sm focus:border-indigo focus:outline-none transition-colors ${
                termsLocked ? 'bg-surface text-muted cursor-not-allowed' : 'bg-white text-navy hover:border-navy/30'
              }`}
            >
              <option value="flat">Flat Interest</option>
              <option value="reducing">Reducing Balance</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="loan-frequency" className="block text-sm font-medium text-navy mb-1.5">
              Frequency
            </label>
            <select
              id="loan-frequency"
              name="frequency"
              disabled={termsLocked}
              value={formData.frequency}
              onChange={handleInputChange}
              className={`w-full rounded-btn border border-border px-3.5 py-2 text-sm focus:border-indigo focus:outline-none transition-colors ${
                termsLocked ? 'bg-surface text-muted cursor-not-allowed' : 'bg-white text-navy hover:border-navy/30'
              }`}
            >
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="daily">Daily</option>
            </select>
          </div>

          <Input
            label="Total Installments"
            name="tenure_count"
            type="number"
            required
            disabled={termsLocked}
            min={1}
            max={365}
            value={formData.tenure_count}
            onChange={handleInputChange}
            className={`tabular-nums ${termsLocked ? 'bg-surface text-muted cursor-not-allowed' : ''}`}
          />

          <Input
            label="First Start Date"
            name="start_date"
            type="date"
            required
            disabled={termsLocked}
            value={formData.start_date}
            onChange={handleInputChange}
            className={termsLocked ? 'bg-surface text-muted cursor-not-allowed' : ''}
          />
        </div>

        <Input
          label="Notes / Terms (Optional)"
          name="notes"
          type="text"
          value={formData.notes}
          onChange={handleInputChange}
          placeholder="e.g. SHG meeting on 5th"
        />

        {livePreview && !termsLocked && (
          <div className="p-4 bg-surface border border-border rounded-card">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-3">
              Schedule Preview
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-white rounded-btn border border-border">
                <span className="text-xs text-muted block">Installment</span>
                <span className="text-base font-semibold text-navy tabular-nums">
                  ₹{livePreview.installment_amount?.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-muted block">/{formData.frequency}</span>
              </div>

              <div className="p-3 bg-white rounded-btn border border-border">
                <span className="text-xs text-muted block">Total Interest</span>
                <span className="text-base font-semibold text-amber tabular-nums">
                  ₹{livePreview.total_interest?.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-muted block">{formData.interest_type}</span>
              </div>

              <div className="p-3 bg-white rounded-btn border border-border">
                <span className="text-xs text-muted block">Total Payable</span>
                <span className="text-base font-semibold text-navy tabular-nums">
                  ₹{livePreview.total_payable?.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-muted block">{formData.tenure_count} terms</span>
              </div>

              <div className="p-3 bg-white rounded-btn border border-border">
                <span className="text-xs text-muted block">Final Due Date</span>
                <span className="text-sm font-semibold text-navy tabular-nums mt-1 block">
                  {livePreview.end_date}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-3">
          <Button variant="secondary" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" type="submit" disabled={submitting}>
            {submitting
              ? isEdit
                ? 'Saving Changes…'
                : 'Generating Schedule…'
              : isEdit
                ? 'Save Changes'
                : 'Save Loan & Generate Schedule'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
