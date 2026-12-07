import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Card from '../components/Card';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import Table from '../components/Table';

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const { t } = useLanguage();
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

  const previewSchedule = [
    {
      id: 'p1',
      lender: 'Surya Microfinance',
      dueDate: t('common_today'),
      status: 'paid',
      label: t('status_paid'),
      amount: 1850,
    },
    {
      id: 'p2',
      lender: 'Mahila Bachat SHG',
      dueDate: t('notif_upcoming_3d'),
      status: 'pending',
      label: t('status_pending'),
      amount: 2450,
    },
    {
      id: 'p3',
      lender: 'Metro Mudra Working Cap',
      dueDate: t('status_scheduled'),
      status: 'active',
      label: t('status_scheduled'),
      amount: 3200,
    },
  ];

  const featureBlocks = [
    {
      id: 'ledger',
      tag: t('home_f1_tag'),
      title: t('home_f1_title'),
      desc: t('home_f1_desc'),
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
      tag: t('home_f2_tag'),
      title: t('home_f2_title'),
      desc: t('home_f2_desc'),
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
      tag: t('home_f3_tag'),
      title: t('home_f3_title'),
      desc: t('home_f3_desc'),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      id: 'reports',
      tag: t('home_f4_tag'),
      title: t('home_f4_title'),
      desc: t('home_f4_desc'),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      ),
    },
  ];

  const howItWorksSteps = [
    { step: '01', title: t('home_s1_title'), desc: t('home_s1_desc') },
    { step: '02', title: t('home_s2_title'), desc: t('home_s2_desc') },
    { step: '03', title: t('home_s3_title'), desc: t('home_s3_desc') },
  ];

  const faqs = [
    { q: t('home_q1'), a: t('home_a1') },
    { q: t('home_q2'), a: t('home_a2') },
    { q: t('home_q3'), a: t('help_a3_home') },
    { q: t('home_q4'), a: t('home_a4') },
  ];

  const previewColumns = [
    {
      key: 'lender',
      label: t('loans_col_lender'),
      render: (val) => <span className="font-medium text-navy">{val}</span>,
    },
    {
      key: 'dueDate',
      label: t('home_col_due_window'),
      render: (val) => <span className="text-muted">{val}</span>,
    },
    {
      key: 'status',
      label: t('loans_col_status'),
      render: (val, row) => <Badge status={val} label={row.label} />,
    },
    {
      key: 'amount',
      label: t('home_col_inst'),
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
      <section className="pt-8 pb-14 sm:pt-12 sm:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {isAuthenticated && (
            <Card className="mb-8 !py-3 !px-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-navy">
                {t('home_signed_in_as')} <span className="font-semibold">{user?.name}</span>{' '}
                {user?.shop_type ? `(${user.shop_type})` : ''}
              </p>
              <Link to="/dashboard">
                <Button variant="primary" size="sm">{t('home_open_dash')}</Button>
              </Link>
            </Card>
          )}

          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-5">
              <InfoChip color="indigo">{t('home_chip_built')}</InfoChip>
              <InfoChip color="green">{t('home_chip_cost')}</InfoChip>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold text-navy tracking-tight leading-[1.15]">
              {t('home_hero_title')}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-muted max-w-2xl mx-auto leading-relaxed">
              {t('home_hero_sub')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button variant="primary" size="lg">
                  {isAuthenticated ? t('home_cta_dash') : t('home_cta_start')}
                </Button>
              </Link>
              <Button variant="secondary" size="lg" onClick={scrollToHowItWorks}>
                {t('public_how_it_works')}
              </Button>
            </div>
          </div>

          <div className="mt-12 max-w-5xl mx-auto">
            <Card className="!p-0 overflow-hidden">
              <div className="px-5 py-3.5 bg-[var(--cb-surface-2)] border-b border-[var(--cb-line)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-navy truncate">
                  {t('home_preview_title')}
                </span>
                <div className="flex items-center gap-2">
                  <Badge status="paid" label={t('home_preview_badge')} />
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard
                    label={t('home_stat_rem_prin')}
                    value={`₹${(85000).toLocaleString('en-IN')}`}
                    sub={t('home_stat_rem_sub')}
                  />
                  <StatCard
                    label={t('home_stat_due_week')}
                    value={`₹${(5650).toLocaleString('en-IN')}`}
                    sub={t('home_stat_due_sub')}
                  />
                  <StatCard
                    label={t('home_stat_profit_28')}
                    value={`₹${(34800).toLocaleString('en-IN')}`}
                    sub={t('home_stat_profit_sub')}
                    trend={11}
                  />
                </div>

                <Table
                  columns={previewColumns}
                  data={previewSchedule}
                />
              </div>
            </Card>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-20">
        <section id="features" className="scroll-mt-20">
          <div className="text-center mb-10">
            <InfoChip color="indigo" className="mb-3">{t('public_features')}</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">
              {t('home_feat_heading')}
            </h2>
            <p className="mt-2 text-sm text-muted max-w-lg mx-auto">
              {t('home_feat_sub')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {featureBlocks.map((feat) => (
              <Card key={feat.id} hover className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
                  >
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

        <section id="how-it-works" className="scroll-mt-20">
          <div className="text-center mb-10">
            <InfoChip color="indigo" className="mb-3">{t('home_workflow_tag')}</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">{t('public_how_it_works')}</h2>
            <p className="mt-2 text-sm text-muted max-w-lg mx-auto">
              {t('home_workflow_sub')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {howItWorksSteps.map((item) => (
              <Card key={item.step}>
                <span
                  className="inline-flex items-center justify-center px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums mb-4"
                  style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
                >
                  {t('home_step_prefix', { num: item.step })}
                </span>
                <h3 className="text-section-title text-navy mb-2">{item.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="faq" className="scroll-mt-20 max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <InfoChip color="indigo" className="mb-3">{t('home_questions_tag')}</InfoChip>
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy">
              {t('home_faq_heading')}
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={idx} className="!p-0 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cb-row"
                  >
                    <span className="text-sm font-semibold text-navy">{faq.q}</span>
                    <span className="text-xs font-semibold shrink-0" style={{ color: 'var(--cb-primary-ink)' }}>
                      {isOpen ? t('home_hide') : t('home_show')}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 text-sm text-muted leading-relaxed border-t border-[var(--cb-line)] bg-[var(--cb-surface-2)]">
                      {faq.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>

        <section>
          <Card className="text-center py-10 px-6 max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-semibold text-navy mb-2">
              {t('home_bottom_title')}
            </h2>
            <p className="text-sm text-muted max-w-md mx-auto mb-6">
              {t('home_bottom_sub')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button variant="primary" size="lg">
                  {isAuthenticated ? t('home_open_dash') : t('home_bottom_start')}
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="secondary" size="lg">{t('nav_login')}</Button>
                </Link>
              )}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
