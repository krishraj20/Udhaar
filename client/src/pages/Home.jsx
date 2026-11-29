import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import StampCard from '../components/StampCard';
import InfoChip from '../components/InfoChip';

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const featureCards = [
    {
      id: 'loans',
      title: 'Micro-Loans',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      desc: 'Keep track of multiple lenders, interest rates, principal sums, and tenures in one organized ledger.',
      rotation: '-rotate-2',
      tag: 'Core Ledger',
    },
    {
      id: 'repayments',
      title: 'Repayments',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      desc: 'Never miss an EMI or installment date. View paid vs upcoming dues and log every payment receipt.',
      rotation: 'rotate-1',
      tag: 'EMI Tracking',
    },
    {
      id: 'sales',
      title: 'Daily Sales',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      desc: 'Quickly log each evening’s register totals to balance your incoming cashflow against loan obligations.',
      rotation: '-rotate-1',
      tag: 'Cashflow',
    },
    {
      id: 'reminders',
      title: 'Smart Reminders',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      desc: 'Automatic alerts before payment due dates prevent costly penalty fees and late interest charges.',
      rotation: 'rotate-2',
      tag: 'Zero Penalties',
    },
    {
      id: 'reports',
      title: 'Clean Reports',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      desc: 'Generate transparent repayment ledgers to share with cooperative banks, self-help groups, and MFIs.',
      rotation: '-rotate-[1.5deg]',
      tag: 'Audit Ready',
    },
    {
      id: 'score',
      title: 'Repayment Score',
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      ),
      desc: 'Build on-time repayment records that strengthen your credit trustworthiness for future growth loans.',
      rotation: 'rotate-[1.5deg]',
      tag: 'Credit Health',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Add your loan',
      desc: 'Enter your principal amount, lender name (co-op, bank, or private lender), tenure, and interest rate in seconds.',
      badge: 'Step 1',
    },
    {
      step: '02',
      title: 'Record sales and payments',
      desc: 'Log daily cash register totals and record repayment transactions with receipts to keep books balanced.',
      badge: 'Step 2',
    },
    {
      step: '03',
      title: 'Get reminders and reports',
      desc: 'Receive timely notifications before installments are due and export PDF/CSV statements whenever needed.',
      badge: 'Step 3',
    },
  ];

  const faqs = [
    {
      q: 'Is VendorLoan Tracker really free for small vendors?',
      a: 'Yes! VendorLoan Tracker is 100% free for micro-entrepreneurs, roadside vendors, tea stall owners, kirana shops, and artisans to track their debts and protect their livelihood.',
    },
    {
      q: 'Can I track loans from multiple lenders (SHGs, MFIs, money lenders)?',
      a: 'Absolutely. You can add as many simultaneous loans as you need, each with its own schedule, interest terms, and lender contact notes.',
    },
    {
      q: 'Is this available in Hindi or regional languages?',
      a: 'Yes. You can switch your preferred interface language between English and Hindi (हिन्दी) in your vendor profile settings at any time.',
    },
    {
      q: 'How does this protect my business?',
      a: 'Micro-loans often carry steep penalty interest when installments are missed. By tracking daily sales against upcoming due dates, you always know if you have sufficient cash on hand before penalties hit.',
    },
    {
      q: 'Is my financial data kept safe and private?',
      a: 'Your financial entries are stored securely in your private SQLite database and encrypted with standard authentication tokens. Nobody else can view your balances.',
    },
  ];

  return (
    <div className="space-y-24">
      {/* ── Logged-in Welcome Banner ─────────────────────────── */}
      {isAuthenticated && (
        <div className="p-4 bg-sage-soft border border-ink/20 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-sage border border-ink/40" />
            <p className="text-sm font-semibold text-ink">
              Signed in as <span className="font-heading">{user?.name}</span> ({user?.shop_type || 'Vendor'})
            </p>
          </div>
          <Link to="/dashboard">
            <Button variant="primary" size="sm">
              Open Dashboard →
            </Button>
          </Link>
        </div>
      )}

      {/* ── HERO SECTION ────────────────────────────────────── */}
      <section className="text-center pt-8 pb-4 relative">
        <div className="inline-flex items-center gap-2 mb-6">
          <InfoChip color="sage" icon="✨" className="text-xs uppercase tracking-wider font-bold">
            Free for small vendors
          </InfoChip>
          <InfoChip color="mustard" className="text-xs font-semibold">
            ₹0 setup fee
          </InfoChip>
        </div>

        <h1 className="font-heading text-4xl sm:text-6xl lg:text-7xl font-extrabold text-ink tracking-tight leading-[1.05] max-w-4xl mx-auto">
          VendorLoan Tracker
        </h1>

        <p className="mt-6 text-lg sm:text-2xl font-body text-ink/80 max-w-2xl mx-auto font-medium">
          Track your loans. Protect your business.
        </p>

        <p className="mt-3 text-sm sm:text-base text-ink/60 max-w-xl mx-auto font-body">
          A tactile, easy-to-use micro-credit companion built for roadside sellers, stall owners, and retail shops to manage installments, sales cashflow, and repayment confidence.
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link to={isAuthenticated ? '/dashboard' : '/register'}>
            <Button variant="primary" size="lg" className="text-sm">
              Get Started Free →
            </Button>
          </Link>
          <a href="#how-it-works">
            <Button variant="secondary" size="lg" className="text-sm">
              Learn More
            </Button>
          </a>
        </div>
      </section>

      {/* ── FEATURE COLLAGE (Overlapping Stamp Cards) ────────── */}
      <section id="features" className="relative pt-6">
        <div className="text-center mb-12">
          <h2 className="font-heading text-2xl sm:text-4xl text-ink font-bold">
            Designed for the Market Floor
          </h2>
          <p className="mt-2 text-sm text-ink/60 font-body max-w-md mx-auto">
            Tactile tools tailored to how street vendors and small merchants actually run daily cash books.
          </p>
        </div>

        {/* Overlapping grid of stamp cards */}
        <div className="relative max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {featureCards.map((feat) => (
            <div
              key={feat.id}
              className={`transform transition-transform hover:-translate-y-1.5 duration-200 ${feat.rotation}`}
            >
              <StampCard className="h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-sage-soft border border-ink/20 flex items-center justify-center text-ink">
                      {feat.icon}
                    </div>
                    <span className="text-[11px] font-heading font-semibold uppercase tracking-wider text-ink/50 bg-bg px-2.5 py-0.5 rounded-full border border-ink/15">
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="font-heading text-lg font-bold text-ink mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink/70 leading-relaxed font-body">
                    {feat.desc}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-ink/10 flex items-center justify-between text-xs text-ink/50">
                  <span className="font-mono text-[10px]">VLT • TICKET #{feat.id.toUpperCase()}</span>
                  <span className="text-sage font-bold">✓ Active</span>
                </div>
              </StampCard>
            </div>
          ))}

          {/* Circular Rubber-Stamp Badge: "MADE FOR SMALL VENDORS" */}
          <div className="sm:col-span-2 lg:col-span-3 flex justify-center mt-6">
            <div
              className="relative inline-flex items-center justify-center w-40 h-40 rounded-full border-4 border-dashed border-danger text-danger bg-danger/5 select-none -rotate-6 hover:rotate-0 transition-transform duration-300"
              style={{
                boxShadow: 'inset 0 0 0 4px #F7F5EF, inset 0 0 0 6px #B5533C',
              }}
              aria-label="Rubber Stamp Badge: Made For Small Vendors"
            >
              <div className="text-center px-2">
                <span className="block text-[10px] tracking-widest font-heading font-extrabold uppercase">
                  ★ OFFICIAL ★
                </span>
                <span className="block text-xs font-heading font-black leading-tight uppercase tracking-wider my-0.5">
                  MADE FOR SMALL
                  <br />
                  VENDORS
                </span>
                <span className="block text-[9px] font-mono tracking-widest opacity-80">
                  IND • 2026
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS (3 Stamp-Card Steps) ────────────────── */}
      <section id="how-it-works" className="pt-6">
        <div className="text-center mb-12">
          <InfoChip color="ink" className="mb-3 text-xs uppercase tracking-wider">
            Simple 3-Step Flow
          </InfoChip>
          <h2 className="font-heading text-2xl sm:text-4xl text-ink font-bold">
            How VendorLoan Tracker Works
          </h2>
          <p className="mt-2 text-sm text-ink/60 font-body max-w-md mx-auto">
            Take control of your finances without accounting degrees or complex spreadsheets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {steps.map((st) => (
            <StampCard key={st.step} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-heading text-3xl font-extrabold text-sage">
                    {st.step}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sage-soft border border-ink/20 text-ink">
                    {st.badge}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-bold text-ink mb-2">
                  {st.title}
                </h3>
                <p className="text-sm text-ink/70 leading-relaxed font-body">
                  {st.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-ink/10 flex items-center gap-2 text-xs text-ink/50">
                <span className="w-2 h-2 rounded-full bg-sage" />
                <span>Ready in under 2 minutes</span>
              </div>
            </StampCard>
          ))}
        </div>
      </section>

      {/* ── FAQ ACCORDION ───────────────────────────────────── */}
      <section id="faq" className="max-w-3xl mx-auto pt-6">
        <div className="text-center mb-12">
          <h2 className="font-heading text-2xl sm:text-4xl text-ink font-bold">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-ink/60 font-body">
            Common questions from stall owners and vendors.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <StampCard
              key={idx}
              as="div"
              className="cursor-pointer transition-all hover:border-sage"
              onClick={() => toggleFaq(idx)}
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-heading text-base font-bold text-ink">
                  {faq.q}
                </h3>
                <span
                  className={`w-7 h-7 rounded-full bg-sage-soft border border-ink/20 flex items-center justify-center font-bold text-sm shrink-0 transition-transform ${
                    openFaq === idx ? 'rotate-180 bg-sage' : ''
                  }`}
                  aria-hidden="true"
                >
                  ↓
                </span>
              </div>
              {openFaq === idx && (
                <div className="mt-3 pt-3 border-t border-ink/10 text-sm text-ink/70 leading-relaxed font-body">
                  {faq.a}
                </div>
              )}
            </StampCard>
          ))}
        </div>
      </section>

      {/* ── BOTTOM CTA BANNER ───────────────────────────────── */}
      <section className="text-center py-12 px-6 bg-sage-soft/60 border border-ink/20 rounded-3xl max-w-4xl mx-auto shadow-card">
        <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ink mb-3">
          Protect Your Vendor Credit Today
        </h2>
        <p className="text-sm sm:text-base text-ink/70 max-w-lg mx-auto mb-6">
          Sign up free with your phone number and take the stress out of micro-credit installments.
        </p>
        <Link to={isAuthenticated ? '/dashboard' : '/register'}>
          <Button variant="primary" size="lg">
            Create Your Free Account →
          </Button>
        </Link>
      </section>
    </div>
  );
}
