import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Reports() {
  const { token, user } = useAuth();
  const { t } = useTranslation();

  const [reportType, setReportType] = useState('loan');
  const [format, setFormat] = useState('pdf');
  const [loans, setLoans] = useState([]);
  const [selectedLoanId, setSelectedLoanId] = useState('');

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(thirtyDaysAgoStr);
  const [endDate, setEndDate] = useState(todayStr);

  const [previewData, setPreviewData] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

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
        if (list.length > 0) setSelectedLoanId(String(list[0].id));
      } catch (err) {
        console.error('Failed to load loans:', err);
      }
    }
    loadLoans();
  }, [token]);

  // Proof certificate supports PDF only
  useEffect(() => {
    if (reportType === 'proof' && format !== 'pdf') {
      setFormat('pdf');
    }
  }, [reportType, format]);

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
      if (!res.ok) throw new Error(data.error || 'Failed to generate report preview.');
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
    const onUpdated = () => fetchPreview();
    window.addEventListener('vlt:data-updated', onUpdated);
    return () => window.removeEventListener('vlt:data-updated', onUpdated);
  }, [fetchPreview]);

  const handleDownload = async (e) => {
    e?.preventDefault?.();
    if (!token) return;
    setDownloading(true);
    setError('');
    try {
      const targetFormat = reportType === 'proof' ? 'pdf' : format;
      let endpoint = '';
      let defaultFilename = '';

      if (reportType === 'loan') {
        endpoint = `/api/reports/loan-statement/${selectedLoanId}?format=${targetFormat}`;
        defaultFilename = `Loan_Statement_${selectedLoanId}.${targetFormat === 'excel' ? 'xlsx' : 'pdf'}`;
      } else if (reportType === 'sales') {
        endpoint = `/api/reports/sales-profit?start_date=${startDate}&end_date=${endDate}&format=${targetFormat}`;
        defaultFilename = `Sales_Profit_${startDate}_to_${endDate}.${targetFormat === 'excel' ? 'xlsx' : 'pdf'}`;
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

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader title={t('reports_title')} subtitle={t('reports_subtitle')} />

      {error && (
        <div className="p-3.5 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-red/60 hover:text-red text-sm">
            ✕
          </button>
        </div>
      )}

      {/* Simple Report Form: Report Type, Loan/Date Range, Format, Preview + Download */}
      <Card>
        <form onSubmit={handleDownload} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Report Type */}
            <div>
              <label htmlFor="report-type" className="block text-sm font-medium text-navy mb-1.5">
                Report Type
              </label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
              >
                <option value="loan">Loan Statement</option>
                <option value="sales">Sales & Profit Report</option>
                <option value="proof">Income & Repayment Proof</option>
              </select>
            </div>

            {/* Dynamic Middle Controls: Loan selector (loan) or Date Range (sales) */}
            {reportType === 'loan' && (
              <div className="sm:col-span-2">
                <label htmlFor="report-loan-select" className="block text-sm font-medium text-navy mb-1.5">
                  Micro-Loan Account
                </label>
                <select
                  id="report-loan-select"
                  value={selectedLoanId}
                  onChange={(e) => setSelectedLoanId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
                >
                  {loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')} · {l.status?.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {reportType === 'sales' && (
              <>
                <div>
                  <label htmlFor="report-start" className="block text-sm font-medium text-navy mb-1.5">
                    Start Date
                  </label>
                  <input
                    id="report-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-sm text-navy hover:border-navy/30 focus:border-indigo focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="report-end" className="block text-sm font-medium text-navy mb-1.5">
                    End Date
                  </label>
                  <input
                    id="report-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-sm text-navy hover:border-navy/30 focus:border-indigo focus:outline-none"
                  />
                </div>
              </>
            )}

            {reportType === 'proof' && (
              <div className="sm:col-span-2 flex items-end">
                <p className="text-xs text-muted pb-2">
                  Generates an official PDF certificate of your 30-day revenue, profit margins, and on-time repayment score.
                </p>
              </div>
            )}

            {/* Export Format */}
            <div>
              <label htmlFor="report-format" className="block text-sm font-medium text-navy mb-1.5">
                Format
              </label>
              <select
                id="report-format"
                value={reportType === 'proof' ? 'pdf' : format}
                disabled={reportType === 'proof'}
                onChange={(e) => setFormat(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-btn border border-border text-sm focus:border-indigo focus:outline-none ${
                  reportType === 'proof'
                    ? 'bg-surface text-muted cursor-not-allowed'
                    : 'bg-white text-navy hover:border-navy/30'
                }`}
              >
                <option value="pdf">PDF (.pdf)</option>
                {reportType !== 'proof' && <option value="excel">Excel (.xlsx)</option>}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-border flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchPreview}
              disabled={loadingPreview}
            >
              {loadingPreview ? 'Refreshing…' : 'Preview'}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={downloading || (reportType === 'loan' && !selectedLoanId)}
            >
              {downloading ? 'Preparing File…' : 'Download'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Live Preview */}
      <Card className="min-h-[300px]">
        <div className="flex items-center justify-between border-b border-border pb-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-section-title text-navy">Live Document Preview</span>
            <InfoChip color="indigo">Official Format</InfoChip>
          </div>
          <span className="text-xs text-muted">Rendered in Real-Time</span>
        </div>

        {loadingPreview ? (
          <LoadingSkeleton variant="table" count={1} />
        ) : previewData ? (
          <div className="space-y-5">
            {previewData.type === 'loan' && previewData.loan && (
              <div>
                <div className="p-4 rounded-card bg-surface border border-border flex flex-col sm:flex-row justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-navy">{previewData.loan.lender_name}</h3>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      Principal:{' '}
                      <strong className="text-navy">
                        ₹{previewData.loan.principal?.toLocaleString('en-IN')}
                      </strong>{' '}
                      · Interest: {previewData.loan.interest_rate}% ·{' '}
                      {previewData.loan.frequency?.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex gap-6 text-sm">
                    <div>
                      <span className="text-muted block text-xs">Total Repaid</span>
                      <strong className="font-semibold text-green tabular-nums">
                        ₹{previewData.summary?.total_repaid?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted block text-xs">Balance Due</span>
                      <strong className="font-semibold text-red tabular-nums">
                        ₹{previewData.summary?.balance_due?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>

                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Installment Schedule ({previewData.total_installments} Total)
                </h4>
                <div className="overflow-x-auto border border-border rounded-card max-h-[420px]">
                  <table className="w-full text-sm">
                    <thead className="bg-surface border-b border-border sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">#</th>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">Due Date</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">Amount Due</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">Paid</th>
                        <th className="py-2.5 px-4 text-center text-xs font-semibold text-muted uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-white">
                      {previewData.schedule?.map((item) => (
                        <tr key={item.id} className="hover:bg-surface transition-colors">
                          <td className="py-2.5 px-4 text-navy tabular-nums">#{item.installment_no}</td>
                          <td className="py-2.5 px-4 text-navy tabular-nums">{item.due_date}</td>
                          <td className="py-2.5 px-4 text-right font-medium text-navy tabular-nums">
                            ₹{item.amount_due?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium text-green tabular-nums">
                            ₹{item.amount_paid?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <Badge status={item.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previewData.type === 'sales' && (
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-card bg-surface border border-border mb-4 text-sm">
                  <div>
                    <span className="text-muted text-xs block">Total Sales</span>
                    <strong className="font-semibold text-navy text-base tabular-nums">
                      ₹{previewData.summary?.total_sales?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">Total Expenses</span>
                    <strong className="font-semibold text-red text-base tabular-nums">
                      ₹{previewData.summary?.total_expenses?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">Net Profit</span>
                    <strong className="font-semibold text-green text-base tabular-nums">
                      ₹{previewData.summary?.net_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">Daily Avg Profit</span>
                    <strong className="font-semibold text-navy text-base tabular-nums">
                      ₹{previewData.summary?.avg_daily_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>

                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Daily Entries Breakdown ({previewData.total_rows} Days)
                </h4>
                <div className="overflow-x-auto border border-border rounded-card max-h-[420px]">
                  <table className="w-full text-sm">
                    <thead className="bg-surface border-b border-border sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">Date</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">Sales</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">Expenses</th>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">Category</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-white">
                      {previewData.rows?.map((row) => (
                        <tr key={row.id} className="hover:bg-surface transition-colors">
                          <td className="py-2.5 px-4 text-navy tabular-nums">{row.entry_date}</td>
                          <td className="py-2.5 px-4 text-right text-navy tabular-nums">
                            ₹{row.sales_amount?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-right text-red tabular-nums">
                            ₹{row.expense_amount?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 uppercase text-xs text-muted">
                            {row.expense_category || '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-semibold text-navy tabular-nums">
                            ₹{(row.sales_amount - row.expense_amount)?.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previewData.type === 'proof' && (
              <div className="p-6 rounded-card border border-border bg-surface space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-border pb-4">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wider text-muted block">
                      Official Document Preview
                    </span>
                    <h3 className="text-xl font-semibold text-navy mt-0.5">
                      Certificate of Income & Repayment Track Record
                    </h3>
                    <p className="text-sm text-muted mt-0.5">
                      Vendor: <strong className="text-navy">{previewData.vendor_name}</strong> · Stall:{' '}
                      {previewData.shop_type}
                    </p>
                  </div>
                  <div className="shrink-0 border border-border px-4 py-2 rounded-card bg-white text-center">
                    <span className="text-xs text-muted block">Credit Score</span>
                    <span className="text-xl font-semibold text-indigo tabular-nums">
                      {previewData.repayment_score} / 100
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 bg-white rounded-card border border-border space-y-2">
                    <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                      Revenue Standing (Last 30 Days)
                    </span>
                    <div className="flex justify-between">
                      <span className="text-muted">Total Sales</span>
                      <strong className="text-navy tabular-nums">
                        ₹{previewData.total_sales_30d?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Net Profit</span>
                      <strong className="text-green tabular-nums">
                        ₹{previewData.net_profit_30d?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>

                  <div className="p-4 bg-white rounded-card border border-border space-y-2">
                    <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                      Loan Repayment Record
                    </span>
                    <div className="flex justify-between">
                      <span className="text-muted">Installments Cleared</span>
                      <strong className="text-navy tabular-nums">
                        {previewData.installments_cleared} installments
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Rating Label</span>
                      <Badge status="paid" label={previewData.score_label} />
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted italic pt-2 border-t border-border text-center">
                  “Generated by VendorLoan Tracker for reference.”
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-muted">
            Select a report type and click Preview to view the document.
          </div>
        )}
      </Card>
    </div>
  );
}
