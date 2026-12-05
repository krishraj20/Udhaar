import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Help() {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      q: 'How do I add and track a new micro-loan?',
      a: 'Go to the Loans page and click "+ Add New Loan" (or use the "+ New" button in the top bar). Enter your lender name (bank, SHG, MFI, or moneylender), principal amount, interest rate, and frequency. VendorLoan Tracker immediately computes your exact installment schedule.',
    },
    {
      q: 'How is my repayment schedule automatically generated?',
      a: 'VendorLoan Tracker supports both Flat and Reducing Balance interest calculations. Once you enter your loan details, the system computes principal and interest splits and schedules due dates automatically across daily, weekly, or monthly cycles.',
    },
    {
      q: 'What does the Loan Affordability meter mean?',
      a: 'The Affordability meter compares your total weekly loan commitments against your average weekly net profit over the last 30 days. Under 30% is healthy (Safe), 30% to 50% requires caution (Watch), and over 50% is Risky.',
    },
    {
      q: 'Can I show the "Income and Repayment Proof" PDF to a bank or SHG?',
      a: 'Yes! Go to Reports and choose Income & Repayment Proof to download a formatted PDF summarizing your 30-day sales, operating expenses, on-time repayment record, and vendor repayment score.',
    },
    {
      q: 'How do I get payment reminders on my mobile phone?',
      a: 'Open Settings from your profile menu in the top bar, make sure SMS Text Alerts and/or Email Notifications are enabled, and select your preferred reminder timing.',
    },
    {
      q: 'Is my financial data safe and private?',
      a: 'Yes. Your financial entries are stored in your private SQLite database and protected with JSON Web Token authentication.',
    },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in max-w-4xl mx-auto">
      <PageHeader title={t('help_title')} subtitle={t('help_subtitle')} />

      <div className="flex flex-wrap items-center gap-2.5">
        <InfoChip color="indigo">Vendor Support</InfoChip>
        <InfoChip color="muted">Frequently Asked Questions</InfoChip>
        <InfoChip color="green">Plain-Language Guides</InfoChip>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={idx} className="!p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-surface/60 transition-colors"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-indigo-tint text-indigo font-semibold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h4 className="text-sm font-semibold text-navy">{faq.q}</h4>
                </div>
                <span className="shrink-0 text-xs font-medium text-muted">
                  {isOpen ? 'Hide' : 'View'}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-3 text-sm text-muted leading-relaxed border-t border-border bg-surface/40">
                  {faq.a}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="bg-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-section-title text-navy">Have a question not listed here?</h4>
          <p className="text-xs text-muted mt-0.5">
            Adjust notification preferences in Settings or view your Dashboard for personalized insights.
          </p>
        </div>
        <Link to="/dashboard">
          <Button variant="secondary" size="sm">Return to Dashboard →</Button>
        </Link>
      </Card>
    </div>
  );
}
