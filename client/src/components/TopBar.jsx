import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import NotificationBell from './NotificationBell';
import Button from './Button';
import BrandLogo from './BrandLogo';

const primaryNav = [
  { to: '/dashboard', key: 'nav_dashboard' },
  { to: '/loans', key: 'nav_loans' },
  { to: '/sales', key: 'nav_sales' },
  { to: '/insights', key: 'nav_insights' },
  { to: '/reports', key: 'nav_reports' },
];

function getPageTitle(pathname, t) {
  if (pathname.startsWith('/dashboard')) return t('nav_dashboard');
  if (pathname.match(/^\/loans\/.+/)) return t('page_loan_details');
  if (pathname.startsWith('/loans')) return t('nav_loans');
  if (pathname.startsWith('/sales')) return t('nav_sales');
  if (pathname.startsWith('/insights')) return t('page_cashflow_health');
  if (pathname.startsWith('/reports')) return t('nav_reports');
  if (pathname.startsWith('/settings')) return t('nav_settings');
  if (pathname.startsWith('/profile')) return t('nav_profile');
  if (pathname.startsWith('/help')) return t('nav_help');
  if (pathname.startsWith('/design-preview')) return t('page_design_system');
  return t('app_name');
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function TopBar({
  onOpenAddLoan,
  onOpenRecordPayment,
  onOpenAddSale,
}) {
  const { user, logout, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [newOpen, setNewOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const newRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    setNewOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (newRef.current && !newRef.current.contains(e.target)) setNewOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setNewOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleLanguageToggle = async (lang) => {
    setLanguage(lang);
    try {
      await updateProfile({
        name: user?.name || 'Vendor',
        shop_type: user?.shop_type,
        email: user?.email,
        language: lang,
      });
    } catch {
      /* non-fatal */
    }
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/');
  };

  const pageTitle = getPageTitle(location.pathname, t);
  const currentLang = language === 'hi' || language === 'kn' ? language : 'en';
  const langOptions = [
    { code: 'en', short: 'EN', title: 'English' },
    { code: 'hi', short: 'हिं', title: 'हिन्दी (Hindi)' },
    { code: 'kn', short: 'ಕ', title: 'ಕನ್ನಡ (Kannada)' },
  ];
  const activeLangIndex = Math.max(0, langOptions.findIndex((o) => o.code === currentLang));
  const businessName = user?.shop_type || t('app_name');

  return (
    <header className="sticky top-0 z-30 bg-[var(--cb-surface)] border-b border-[var(--cb-line)]">
      <div className="max-w-7xl w-full mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Business Identity + Active Page Context */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/"
            className="shrink-0 rounded-lg focus-visible:outline-2"
            aria-label={`${t('app_name')} - ${t('nav_home')}`}
          >
            <BrandLogo alt={t('app_name')} />
          </Link>
          <Link
            to="/dashboard"
            className="flex flex-col min-w-0 rounded-lg focus-visible:outline-2"
            aria-label={`${businessName} - ${t('nav_dashboard')}`}
          >
            <span className="truncate text-base font-semibold tracking-tight text-navy leading-tight">
              {businessName}
            </span>
            <span className="truncate text-xs font-medium text-muted leading-tight mt-0.5">
              {pageTitle}
            </span>
          </Link>
        </div>

        {/* Center: Horizontal Navigation Bar */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {primaryNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `inline-flex items-center h-8 px-3.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] font-semibold'
                    : 'text-muted font-medium hover:text-navy hover:bg-[var(--cb-well)]'
                }`
              }
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>

        {/* Right: Actions + Utilities */}
        <div className="flex items-center gap-2 shrink-0">
          {/* + New Dropdown */}
          <div className="relative" ref={newRef}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setNewOpen((prev) => !prev)}
              aria-expanded={newOpen}
              aria-haspopup="menu"
              className="gap-1.5"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>{t('header_new')}</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-80 hidden sm:inline">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </Button>

            {newOpen && (
              <div
                role="menu"
                className="cb-float absolute right-0 top-11 w-64 rounded-xl p-1.5 z-50 animate-slide-down"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setNewOpen(false);
                    onOpenAddLoan?.();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-sm text-navy hover:bg-[var(--cb-well)] flex items-center gap-2.5 transition-colors"
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  </span>
                  <div>
                    <span className="font-medium block">{t('header_add_loan')}</span>
                    <span className="text-xs text-muted">{t('header_add_loan_sub')}</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setNewOpen(false);
                    onOpenRecordPayment?.();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-sm text-navy hover:bg-[var(--cb-well)] flex items-center gap-2.5 transition-colors"
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'var(--cb-up-soft)', color: 'var(--cb-up)' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </span>
                  <div>
                    <span className="font-medium block">{t('header_record_payment')}</span>
                    <span className="text-xs text-muted">{t('header_record_payment_sub')}</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setNewOpen(false);
                    onOpenAddSale?.();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-sm text-navy hover:bg-[var(--cb-well)] flex items-center gap-2.5 transition-colors"
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'var(--cb-sea-soft)', color: 'var(--cb-sea)' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                      <path d="M3 6h18" />
                    </svg>
                  </span>
                  <div>
                    <span className="font-medium block">{t('header_add_sale')}</span>
                    <span className="text-xs text-muted">{t('header_add_sale_sub')}</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Direct Header Language Toggle (Desktop / Tablet) */}
          <div
            className="hidden sm:grid grid-cols-3 relative items-center rounded-lg border border-[var(--cb-line)] cb-well p-0.5 text-xs font-medium h-9"
            role="group"
            aria-label={t('header_language')}
          >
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
                onClick={() => handleLanguageToggle(opt.code)}
                className={`relative z-10 min-w-[30px] px-2 py-1 rounded-lg text-center transition-colors duration-150 active:scale-[0.96] ${
                  currentLang === opt.code ? 'text-navy font-semibold' : 'text-muted hover:text-navy'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={(e) => toggleTheme(e.currentTarget)}
            aria-label={theme === 'dark' ? t('header_switch_to_light') : t('header_switch_to_dark')}
            title={theme === 'dark' ? t('header_light_theme') : t('header_dark_theme')}
            className="hidden sm:grid h-9 w-9 place-items-center rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] text-muted hover:text-navy hover:bg-[var(--cb-surface-2)] transition-colors"
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>

          {/* Notification Bell */}
          <NotificationBell />

          {/* Account Menu Button */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 h-9 px-2.5 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] hover:bg-[var(--cb-surface-2)] transition-colors"
            >
              <span className="cb-av w-6 h-6 text-xs">
                {getInitials(user?.name)}
              </span>
              <span className="hidden sm:inline text-sm font-medium text-navy max-w-[110px] truncate">
                {user?.name || t('header_account_fallback')}
              </span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted hidden sm:inline">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="cb-float absolute right-0 top-11 w-64 rounded-xl p-1.5 z-50 animate-slide-down"
              >
                <div className="px-3 py-2.5 border-b border-[var(--cb-line)]">
                  <p className="text-sm font-semibold text-navy truncate">{user?.name || t('header_vendor_fallback')}</p>
                  <p className="text-xs text-muted truncate">{user?.shop_type || user?.phone}</p>
                </div>

                <div className="py-1">
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-navy hover:bg-[var(--cb-well)] transition-colors"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>{t('nav_profile')}</span>
                  </Link>

                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-navy hover:bg-[var(--cb-well)] transition-colors"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span>{t('nav_settings')}</span>
                  </Link>

                  <Link
                    to="/help"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-navy hover:bg-[var(--cb-well)] transition-colors"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <span>{t('nav_help')}</span>
                  </Link>

                  {/* Language Switcher Row */}
                  <div className="flex items-center justify-between px-3 py-2 text-sm text-navy">
                    <div className="flex items-center gap-2.5">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                      </svg>
                      <span>{t('header_language')}</span>
                    </div>
                    <div className="cb-well grid grid-cols-3 relative items-center rounded-lg border border-[var(--cb-line)] p-0.5 text-xs font-medium">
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
                          onClick={() => handleLanguageToggle(opt.code)}
                          className={`relative z-10 min-w-[28px] px-2 py-0.5 rounded-lg text-center transition-colors duration-150 active:scale-[0.96] ${
                            currentLang === opt.code ? 'text-navy font-semibold' : 'text-muted hover:text-navy'
                          }`}
                        >
                          {opt.short}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-[var(--cb-line)] pt-1 mt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red hover:bg-[var(--cb-down-soft)] transition-colors text-left font-medium"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>{t('nav_logout')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
