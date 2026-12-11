import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Button from './Button';
import BrandLogo from './BrandLogo';
import AddLoanModal from './AddLoanModal';
import RecordPaymentModal from './RecordPaymentModal';
import AddSaleModal from './AddSaleModal';
import PaidStampToast from './PaidStampToast';

function PublicHeader() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentLang = language === 'hi' || language === 'kn' ? language : 'en';
  const langOptions = [
    { code: 'en', short: 'EN', title: 'English' },
    { code: 'hi', short: 'हिं', title: 'हिन्दी (Hindi)' },
    { code: 'kn', short: 'ಕ', title: 'ಕನ್ನಡ (Kannada)' },
  ];
  const activeLangIndex = Math.max(0, langOptions.findIndex((o) => o.code === currentLang));

  const scrollToSection = (sectionId) => {
    setDrawerOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/#${sectionId}`);
  };

  const navItems = [
    { id: 'features', label: t('public_features') },
    { id: 'how-it-works', label: t('public_how_it_works') },
    { id: 'faq', label: t('public_faq') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[var(--cb-surface)] border-b border-[var(--cb-line)]">
      <div className="relative max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Link
          to="/"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 text-navy font-semibold tracking-tight text-base shrink-0 rounded-lg focus-visible:outline-2"
        >
          <BrandLogo />
          <span>{t('app_name')}</span>
        </Link>

        <nav
          className="hidden md:flex items-center gap-6 lg:absolute lg:left-1/2 lg:-translate-x-1/2"
          aria-label="Public Navigation"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="text-sm font-medium text-muted hover:text-navy transition-colors"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => toggleTheme(e.currentTarget)}
            aria-label={theme === 'dark' ? t('header_switch_to_light') : t('header_switch_to_dark')}
            className="hidden sm:grid h-8 w-8 place-items-center rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] text-muted hover:text-navy transition-colors"
          >
            {theme === 'dark' ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>

          <div className="hidden sm:grid grid-cols-3 relative items-center rounded-lg border border-[var(--cb-line)] cb-well p-0.5 text-xs font-medium">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-lg bg-[var(--cb-surface)] shadow-card transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${activeLangIndex * 100}%)` }}
            />
            {langOptions.map((opt) => (
              <button
                key={opt.code}
                type="button"
                title={opt.title}
                onClick={() => setLanguage(opt.code)}
                className={`relative z-10 min-w-[30px] px-2 py-1 rounded-lg text-center transition-colors duration-150 active:scale-[0.96] ${
                  currentLang === opt.code ? 'text-navy font-semibold' : 'text-muted hover:text-navy'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>

          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button variant="primary" size="sm">{t('nav_dashboard')} →</Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-flex">
                <Button variant="secondary" size="sm">{t('nav_login')}</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">{t('nav_register')}</Button>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={t('common_close')}
            aria-expanded={drawerOpen}
            className="md:hidden p-2 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] text-navy"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {drawerOpen ? (
                <>
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </>
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="md:hidden border-t border-[var(--cb-line)] bg-[var(--cb-surface)] px-4 py-3 space-y-2 animate-slide-down">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-navy hover:bg-[var(--cb-well)] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--cb-line)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="grid grid-cols-3 relative items-center rounded-lg border border-[var(--cb-line)] cb-well p-0.5 text-xs font-medium">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-lg bg-[var(--cb-surface)] shadow-card transition-transform duration-200 ease-out"
                  style={{ transform: `translateX(${activeLangIndex * 100}%)` }}
                />
                {langOptions.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    title={opt.title}
                    onClick={() => setLanguage(opt.code)}
                    className={`relative z-10 min-w-[30px] px-2 py-1 rounded-lg text-center transition-colors duration-150 active:scale-[0.96] ${
                      currentLang === opt.code ? 'text-navy font-semibold' : 'text-muted hover:text-navy'
                    }`}
                  >
                    {opt.short}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={(e) => toggleTheme(e.currentTarget)}
                className="px-2.5 py-1 rounded-lg border border-[var(--cb-line)] text-xs font-medium text-navy"
              >
                {theme === 'dark' ? t('header_light_theme') : t('header_dark_theme')}
              </button>
            </div>

            {!isAuthenticated && (
              <Link to="/login" onClick={() => setDrawerOpen(false)}>
                <Button variant="secondary" size="sm">{t('nav_login')}</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function PublicFooter() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-[var(--cb-line)] bg-[var(--cb-surface)] mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-navy font-semibold tracking-tight text-base rounded-lg focus-visible:outline-2"
            >
              <BrandLogo size="sm" />
              <span>{t('app_name')}</span>
            </Link>
            <p className="mt-2.5 text-xs text-muted leading-relaxed max-w-xs">
              {t('public_footer_tagline')}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-navy uppercase tracking-wider mb-3">{t('public_footer_product')}</h3>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/#features" className="hover:text-navy transition-colors">{t('public_features')}</Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-navy transition-colors">{t('public_how_it_works')}</Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-navy transition-colors">{t('public_faq')}</Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-navy transition-colors">{t('public_footer_help')}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-navy uppercase tracking-wider mb-3">{t('public_footer_account')}</h3>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/login" className="hover:text-navy transition-colors">{t('nav_login')}</Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-navy transition-colors">{t('nav_register')}</Link>
              </li>
              <li>
                <Link to="/design-preview" className="hover:text-navy transition-colors">{t('public_footer_ui')}</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[var(--cb-line)] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>{t('public_footer_copyright', { year: new Date().getFullYear() })}</p>
          <p>English · हिन्दी · ಕನ್ನಡ</p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { isAuthenticated } = useAuth();
  const { theme, palette } = useTheme();
  const { t } = useLanguage();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddLoanModal, setShowAddLoanModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [paymentToast, setPaymentToast] = useState(null);
  const [actionBanner, setActionBanner] = useState('');

  const isAuthOnlyPage = location.pathname === '/login' || location.pathname === '/register';
  const isLandingPage = location.pathname === '/';
  const useAppShell = isAuthenticated && !isAuthOnlyPage && !isLandingPage;

  const notifyBanner = (msgKey) => {
    setActionBanner(t(msgKey));
    setTimeout(() => setActionBanner(''), 3500);
  };

  if (!useAppShell) {
    return (
      <div
        data-theme={theme}
        data-palette={palette}
        className="cb min-h-screen flex flex-col w-full min-w-0 bg-[var(--cb-bg)] text-navy"
      >
        <PublicHeader />
        <main
          className={
            isLandingPage
              ? 'flex-1 w-full'
              : 'flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col'
          }
        >
          <Outlet />
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div
      data-theme={theme}
      data-palette={palette}
      className="cb min-h-screen flex flex-col w-full min-w-0 bg-[var(--cb-bg)] text-navy"
    >
      <TopBar
        onOpenAddLoan={() => setShowAddLoanModal(true)}
        onOpenRecordPayment={() => setShowPaymentModal(true)}
        onOpenAddSale={() => setShowSaleModal(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
        {actionBanner && (
          <div
            className="mb-5 px-4 py-2.5 rounded-lg border text-sm font-medium inline-flex items-center gap-2"
            style={{
              background: 'var(--cb-up-soft)',
              color: 'var(--cb-up)',
              borderColor: 'rgba(21, 128, 61, 0.25)',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{actionBanner}</span>
          </div>
        )}
        <Outlet />
      </main>

      <Sidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onToggleMobile={() => setMobileMenuOpen((prev) => !prev)}
      />

      <AddLoanModal
        isOpen={showAddLoanModal}
        onClose={() => setShowAddLoanModal(false)}
        onCreated={() => notifyBanner('banner_loan_created')}
      />

      <RecordPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onPaymentSuccess={(result) => setPaymentToast(result)}
      />

      <AddSaleModal
        isOpen={showSaleModal}
        onClose={() => setShowSaleModal(false)}
        onSaved={() => notifyBanner('banner_sale_saved')}
      />

      {paymentToast && (
        <PaidStampToast payment={paymentToast} onClose={() => setPaymentToast(null)} />
      )}
    </div>
  );
}
