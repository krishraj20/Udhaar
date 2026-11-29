import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import InfoChip from '../components/InfoChip';

export default function Help() {
  const { t } = useTranslation();

  // Accordion open states
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      q: 'How do I add and track a new micro-loan?',
      a: 'Go to the Loans page and click "+ Add Loan". Enter your lender name (bank, self-help group, MFI, or moneylender), the principal amount, interest rate, and frequency (daily, weekly, or monthly). The app will automatically calculate your installment amount and generate your entire payment schedule.',
    },
    {
      q: 'How is my repayment schedule automatically generated?',
      a: 'VendorLoan Tracker supports both Flat and Reducing Balance interest calculations. As soon as you enter the loan details, our system calculates exact principal and interest portions and dates them according to your frequency, clamping calendar days at month-ends automatically.',
    },
    {
      q: 'What does the Loan Affordability meter mean?',
      a: 'The Affordability meter compares your total weekly loan commitments against your average weekly profit over the last 30 days. Under 30% is considered Safe, 30% to 50% is a Watch zone (be careful), and over 50% is Risky because more than half your profit is going toward debt.',
    },
    {
      q: 'Can I show the "Income and Repayment Proof" PDF to a bank or SHG?',
      a: 'Yes! The Income and Repayment Proof PDF generates an official certificate summarizing your 30-day sales, operating expenses, on-time repayment percentage, and vendor credit score. It includes a reference verification code and official stamps for loan officers to review.',
    },
    {
      q: 'How do I get payment reminders on my mobile phone?',
      a: 'Under Settings → Payment Reminders, make sure SMS Alerts and/or Email Notifications are toggled on. You can choose whether to receive reminders 3 days before, 1 day before, or on the morning of your due date. You can also test delivery with the "Send Test Reminder" button.',
    },
    {
      q: 'Is my financial data safe and private?',
      a: 'Yes. Your financial information is stored in an encrypted local SQLite database and protected by industry-standard JSON Web Token (JWT) sessions. No unauthorized third party can view your loan records or daily cashbook.',
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title={t('help_title')}
        subtitle={t('help_subtitle')}
      />

      <div className="flex flex-wrap items-center gap-3">
        <InfoChip color="sage">Vendor Support</InfoChip>
        <InfoChip color="mustard">Frequently Asked Questions</InfoChip>
        <InfoChip color="ink">Plain-Language Guides</InfoChip>
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <StampCard key={idx} rotate={false} className="p-0 overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-sage-soft/30 transition-colors select-none"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-sage-soft border border-ink text-ink font-heading font-black text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h4 className="font-heading font-bold text-sm text-ink">
                    {faq.q}
                  </h4>
                </div>
                <span className="shrink-0 text-xs font-bold text-ink px-2 py-1 rounded-full border border-ink/20">
                  {isOpen ? '▲ Close' : '▼ View'}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 text-xs text-ink/80 font-body leading-relaxed border-t border-ink/10 bg-bg/50">
                  <p>{faq.a}</p>
                </div>
              )}
            </StampCard>
          );
        })}
      </div>

      {/* Need more help banner */}
      <div className="p-6 rounded-2xl border-2 border-ink bg-sage-soft/60 shadow-sticker flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-heading font-black text-ink text-base">
            Have a question not listed here?
          </h4>
          <p className="text-xs text-ink/70 font-body mt-0.5">
            Check your Settings to adjust preferences, or review your loan dashboard for personalized intelligence.
          </p>
        </div>
        <a
          href="/dashboard"
          className="btn-sticker px-4 py-2 rounded-full border-2 border-ink bg-white font-heading font-bold text-xs uppercase tracking-wider text-ink shadow-sticker hover:bg-bg shrink-0"
        >
          Return to Dashboard →
        </a>
      </div>
    </div>
  );
}

