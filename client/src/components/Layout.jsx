import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Button from './Button';
import AddLoanModal from './AddLoanModal';
import RecordPaymentModal from './RecordPaymentModal';
import AddSaleModal from './AddSaleModal';
import PaidStampToast from './PaidStampToast';

function PublicHeader() {
  const { isAuthenticated } = useAuth();
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentLang = (i18n.language || 'en').startsWith('hi') ? 'hi' : 'en';

  const switchLang = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('vlt_lang', lang);
  };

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
    { id: 'features', label: 'Features' },
    { id: 'how-it-works', label: 'How it works' },
    { id: 'faq', label: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-border">
      <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <Link
          to="/"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 text-navy font-semibold tracking-tight text-base shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40 rounded-btn"
        >
          <span className="w-8 h-8 rounded-btn bg-indigo flex items-center justify-center text-white font-bold text-sm shadow-sm">
            V
          </span>
          <span>VendorLoan</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Public Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="px-3 py-1.5 rounded-btn text-sm font-medium text-muted hover:text-navy hover:bg-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center rounded-btn border border-border p-0.5 bg-surface text-xs font-medium">
            <button
              type="button"
              onClick={() => switchLang('en')}
              className={`px-2 py-0.5 rounded-[6px] transition-colors ${
                currentLang === 'en' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => switchLang('hi')}
              className={`px-2 py-0.5 rounded-[6px] transition-colors ${
                currentLang === 'hi' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
              }`}
            >
              हिं
            </button>
          </div>

          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button variant="primary" size="sm">Dashboard →</Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm">Login</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">Get started</Button>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            className="md:hidden p-2 rounded-btn border border-border text-navy hover:bg-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40"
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

      {/* Mobile Drawer (360px safe) */}
      {drawerOpen && (
        <div className="md:hidden border-t border-border bg-white px-4 py-4 space-y-2 animate-fade-in">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="w-full text-left px-3 py-2 rounded-btn text-sm font-medium text-navy hover:bg-surface transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
            <div className="flex items-center rounded-btn border border-border p-0.5 bg-surface text-xs font-medium">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2.5 py-1 rounded-[6px] transition-colors ${
                  currentLang === 'en' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang('hi')}
                className={`px-2.5 py-1 rounded-[6px] transition-colors ${
                  currentLang === 'hi' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                हिं
              </button>
            </div>

            {!isAuthenticated && (
              <Link to="/login" onClick={() => setDrawerOpen(false)}>
                <Button variant="secondary" size="sm">Login</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-navy font-semibold tracking-tight text-base">
              <span className="w-7 h-7 rounded-btn bg-indigo flex items-center justify-center text-white font-bold text-xs shadow-sm">
                V
              </span>
              <span>VendorLoan</span>
            </Link>
            <p className="mt-3 text-xs text-muted leading-relaxed max-w-xs">
              Simple micro-loan schedules, daily sales cashbook, and early missed-payment insights for small vendors and shop owners.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-navy uppercase tracking-wider mb-3">Product</h3>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/#features" className="hover:text-navy transition-colors">Features</Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-navy transition-colors">How it works</Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-navy transition-colors">FAQ</Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-navy transition-colors">Help guide</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-navy uppercase tracking-wider mb-3">Account</h3>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/login" className="hover:text-navy transition-colors">Login</Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-navy transition-colors">Get started</Link>
              </li>
              <li>
                <Link to="/design-preview" className="hover:text-navy transition-colors">UI components</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>© {new Date().getFullYear()} VendorLoan Tracker. Built for independent shopkeepers and micro-vendors.</p>
          <p>English · हिन्दी</p>
        </div>
      </div>
    </footer>
  );
}

/**
 * Root layout shell:
 * - Authenticated app routes -> Fixed left Sidebar (desktop) + collapsible TopBar + global "+ New" modals
 * - Public / unauthenticated pages -> Clean minimal fintech PublicHeader
 */
export default function Layout() {
  const { isAuthenticated } = useAuth();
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

  const notifyBanner = (msg) => {
    setActionBanner(msg);
    setTimeout(() => setActionBanner(''), 3500);
  };

  if (!useAppShell) {
    return (
      <div className={`min-h-screen flex flex-col text-navy ${isAuthOnlyPage ? 'bg-surface' : 'bg-white'}`}>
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
    <div className="min-h-screen bg-surface/40 text-navy flex flex-col">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <TopBar
          onMenuClick={() => setMobileMenuOpen(true)}
          onOpenAddLoan={() => setShowAddLoanModal(true)}
          onOpenRecordPayment={() => setShowPaymentModal(true)}
          onOpenAddSale={() => setShowSaleModal(true)}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {actionBanner && (
            <div className="mb-5 p-3 rounded-btn bg-green/10 border border-green/20 text-green text-sm font-medium animate-fade-in">
              {actionBanner}
            </div>
          )}
          <Outlet />
        </main>

        <footer className="border-t border-border py-5 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-6xl w-full mx-auto">
          <span>© {new Date().getFullYear()} VendorLoan Tracker</span>
          <div className="flex items-center gap-4">
            <Link to="/help" className="hover:text-navy transition-colors">Help & FAQ</Link>
            <Link to="/design-preview" className="hover:text-navy transition-colors">Design System</Link>
          </div>
        </footer>
      </div>

      {/* Global "+ New" Quick Action Modals */}
      <AddLoanModal
        isOpen={showAddLoanModal}
        onClose={() => setShowAddLoanModal(false)}
        onCreated={() => notifyBanner('New micro-loan added and schedule generated.')}
      />

      <RecordPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onPaymentSuccess={(result) => setPaymentToast(result)}
      />

      <AddSaleModal
        isOpen={showSaleModal}
        onClose={() => setShowSaleModal(false)}
        onSaved={() => notifyBanner("Today's sales entry recorded successfully.")}
      />

      {paymentToast && (
        <PaidStampToast payment={paymentToast} onClose={() => setPaymentToast(null)} />
      )}
    </div>
  );
}
