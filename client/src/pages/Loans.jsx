import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Loans() {
  const { token } = useAuth();

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const [formData, setFormData] = useState({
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

  const lenderTypes = [
    { id: 'bank', label: 'Commercial / Co-op Bank' },
    { id: 'SHG', label: 'Self-Help Group (SHG)' },
    { id: 'MFI', label: 'Microfinance Institution (MFI)' },
    { id: 'moneylender', label: 'Local Moneylender' },
    { id: 'friend', label: 'Friends & Family' },
    { id: 'other', label: 'Other Micro-Credit' },
  ];

  // Fetch loans from backend
  const fetchLoans = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/loans', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('Failed to load loans');
      }

      const data = await res.json();
      setLoans(data.loans || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchLoans();
    }
  }, [token]);

  // Live calculation for preview
  const livePreview = useMemo(() => {
    const P = parseFloat(formData.principal) || 0;
    const rate = parseFloat(formData.interest_rate) || 0;
    const n = parseInt(formData.tenure_count, 10) || 1;
    const freq = formData.frequency;
    const type = formData.interest_type;
    const start = formData.start_date;

    if (P <= 0 || n <= 0 || !start) {
      return null;
    }

    const N_map = { daily: 365, weekly: 52, monthly: 12 };
    const N = N_map[freq] || 12;
    const r = (rate / 100) / N;
    const totalYears = n / N;

    let totalInterest = 0;
    let installmentAmt = 0;

    if (type === 'flat') {
      totalInterest = P * (rate / 100) * totalYears;
      const totalPayable = P + totalInterest;
      installmentAmt = totalPayable / n;
    } else {
      // Reducing balance EMI
      if (r > 0) {
        const compound = Math.pow(1 + r, n);
        installmentAmt = P * (r * compound) / (compound - 1);
        totalInterest = (installmentAmt * n) - P;
      } else {
        installmentAmt = P / n;
        totalInterest = 0;
      }
    }

    // Projected End Date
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

  const handleCreateLoan = async (e) => {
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
      const res = await fetch('/api/loans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create loan.');
      }

      setShowModal(false);
      // Reset form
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

      fetchLoans();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Aggregated totals
  const totalPrincipal = loans.reduce((sum, l) => sum + (parseFloat(l.principal) || 0), 0);
  const totalBalance = loans.reduce((sum, l) => sum + (parseFloat(l.balance) || 0), 0);
  const activeLoansCount = loans.filter((l) => l.status === 'active').length;

  return (
    <div className="space-y-8">
      {/* ── Page Header with Action Button ─────────────────── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Loans"
          subtitle="Manage active micro-loans, lender terms, and automatic schedules."
          className="!mb-0"
        />
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowModal(true)}
          className="!text-xs shrink-0"
        >
          + Add New Loan
        </Button>
      </div>

      {/* ── Top Summary InfoChips ───────────────────────────── */}
      {loans.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <InfoChip color="sage">
            {activeLoansCount} Active {activeLoansCount === 1 ? 'Loan' : 'Loans'}
          </InfoChip>
          <InfoChip color="ink">
            ₹{totalPrincipal.toLocaleString('en-IN')} Total Borrowed
          </InfoChip>
          <InfoChip color="danger">
            ₹{totalBalance.toLocaleString('en-IN')} Outstanding Balance
          </InfoChip>
        </div>
      )}

      {/* ── Loading State ───────────────────────────────────── */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <LoadingSkeleton variant="card" count={3} />
        </div>
      )}

      {/* ── Error State ─────────────────────────────────────── */}
      {error && (
        <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* ── Empty State ─────────────────────────────────────── */}
      {!loading && !error && loans.length === 0 && (
        <StampCard>
          <EmptyState
            icon="📋"
            title="No micro-loans yet"
            message="Add your first loan from a bank, SHG, MFI, cooperative, or moneylender. VendorLoan Tracker will automatically generate an exact repayment schedule."
            actionLabel="+ Add First Loan"
            onAction={() => setShowModal(true)}
          />
        </StampCard>
      )}

      {/* ── Loans Grid (Stamp Ticket Cards) ─────────────────── */}
      {!loading && loans.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loans.map((loan) => (
            <Link
              key={loan.id}
              to={`/loans/${loan.id}`}
              className="block group focus:outline-none"
            >
              <StampCard className="h-full flex flex-col justify-between transition-all group-hover:shadow-lg group-hover:-translate-y-1 duration-200">
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-ink group-hover:text-sage transition-colors line-clamp-1">
                        {loan.lender_name}
                      </h3>
                      <span className="text-[11px] font-heading uppercase tracking-wider text-ink/50 block mt-0.5">
                        {loan.lender_type} • {loan.interest_rate}% {loan.interest_type}
                      </span>
                    </div>
                    <StampBadge status={loan.status} />
                  </div>

                  {/* Financial Stats */}
                  <div className="grid grid-cols-2 gap-2 my-4 p-3 bg-bg/80 rounded-xl border border-ink/10">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-ink/50 block">Principal</span>
                      <span className="font-heading text-base font-extrabold text-ink">
                        ₹{loan.principal?.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-ink/50 block">Remaining</span>
                      <span className={`font-heading text-base font-extrabold ${loan.balance > 0 ? 'text-danger' : 'text-sage'}`}>
                        ₹{loan.balance?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5 my-3">
                    <div className="flex items-center justify-between text-[11px] text-ink/60 font-body">
                      <span>{loan.paid_installments_count || 0} of {loan.installment_count} paid</span>
                      <span className="font-bold font-heading text-ink">{loan.progress_percent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-bg rounded-full border border-ink/15 overflow-hidden">
                      <div
                        className="h-full bg-sage rounded-full transition-all"
                        style={{ width: `${loan.progress_percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Footer: Next Due Date */}
                <div className="mt-4 pt-3 border-t border-ink/10 flex items-center justify-between text-xs text-ink/60">
                  {loan.next_due_date ? (
                    <div>
                      <span className="text-[10px] text-ink/40 block">Next Due:</span>
                      <strong className="text-ink font-heading">{loan.next_due_date}</strong>
                    </div>
                  ) : (
                    <span className="text-sage font-bold">All installments settled ✓</span>
                  )}
                  <span className="font-heading font-bold text-ink group-hover:translate-x-1 transition-transform">
                    View Schedule →
                  </span>
                </div>
              </StampCard>
            </Link>
          ))}
        </div>
      )}

      {/* ── ADD LOAN MODAL ──────────────────────────────────── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl my-8">
            <StampCard className="!p-6 sm:!p-8 shadow-2xl relative">
              {/* Close button */}
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-bg border border-ink/20 flex items-center justify-center font-bold text-ink hover:bg-sage-soft transition-colors"
                aria-label="Close modal"
              >
                ✕
              </button>

              <div className="mb-6">
                <InfoChip color="sage" className="mb-2">
                  New Credit Record
                </InfoChip>
                <h2 className="font-heading text-2xl font-bold text-ink">
                  Add Micro-Loan
                </h2>
                <p className="text-xs text-ink/60 font-body mt-1">
                  Enter your lender details. The automatic repayment schedule will be computed immediately.
                </p>
              </div>

              {formError && (
                <div className="mb-5 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold flex items-center gap-2">
                  <span>⚠️</span>
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleCreateLoan} className="space-y-4 font-body">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Lender Name */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Lender Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      name="lender_name"
                      required
                      value={formData.lender_name}
                      onChange={handleInputChange}
                      placeholder="e.g. Canara Bank, Gramin SHG"
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    />
                  </div>

                  {/* Lender Type */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Lender Type <span className="text-danger">*</span>
                    </label>
                    <select
                      name="lender_type"
                      value={formData.lender_type}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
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
                  {/* Principal */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Principal (₹) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      name="principal"
                      required
                      min={100}
                      step={100}
                      value={formData.principal}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    />
                  </div>

                  {/* Annual Interest Rate */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Annual Interest (%)
                    </label>
                    <input
                      type="number"
                      name="interest_rate"
                      min={0}
                      step={0.1}
                      value={formData.interest_rate}
                      onChange={handleInputChange}
                      placeholder="e.g. 12"
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    />
                  </div>

                  {/* Interest Type */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Interest Method
                    </label>
                    <select
                      name="interest_type"
                      value={formData.interest_type}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    >
                      <option value="flat">Flat Interest</option>
                      <option value="reducing">Reducing Balance</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Frequency */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Installment Frequency
                    </label>
                    <select
                      name="frequency"
                      value={formData.frequency}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily</option>
                    </select>
                  </div>

                  {/* Tenure Count */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      Total Installments <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      name="tenure_count"
                      required
                      min={1}
                      max={365}
                      value={formData.tenure_count}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    />
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                      First Start Date <span className="text-danger">*</span>
                    </label>
                    <input
                      type="date"
                      name="start_date"
                      required
                      value={formData.start_date}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm font-medium"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                    Notes / Terms (Optional)
                  </label>
                  <input
                    type="text"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="e.g. Cheque deposit held, SHG meeting on 5th"
                    className="w-full px-4 py-2 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage text-sm"
                  />
                </div>

                {/* ── LIVE SCHEDULE PREVIEW BOX ───────────────────── */}
                {livePreview && (
                  <div className="p-4 bg-sage-soft/70 border-2 border-dashed border-ink/30 rounded-2xl">
                    <span className="text-[11px] font-heading font-extrabold uppercase tracking-widest text-ink/60 block mb-2">
                      Live Schedule Preview
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-2 bg-white rounded-xl border border-ink/15">
                        <span className="text-[10px] uppercase font-bold text-ink/50 block">Installment</span>
                        <span className="font-heading text-sm font-black text-ink">
                          ₹{livePreview.installment_amount?.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[9px] text-ink/40 block">/{formData.frequency}</span>
                      </div>

                      <div className="p-2 bg-white rounded-xl border border-ink/15">
                        <span className="text-[10px] uppercase font-bold text-ink/50 block">Total Interest</span>
                        <span className="font-heading text-sm font-black text-mustard">
                          ₹{livePreview.total_interest?.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[9px] text-ink/40 block">{formData.interest_type}</span>
                      </div>

                      <div className="p-2 bg-white rounded-xl border border-ink/15">
                        <span className="text-[10px] uppercase font-bold text-ink/50 block">Total Repayment</span>
                        <span className="font-heading text-sm font-black text-ink">
                          ₹{livePreview.total_payable?.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[9px] text-ink/40 block">{formData.tenure_count} installments</span>
                      </div>

                      <div className="p-2 bg-white rounded-xl border border-ink/15">
                        <span className="text-[10px] uppercase font-bold text-ink/50 block">Final Due Date</span>
                        <span className="font-heading text-xs font-black text-ink block mt-1">
                          {livePreview.end_date}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-3 flex items-center justify-end gap-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting ? 'Generating Schedule…' : 'Save Loan & Generate Schedule →'}
                  </Button>
                </div>
              </form>
            </StampCard>
          </div>
        </div>
      )}
    </div>
  );
}
