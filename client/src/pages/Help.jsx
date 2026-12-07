import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Help() {
  const { t } = useLanguage();
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    { q: t('help_q1'), a: t('help_a1') },
    { q: t('help_q2'), a: t('help_a2') },
    { q: t('help_q3'), a: t('help_a3') },
    { q: t('help_q4'), a: t('help_a4') },
    { q: t('help_q5'), a: t('help_a5') },
    { q: t('help_q6'), a: t('help_a6') },
  ];

  return (
    <div className="space-y-6 pb-8 animate-fade-in max-w-4xl mx-auto">
      <PageHeader title={t('help_title')} subtitle={t('help_subtitle')} />

      <div className="flex flex-wrap items-center gap-2.5">
        <InfoChip color="indigo">{t('help_support')}</InfoChip>
        <InfoChip color="muted">{t('help_faq_badge')}</InfoChip>
        <InfoChip color="green">{t('help_guides')}</InfoChip>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={idx} className="!p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 cb-row"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="shrink-0 w-7 h-7 rounded-md font-semibold text-xs flex items-center justify-center"
                    style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
                  >
                    {idx + 1}
                  </span>
                  <h4 className="text-sm font-semibold text-navy">{faq.q}</h4>
                </div>
                <span className="shrink-0 text-xs font-semibold text-muted">
                  {isOpen ? t('help_hide') : t('help_view')}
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

      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-section-title text-navy">{t('help_cta_title')}</h4>
          <p className="text-xs text-muted mt-0.5">
            {t('help_cta_sub')}
          </p>
        </div>
        <Link to="/dashboard">
          <Button variant="secondary" size="sm">{t('help_return_dash')}</Button>
        </Link>
      </Card>
    </div>
  );
}
