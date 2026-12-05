import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import Button from './Button';

function getPageTitle(pathname, t) {
  if (pathname.startsWith('/dashboard')) return t('nav_dashboard', 'Dashboard');
  if (pathname.match(/^\/loans\/.+/)) return 'Loan Details';
  if (pathname.startsWith('/loans')) return t('nav_loans', 'Loans');
  if (pathname.startsWith('/sales')) return t('nav_sales', 'Sales');
  if (pathname.startsWith('/insights')) return t('nav_insights', 'Insights');
  if (pathname.startsWith('/reports')) return t('nav_reports', 'Reports');
  if (pathname.startsWith('/settings')) return t('nav_settings', 'Settings');
  if (pathname.startsWith('/profile')) return 'Profile';
  if (pathname.startsWith('/help')) return t('nav_help', 'Help & FAQ');
  if (pathname.startsWith('/design-preview')) return 'Design System';
  return 'VendorLoan Tracker';
}

function getInitials(name) {
  if (!name) return 'V';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function TopBar({
  onMenuClick,
  onOpenAddLoan,
  onOpenRecordPayment,
  onOpenAddSale,
}) {
  const { user, isAuthenticated, logout, updateProfile } = useAuth();
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [newOpen, setNewOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const newRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (newRef.current && !newRef.current.contains(e.target)) setNewOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setNewOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const handleLanguageToggle = async (newLang) => {
    i18n.changeLanguage(newLang);
    localStorage.setItem('vlt_lang', newLang);
    if (isAuthenticated && updateProfile) {
      try {
        await updateProfile({ language: newLang });
      } catch {
        // silent fail
      }
    }
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/');
  };

  const pageTitle = getPageTitle(location.pathname, t);
  const currentLang = (i18n.language || 'en').startsWith('hi') ? 'hi' : 'en';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Left: Mobile Menu Button + Page Title Area */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-btn text-muted hover:text-navy hover:bg-surface transition-colors shrink-0"
          aria-label="Open navigation menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        </button>

        <span className="text-base sm:text-lg font-semibold text-navy truncate">
          {pageTitle}
        </span>
      </div>

      {/* Right: + New dropdown, Notification Bell, Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>New</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-80 hidden sm:inline">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </Button>

          {newOpen && (
            <div
              role="menu"
              className="absolute right-0 top-11 w-56 bg-white border border-border rounded-card shadow-dropdown py-1.5 z-50 animate-slide-down"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewOpen(false);
                  onOpenAddLoan?.();
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-navy hover:bg-surface flex items-center gap-2.5 transition-colors"
              >
                <span className="w-7 h-7 rounded-btn bg-indigo-tint text-indigo flex items-center justify-center shrink-0">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                </span>
                <div>
                  <span className="font-medium block">Add loan</span>
                  <span className="text-xs text-muted">New micro-loan schedule</span>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewOpen(false);
                  onOpenRecordPayment?.();
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-navy hover:bg-surface flex items-center gap-2.5 transition-colors"
              >
                <span className="w-7 h-7 rounded-btn bg-green/10 text-green flex items-center justify-center shrink-0">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </span>
                <div>
                  <span className="font-medium block">Record payment</span>
                  <span className="text-xs text-muted">Log an EMI / installment</span>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setNewOpen(false);
                  onOpenAddSale?.();
                }}
                className="w-full px-4 py-2.5 text-left text-sm text-navy hover:bg-surface flex items-center gap-2.5 transition-colors"
              >
                <span className="w-7 h-7 rounded-btn bg-surface text-navy flex items-center justify-center border border-border shrink-0">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                  </svg>
                </span>
                <div>
                  <span className="font-medium block">Add today's sales</span>
                  <span className="text-xs text-muted">Daily cashbook entry</span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <NotificationBell />

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 p-1 pr-2 rounded-full border border-border hover:border-navy/25 bg-white hover:bg-surface/60 transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-indigo-tint text-indigo text-xs font-semibold flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </span>
            <span className="hidden sm:inline text-sm font-medium text-navy max-w-[110px] truncate">
              {user?.name || 'Vendor'}
            </span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted hidden sm:inline">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 top-11 w-64 bg-white border border-border rounded-card shadow-dropdown py-1.5 z-50 animate-slide-down"
            >
              {/* User Info Header */}
              <div className="px-4 py-2.5 border-b border-border">
                <p className="text-sm font-semibold text-navy truncate">{user?.name || 'Vendor'}</p>
                <p className="text-xs text-muted truncate">{user?.shop_type || user?.phone}</p>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm text-navy hover:bg-surface transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>Profile</span>
                </Link>

                <Link
                  to="/settings"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm text-navy hover:bg-surface transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span>{t('nav_settings', 'Settings')}</span>
                </Link>

                {/* Language Switcher Row */}
                <div className="flex items-center justify-between px-4 py-2 text-sm text-navy">
                  <div className="flex items-center gap-2.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-muted">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                    <span>Language</span>
                  </div>
                  <div className="flex items-center rounded-btn border border-border p-0.5 bg-surface text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => handleLanguageToggle('en')}
                      className={`px-2 py-0.5 rounded-[6px] transition-colors ${
                        currentLang === 'en' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLanguageToggle('hi')}
                      className={`px-2 py-0.5 rounded-[6px] transition-colors ${
                        currentLang === 'hi' ? 'bg-white text-indigo font-semibold shadow-sm' : 'text-muted hover:text-navy'
                      }`}
                    >
                      हिं
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-1 mt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red hover:bg-red/8 transition-colors text-left font-medium"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{t('nav_logout', 'Logout')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
