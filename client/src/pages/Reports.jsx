import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import StampBadge from '../components/StampBadge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Reports() {
  const { token, user } = useAuth();
  const { t } = useTranslation();

  // Active Report Type: 'loan' | 'sales' | 'proof'
  const [reportType, setReportType] = useState('loan');

  // Loans list for selector
  const [loans, setLoans] = useState([]);
  const [selectedLoanId, setSelectedLoanId] = useState('');

  // Date range for sales report
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(thirtyDaysAgoStr);
  const [endDate, setEndDate] = useState(todayStr);

  // Preview & Download States
  const [previewData, setPreviewData] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  // Fetch loans for dropdown
  useEffect(() => {
    async function loadLoans() {
      if (!token) return;
      try {
        const res = await fetch('/api/loans', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const list = data.loans || [];
        setLoans(list);
        if (list.length > 0) {
          setSelectedLoanId(String(list[0].id));
        }
      } catch (err) {
        console.error('Failed to load loans:', err);
      }
    }
    loadLoans();
  }, [token]);

  // Fetch live preview when parameters change
  const fetchPreview = useCallback(async () => {
    if (!token) return;
    setLoadingPreview(true);
    setError('');
    try {
      let url = `/api/reports/preview?type=${reportType}`;
      if (reportType === 'loan' && selectedLoanId) {
        url += `&loan_id=${selectedLoanId}`;
      } else if (reportType === 'sales') {
        url += `&start_date=${startDate}&end_date=${endDate}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate report preview.');
      }
      setPreviewData(data);
    } catch (err) {
      console.error('Preview error:', err);
      setError(err.message || 'Unable to load preview.');
    } finally {
      setLoadingPreview(false);
    }
  }, [token, reportType, selectedLoanId, startDate, endDate]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  // Trigger file download (PDF or Excel)
  const handleDownload = async (format) => {
    if (!token) return;
    setDownloading(true);
    setError('');
    try {
      let endpoint = '';
      let defaultFilename = '';

      if (reportType === 'loan') {
        endpoint = `/api/reports/loan-statement/${selectedLoanId}?format=${format}`;
        defaultFilename = `Loan_Statement_${selectedLoanId}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      } else if (reportType === 'sales') {
        endpoint = `/api/reports/sales-profit?start_date=${startDate}&end_date=${endDate}&format=${format}`;
        defaultFilename = `Sales_Profit_${startDate}_to_${endDate}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      } else if (reportType === 'proof') {
        endpoint = `/api/reports/income-proof?format=pdf`;
        defaultFilename = `Income_Repayment_Proof_${(user?.name || 'Vendor').replace(/\s+/g, '_')}.pdf`;
      }

      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Download failed');
      }

      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = defaultFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Download error:', err);
      setError(err.message || 'Failed to download file.');
    } finally {
      setDownloading(false);
    }
  };

  // Helper date preset buttons
  const setDatePreset = (preset) => {
    const today = new Date();
    const endStr = today.toISOString().split('T')[0];
    let startD = new Date(today);

    if (preset === '7d') {
      startD.setDate(startD.getDate() - 7);
    } else if (preset === '30d') {
      startD.setDate(startD.getDate() - 30);
    } else if (preset === 'month') {
      startD = new Date(today.getFullYear(), today.getMonth(), 1);
    }

    setStartDate(startD.toISOString().split('T')[0]);
    setEndDate(endStr);
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title={t('reports_title')}
        subtitle={t('reports_subtitle')}
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-danger/10 border-2 border-danger text-danger text-xs font-bold flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')} className="text-danger/60 hover:text-danger text-sm">✕</button>
        </div>
      )}

      {/* ── Report Type Switcher Tabs ─────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setReportType('loan')}
          className={`p-4 rounded-2xl border-2 text-left transition-all select-none ${
            reportType === 'loan'
              ? 'bg-sage-soft border-ink shadow-sticker'
              : 'bg-white border-ink/20 hover:border-ink/50'
          }`}
        >
          <span className="text-xl block mb-1">📑</span>
          <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
            Loan Statement
          </h4>
          <p className="text-[11px] text-ink/70 font-body mt-0.5">
            Full schedule, installment status, payment history & balance per loan.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setReportType('sales')}
          className={`p-4 rounded-2xl border-2 text-left transition-all select-none ${
            reportType === 'sales'
              ? 'bg-sage-soft border-ink shadow-sticker'
              : 'bg-white border-ink/20 hover:border-ink/50'
          }`}
        >
          <span className="text-xl block mb-1">📈</span>
          <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
            Sales & Profit Report
          </h4>
          <p className="text-[11px] text-ink/70 font-body mt-0.5">
            Date-filtered sales revenue, operating expenses, and daily net profit.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setReportType('proof')}
          className={`p-4 rounded-2xl border-2 text-left transition-all select-none ${
            reportType === 'proof'
              ? 'bg-sage-soft border-ink shadow-sticker'
              : 'bg-white border-ink/20 hover:border-ink/50'
          }`}
        >
          <span className="text-xl block mb-1">📜</span>
          <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
            Income & Repayment Proof
          </h4>
          <p className="text-[11px] text-ink/70 font-body mt-0.5">
            Official verified certificate for banks, SHGs, MFIs, or loan applications.
          </p>
        </button>
      </div>

      {/* ── Filters & Configuration Bar ──────────────────────── */}
      <StampCard rotate={false} className="p-5 bg-white">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          {/* Options for Loan Statement */}
          {reportType === 'loan' && (
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Select Micro-Loan Account
              </label>
              <select
                value={selectedLoanId}
                onChange={(e) => setSelectedLoanId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-ink/20 bg-bg text-ink text-xs font-medium focus:border-sage focus:ring-1 focus:ring-sage"
              >
                {loans.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')} • {l.status?.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Options for Sales & Profit */}
          {reportType === 'sales' && (
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-ink mr-1">
                  Quick Presets:
                </span>
                <button
                  type="button"
                  onClick={() => setDatePreset('7d')}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-ink/20 hover:bg-sage-soft"
                >
                  Last 7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset('30d')}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-ink/20 hover:bg-sage-soft"
                >
                  Last 30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset('month')}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-ink/20 hover:bg-sage-soft"
                >
                  This Month
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-ink/70 mb-0.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-ink/20 bg-bg text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-ink/70 mb-0.5">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-ink/20 bg-bg text-xs font-medium"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Options for Income Proof */}
          {reportType === 'proof' && (
            <div className="flex-1">
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-ink block mb-1">
                Official Certification Mode
              </span>
              <p className="text-xs text-ink/70 font-body">
                Generates a verified PDF summary of your income, profit margins, and repayment track record.
              </p>
            </div>
          )}

          {/* Action Download Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleDownload('pdf')}
              disabled={downloading}
            >
              {downloading ? 'Preparing…' : t('btn_download_pdf')}
            </Button>

            {reportType !== 'proof' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDownload('excel')}
                disabled={downloading}
              >
                {downloading ? 'Preparing…' : t('btn_download_excel')}
              </Button>
            )}
          </div>
        </div>
      </StampCard>

      {/* ── Live On-Screen Report Preview ─────────────────────── */}
      <StampCard rotate={false} className="p-6 bg-white min-h-[300px]">
        <div className="flex items-center justify-between border-b border-ink/15 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-heading font-black uppercase tracking-wider text-ink">
              Live Document Preview
            </span>
            <InfoChip color="sage">Official Form</InfoChip>
          </div>
          <span className="text-[10px] uppercase font-mono text-ink/50">
            Rendered in Real-Time
          </span>
        </div>

        {loadingPreview ? (
          <div className="p-4">
            <LoadingSkeleton variant="table" count={4} />
          </div>
        ) : previewData ? (
          <div className="space-y-5">
            {/* 1. Loan Preview */}
            {previewData.type === 'loan' && previewData.loan && (
              <div>
                <div className="p-4 rounded-xl bg-sage-soft/50 border border-ink/20 flex flex-col sm:flex-row justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-heading font-black text-lg text-ink">
                      {previewData.loan.lender_name}
                    </h3>
                    <p className="text-xs text-ink/70">
                      Principal: <strong>₹{previewData.loan.principal?.toLocaleString('en-IN')}</strong> • Interest: {previewData.loan.interest_rate}% • Frequency: {previewData.loan.frequency?.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex gap-4 text-xs font-body">
                    <div>
                      <span className="text-ink/60 block text-[10px] uppercase font-bold">Total Repaid</span>
                      <strong className="text-sm font-heading font-bold text-ink">
                        ₹{previewData.summary?.total_repaid?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-ink/60 block text-[10px] uppercase font-bold">Balance Due</span>
                      <strong className="text-sm font-heading font-bold text-danger">
                        ₹{previewData.summary?.balance_due?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>

                <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ink mb-2">
                  Installment Schedule ({previewData.total_installments} Total)
                </h4>
                <div className="overflow-x-auto border border-ink/15 rounded-xl">
                  <table className="w-full text-xs font-body divide-y divide-ink/10">
                    <thead className="bg-sage font-heading font-bold text-ink">
                      <tr>
                        <th className="py-2 px-3 text-left">#</th>
                        <th className="py-2 px-3 text-left">Due Date</th>
                        <th className="py-2 px-3 text-right">Amount Due</th>
                        <th className="py-2 px-3 text-right">Paid</th>
                        <th className="py-2 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/5 bg-white">
                      {previewData.schedule?.map((item) => (
                        <tr key={item.id} className="hover:bg-bg/40">
                          <td className="py-2 px-3 font-mono">{item.installment_no}</td>
                          <td className="py-2 px-3">{item.due_date}</td>
                          <td className="py-2 px-3 text-right font-medium">₹{item.amount_due?.toLocaleString('en-IN')}</td>
                          <td className="py-2 px-3 text-right font-medium text-sage">₹{item.amount_paid?.toLocaleString('en-IN')}</td>
                          <td className="py-2 px-3 text-center">
                            <StampBadge status={item.status} className="scale-75" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 2. Sales Preview */}
            {previewData.type === 'sales' && (
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-sage-soft/50 border border-ink/20 mb-4 text-xs">
                  <div>
                    <span className="text-ink/60 text-[10px] uppercase font-bold block">Total Sales</span>
                    <strong className="font-heading font-black text-base text-ink">
                      ₹{previewData.summary?.total_sales?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-ink/60 text-[10px] uppercase font-bold block">Total Expenses</span>
                    <strong className="font-heading font-black text-base text-danger">
                      ₹{previewData.summary?.total_expenses?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-ink/60 text-[10px] uppercase font-bold block">Net Profit</span>
                    <strong className="font-heading font-black text-base text-ink">
                      ₹{previewData.summary?.net_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-ink/60 text-[10px] uppercase font-bold block">Daily Avg Profit</span>
                    <strong className="font-heading font-black text-base text-ink">
                      ₹{previewData.summary?.avg_daily_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>

                <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ink mb-2">
                  Daily Entries Breakdown ({previewData.total_rows} Days)
                </h4>
                <div className="overflow-x-auto border border-ink/15 rounded-xl">
                  <table className="w-full text-xs font-body divide-y divide-ink/10">
                    <thead className="bg-sage font-heading font-bold text-ink">
                      <tr>
                        <th className="py-2 px-3 text-left">Date</th>
                        <th className="py-2 px-3 text-right">Sales</th>
                        <th className="py-2 px-3 text-right">Expenses</th>
                        <th className="py-2 px-3 text-left">Category</th>
                        <th className="py-2 px-3 text-right">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/5 bg-white">
                      {previewData.rows?.map((row) => (
                        <tr key={row.id} className="hover:bg-bg/40">
                          <td className="py-2 px-3 font-mono">{row.entry_date}</td>
                          <td className="py-2 px-3 text-right">₹{row.sales_amount?.toLocaleString('en-IN')}</td>
                          <td className="py-2 px-3 text-right text-danger">₹{row.expense_amount?.toLocaleString('en-IN')}</td>
                          <td className="py-2 px-3 uppercase text-[11px] font-medium">{row.expense_category}</td>
                          <td className="py-2 px-3 text-right font-bold">
                            ₹{(row.sales_amount - row.expense_amount)?.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. Proof Preview */}
            {previewData.type === 'proof' && (
              <div className="p-6 rounded-2xl border-2 border-ink bg-bg space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-ink/15 pb-4">
                  <div>
                    <span className="text-[10px] font-heading font-bold uppercase tracking-widest text-ink/60">
                      Official Document Preview
                    </span>
                    <h3 className="font-heading font-black text-xl text-ink">
                      Certificate of Income & Repayment Track Record
                    </h3>
                    <p className="text-xs text-ink/70">
                      Vendor: <strong>{previewData.vendor_name}</strong> • Stall: {previewData.shop_type}
                    </p>
                  </div>
                  <div className="shrink-0 border-2 border-sage px-3 py-1.5 rounded-xl bg-sage-soft/60 text-center">
                    <span className="text-[9px] uppercase font-bold text-ink/60 block">Credit Score</span>
                    <span className="font-heading font-black text-lg text-ink">
                      {previewData.repayment_score} / 100
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-white rounded-xl border border-ink/15 space-y-2">
                    <span className="font-heading font-bold text-[11px] uppercase tracking-wider text-ink block">
                      Revenue Standing (Last 30 Days)
                    </span>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Total Sales:</span>
                      <strong>₹{previewData.total_sales_30d?.toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Net Profit:</span>
                      <strong className="text-ink font-bold">₹{previewData.net_profit_30d?.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <div className="p-3.5 bg-white rounded-xl border border-ink/15 space-y-2">
                    <span className="font-heading font-bold text-[11px] uppercase tracking-wider text-ink block">
                      Loan Repayment Record
                    </span>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Installments Cleared:</span>
                      <strong>{previewData.installments_cleared} installments</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Rating Label:</span>
                      <strong className="text-sage font-black">{previewData.score_label}</strong>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-ink/70 italic font-body pt-2 border-t border-ink/10 text-center">
                  “Generated by VendorLoan Tracker for reference.”
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-ink/50">
            Select a report and click Preview to view the document.
          </div>
        )}
      </StampCard>
    </div>
  );
}
