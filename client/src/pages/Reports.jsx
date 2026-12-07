import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function Reports() {
  const { token, user } = useAuth();
  const { t } = useLanguage();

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
      if (!res.ok) throw new Error(data.error || t('common_unable_connect'));
      setPreviewData(data);
    } catch (err) {
      console.error('Preview error:', err);
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoadingPreview(false);
    }
  }, [token, reportType, selectedLoanId, startDate, endDate, t]);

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
        throw new Error(errJson.error || t('common_unable_connect'));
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
      setError(err.message || t('common_unable_connect'));
    } finally {
      setDownloading(false);
    }
  };

  const getStatusLabel = (status) => t(`status_${status}`) || status;
  const getFreqLabel = (freq) => t(`freq_${freq}`) || freq;
  const getCategoryLabel = (cat) => (cat ? t(`cat_${cat}`) || cat : '-');
  const getScoreRating = (raw) => {
    const low = String(raw || '').toLowerCase();
    if (low === 'excellent') return t('score_excellent');
    if (low === 'good') return t('score_good');
    if (low === 'fair') return t('score_fair');
    return t('score_risky');
  };

  return (
    <div className="space-y-5 pb-8">
      <PageHeader title={t('reports_title')} subtitle={t('reports_subtitle')} />

      {error && (
        <div className="p-3.5 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium flex items-center justify-between gap-2">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label={t('common_close')}
            className="text-red/70 hover:text-red p-1 rounded-lg"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}

      <Card>
        <form onSubmit={handleDownload} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="report-type" className="block text-sm font-medium text-navy mb-1.5">
                {t('rep_type_label')}
              </label>
              <select
                id="report-type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="cb-input h-10 px-3.5 text-sm"
              >
                <option value="loan">{t('rep_type_loan')}</option>
                <option value="sales">{t('rep_type_sales')}</option>
                <option value="proof">{t('rep_type_proof')}</option>
              </select>
            </div>

            {reportType === 'loan' && (
              <div className="sm:col-span-2">
                <label htmlFor="report-loan-select" className="block text-sm font-medium text-navy mb-1.5">
                  {t('rep_loan_account')}
                </label>
                <select
                  id="report-loan-select"
                  value={selectedLoanId}
                  onChange={(e) => setSelectedLoanId(e.target.value)}
                  className="cb-input h-10 px-3.5 text-sm"
                >
                  {loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.lender_name} (₹{l.principal?.toLocaleString('en-IN')} · {getStatusLabel(l.status)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {reportType === 'sales' && (
              <>
                <div>
                  <label htmlFor="report-start" className="block text-sm font-medium text-navy mb-1.5">
                    {t('rep_start_date')}
                  </label>
                  <input
                    id="report-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="cb-input h-10 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="report-end" className="block text-sm font-medium text-navy mb-1.5">
                    {t('rep_end_date')}
                  </label>
                  <input
                    id="report-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="cb-input h-10 px-3.5 text-sm"
                  />
                </div>
              </>
            )}

            {reportType === 'proof' && (
              <div className="sm:col-span-2 flex items-end">
                <p className="text-xs text-muted pb-2">
                  {t('rep_proof_note')}
                </p>
              </div>
            )}

            <div>
              <label htmlFor="report-format" className="block text-sm font-medium text-navy mb-1.5">
                {t('rep_format')}
              </label>
              <select
                id="report-format"
                value={reportType === 'proof' ? 'pdf' : format}
                disabled={reportType === 'proof'}
                onChange={(e) => setFormat(e.target.value)}
                className={`cb-input h-10 px-3.5 text-sm ${
                  reportType === 'proof' ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                <option value="pdf">{t('rep_format_pdf')}</option>
                {reportType !== 'proof' && <option value="excel">{t('rep_format_excel')}</option>}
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
              {loadingPreview ? t('rep_refreshing') : t('rep_preview')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={downloading || (reportType === 'loan' && !selectedLoanId)}
            >
              {downloading ? t('rep_preparing') : t('rep_download')}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="min-h-[300px]">
        <div className="flex items-center justify-between border-b border-border pb-3 mb-5">
          <span className="text-section-title text-navy">{t('rep_live_preview')}</span>
        </div>

        {loadingPreview ? (
          <LoadingSkeleton variant="table" count={1} />
        ) : previewData ? (
          <div className="space-y-5">
            {previewData.type === 'loan' && previewData.loan && (
              <div>
                <div className="p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] flex flex-col sm:flex-row justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-navy">{previewData.loan.lender_name}</h3>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {t('rep_principal')}{' '}
                      <strong className="text-navy">
                        ₹{previewData.loan.principal?.toLocaleString('en-IN')}
                      </strong>{' '}
                      · {t('rep_interest')} {previewData.loan.interest_rate}% ·{' '}
                      {getFreqLabel(previewData.loan.frequency)}
                    </p>
                  </div>
                  <div className="flex gap-6 text-sm">
                    <div>
                      <span className="text-muted block text-xs">{t('rep_total_repaid')}</span>
                      <strong className="font-semibold text-green tabular-nums">
                        ₹{previewData.summary?.total_repaid?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-muted block text-xs">{t('rep_balance_due')}</span>
                      <strong className="font-semibold text-red tabular-nums">
                        ₹{previewData.summary?.balance_due?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>

                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  {t('rep_schedule_header', { count: previewData.total_installments || 0 })}
                </h4>
                <div className="cb-scroll overflow-x-auto border border-[var(--cb-line)] rounded-lg max-h-[420px]">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">#</th>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">{t('rep_col_due_date')}</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">{t('rep_col_amt_due')}</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">{t('rep_col_paid')}</th>
                        <th className="py-2.5 px-4 text-center text-xs font-semibold text-muted uppercase">{t('rep_col_status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cb-line)]">
                      {previewData.schedule?.map((item) => (
                        <tr key={item.id} className="cb-row">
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] mb-4 text-sm">
                  <div>
                    <span className="text-muted text-xs block">{t('rep_total_sales')}</span>
                    <strong className="font-semibold text-navy text-base tabular-nums">
                      ₹{previewData.summary?.total_sales?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">{t('rep_total_expenses')}</span>
                    <strong className="font-semibold text-red text-base tabular-nums">
                      ₹{previewData.summary?.total_expenses?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">{t('rep_net_profit')}</span>
                    <strong className="font-semibold text-green text-base tabular-nums">
                      ₹{previewData.summary?.net_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted text-xs block">{t('rep_daily_avg_profit')}</span>
                    <strong className="font-semibold text-navy text-base tabular-nums">
                      ₹{previewData.summary?.avg_daily_profit?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>

                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  {t('rep_daily_breakdown', { count: previewData.total_rows || 0 })}
                </h4>
                <div className="cb-scroll overflow-x-auto border border-[var(--cb-line)] rounded-lg max-h-[420px]">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">{t('ph_col_date')}</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">{t('dash_legend_sales')}</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">{t('dash_legend_expenses')}</th>
                        <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase">{t('sales_col_category')}</th>
                        <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase">{t('rep_net_profit')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cb-line)]">
                      {previewData.rows?.map((row) => (
                        <tr key={row.id} className="cb-row">
                          <td className="py-2.5 px-4 text-navy tabular-nums">{row.entry_date}</td>
                          <td className="py-2.5 px-4 text-right text-navy tabular-nums">
                            ₹{row.sales_amount?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-right text-red tabular-nums">
                            ₹{row.expense_amount?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-muted">
                            {getCategoryLabel(row.expense_category)}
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
              <div className="p-6 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[var(--cb-line)] pb-4">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wider text-muted block">
                      {t('rep_cert_eyebrow')}
                    </span>
                    <h3 className="text-xl font-semibold text-navy mt-0.5">
                      {t('rep_cert_title')}
                    </h3>
                    <p className="text-sm text-muted mt-0.5">
                      {t('rep_cert_vendor')} <strong className="text-navy">{previewData.vendor_name}</strong> · {t('rep_cert_stall')}{' '}
                      {previewData.shop_type}
                    </p>
                  </div>
                  <div className="shrink-0 bg-[var(--cb-surface)] border border-[var(--cb-line)] px-4 py-2 rounded-lg text-center">
                    <span className="text-xs text-muted block">{t('rep_credit_score')}</span>
                    <span className="text-xl font-semibold text-indigo tabular-nums">
                      {previewData.repayment_score} / 100
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 bg-[var(--cb-surface)] rounded-lg border border-[var(--cb-line)] space-y-2">
                    <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                      {t('rep_rev_standing')}
                    </span>
                    <div className="flex justify-between">
                      <span className="text-muted">{t('rep_total_sales')}</span>
                      <strong className="text-navy tabular-nums">
                        ₹{previewData.total_sales_30d?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">{t('rep_net_profit')}</span>
                      <strong className="text-green tabular-nums">
                        ₹{previewData.net_profit_30d?.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>

                  <div className="p-4 bg-[var(--cb-surface)] rounded-lg border border-[var(--cb-line)] space-y-2">
                    <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                      {t('rep_loan_rec')}
                    </span>
                    <div className="flex justify-between">
                      <span className="text-muted">{t('rep_inst_cleared')}</span>
                      <strong className="text-navy tabular-nums">
                        {t('rep_inst_cleared_val', { count: previewData.installments_cleared || 0 })}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">{t('rep_rating_label')}</span>
                      <Badge status="paid" label={getScoreRating(previewData.score_label)} />
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted italic pt-2 border-t border-border text-center">
                  {t('rep_cert_footer')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-muted">
            {t('rep_empty_preview')}
          </div>
        )}
      </Card>
    </div>
  );
}
