import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Table from '../components/Table';

const PREVIEW_SCHEDULE = [
  {
    id: 'p1',
    lender: 'Surya Microfinance',
    dueDate: 'Today',
    status: 'paid',
    label: 'Paid',
    amount: 1850,
  },
  {
    id: 'p2',
    lender: 'Mahila Bachat SHG',
    dueDate: 'In 3 days',
    status: 'pending',
    label: 'Due soon',
    amount: 2450,
  },
  {
    id: 'p3',
    lender: 'Metro Mudra Working Cap',
    dueDate: 'Next Monday',
    status: 'active',
    label: 'Scheduled',
    amount: 3200,
  },
];

const FEATURE_BLOCKS = [
  {
    id: 'ledger',
    tag: 'Loan Ledger',
    title: 'Multi-Lender Loan Tracking',
    desc: 'Keep bank, SHG, MFI, and wholesaler credit in one ledger with automatic daily, weekly, or monthly installment schedules.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8" />
        <path d="M8 17h5" />
      </svg>
    ),
  },
  {
    id: 'cashbook',
    tag: 'Daily Cashbook',
    title: 'Sales vs. Expense Clarity',
    desc: 'Log daily counter sales and stock purchases in under 30 seconds to know how much real profit stays available for repayments.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </svg>
    ),
  },
  {
    id: 'risk',
    tag: 'Early Warning',
    title: 'Missed-Payment Risk Signals',
    desc: 'Spot cashflow strain weeks ahead with a clear risk score driven by your weekly profit trend, variability, and upcoming dues.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'reports',
    tag: 'Bank-Ready Exports',
    title: 'PDF & Excel Statements',
    desc: 'Generate clean repayment histories, lender balances, and monthly profit reports whenever a bank or supplier asks for records.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Add your active loans',
    desc: 'Enter lender name, principal, interest method, and repayment frequency to build an exact installment schedule in seconds.',
  },
  {
    step: '02',
    title: 'Record daily sales & dues',
    desc: 'Log closing shop sales, stock expenses, and paid installments—on mobile or desktop, in English or Hindi.',
  },
  {
    step: '03',
    title: 'Prevent late fees & grow credit',
    desc: 'Review upcoming dues, watch missed-payment risk early warnings, and download verified PDF/Excel histories.',
  },
];

const FAQS = [
  {
    q: 'Who is VendorLoan Tracker designed for?',
    a: 'It is built specifically for kirana shops, street food stalls, tailors, salon owners, and micro-vendors juggling daily sales alongside weekly or monthly loan installments.',
  },
  {
    q: 'Can I track loans from SHGs, MFIs, and local lenders together?',
    a: 'Yes. Each loan can use its own interest rate, flat or reducing-balance calculation, and daily, weekly, or monthly installment cycle inside one unified dashboard.',
  },
  {
    q: 'How does the missed-payment risk score work?',
    a: 'It compares your active weekly loan obligations against your recent 28-day profit average, sales trend, sales stability, and recent on-time payment record—then highlights what matters most.',
  },
  {
    q: 'Is my shop data available in Hindi as well as English?',
    a: 'Yes. Switch between English and Hindi (हिन्दी) at any time from the header toggle or inside Settings.',
  },
];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    if (typeof document === 'undefined' || !location.hash) return;
    const id = location.hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const scrollToHowItWorks = () => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const previewColumns = [
    {
      key: 'lender',
      label: 'Lender',
      render: (val) => <span className="font-medium text-navy">{val}</span>,
    },
    {
      key: 'dueDate',
      label: 'Due Window',
      render: (val) => <span className="text-muted">{val}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val, row) => <Badge status={val} label={row.label} />,
    },
    {
      key: 'amount',
      label: 'Installment',
      align: 'right',
      render: (val) => (
        <span className="font-semibold text-navy tabular-nums">
          {`₹${Number(val || 0).toLocaleString('en-IN')}`}
        </span>
      ),
    },
  ];

  return (
    <div className="animate-fade-in">
      {/* Hero with subtle gradient background */}
      <section className="bg-gradient-to-b from-indigo-tint/70 via-[#F0F7FF]/60 to-white border-b border-border/60 pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {isAuthenticated && (
            <div className="mb-8 rounded-card border border-border bg-white/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-card">
              <p className="text-sm font-medium text-navy">
                Signed in as <span className="font-semibold">{user?.name}</span>{' '}
                {user?.shop_type ? `(${user.shop_type})` : ''}
              </p>
              <Link to="/dashboard">
                <Button variant="primary" size="sm">Open Dashboard →</Button>
              </Link>
            </div>
          )}

          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-5">
              <InfoChip color="indigo">Built for micro-vendors</InfoChip>
              <InfoChip color="green">₹0 setup cost</InfoChip>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold text-navy tracking-tight leading-[1.15]">
              Clear micro-loan tracking built for growing shopkeepers.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-muted max-w-2xl mx-auto leading-relaxed">
              Manage every lender schedule, log daily counter sales against expenses, and spot missed-payment risk early—in one calm fintech workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button variant="primary" size="lg">
                  {isAuthenticated ? 'Go to Dashboard →' : 'Get started free →'}
                </Button>
              </Link>
              <Button variant="secondary" size="lg" onClick={scrollToHowItWorks}>
                How it works
              </Button>
            </div>
          </div>

          {/* Product Preview Mockup built directly from shared Card, StatCard, Badge & Table */}
          <div className="mt-12 max-w-5xl mx-auto">
            <Card className="!p-0 overflow-hidden bg-white shadow-card border border-border">
              {/* Minimal app frame bar */}
              <div className="px-5 py-3.5 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-[6px] bg-indigo text-white text-xs font-bold flex items-center justify-center shrink-0">
                    V
                  </span>
                  <span className="text-sm font-semibold text-navy truncate">
                    Shree Laxmi Kirana — Overview
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge status="paid" label="Low risk · On track" />
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard
                    label="Remaining Principal"
                    value={`₹${(85000).toLocaleString('en-IN')}`}
                    sub="Across 3 active loans"
                  />
                  <StatCard
                    label="Due This Week"
                    value={`₹${(5650).toLocaleString('en-IN')}`}
                    sub="Next installment in 3 days"
                  />
                  <StatCard
                    label="28-Day Net Profit"
                    value={`₹${(34800).toLocaleString('en-IN')}`}
                    sub="Healthy coverage ratio"
                    trend={{ value: '+11%', positive: true }}
                  />
                </div>

                <Table
                  columns={previewColumns}
                  data={PREVIEW_SCHEDULE}
                />
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-20">
        {/* Features Section (4 focused blocks) */}
        <section id="features" className="scroll-mt-20">
          <div className="text-center mb-10">
            <InfoChip color="indigo" className="mb-3">Features</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">
              Everything required to stay ahead of dues
            </h2>
            <p className="mt-2 text-sm text-muted max-w-lg mx-auto">
              Purpose-built tools that connect everyday counter cashflow directly to your loan calendar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {FEATURE_BLOCKS.map((feat) => (
              <Card key={feat.id} hover className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="w-10 h-10 rounded-btn bg-indigo-tint text-indigo flex items-center justify-center shrink-0">
                    {feat.icon}
                  </span>
                  <InfoChip color="indigo">{feat.tag}</InfoChip>
                </div>
                <h3 className="text-section-title text-navy mt-1">{feat.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{feat.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* How it works Section (3 steps) */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="text-center mb-10">
            <InfoChip color="indigo" className="mb-3">Workflow</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">How it works</h2>
            <p className="mt-2 text-sm text-muted max-w-lg mx-auto">
              Start in under two minutes with your phone number—no complex spreadsheets required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <Card key={item.step} className="bg-surface/50">
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-btn bg-indigo-tint text-indigo text-xs font-semibold tabular-nums mb-4">
                  {`Step ${item.step}`}
                </span>
                <h3 className="text-section-title text-navy mb-2">{item.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="scroll-mt-20 max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <InfoChip color="indigo" className="mb-3">Questions</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={idx} className="!p-0 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-surface/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo/40"
                  >
                    <span className="text-sm font-semibold text-navy">{faq.q}</span>
                    <span className="text-xs font-medium text-indigo shrink-0">
                      {isOpen ? 'Hide' : 'Show'}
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
        </section>

        {/* Bottom CTA Card */}
        <section>
          <Card className="bg-gradient-to-br from-indigo-tint/60 via-white to-surface text-center py-10 px-6 max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy mb-2">
              Keep every installment on schedule
            </h2>
            <p className="text-sm text-muted max-w-md mx-auto mb-6">
              Create your free vendor account to track micro-loans, daily sales, and early risk alerts in minutes.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button variant="primary" size="lg">
                  {isAuthenticated ? 'Open Dashboard →' : 'Get started →'}
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="secondary" size="lg">Login</Button>
                </Link>
              )}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
