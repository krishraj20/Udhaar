import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import Button from './Button';
import NotificationBell from './NotificationBell';

export default function PillNav() {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout, updateProfile } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const handleLanguageToggle = async (newLang) => {
    i18n.changeLanguage(newLang);
    localStorage.setItem('vlt_lang', newLang);
    if (isAuthenticated && updateProfile) {
      try {
        await updateProfile({ language: newLang });
      } catch (e) {
        // silent
      }
    }
  };

  const authenticatedLinks = [
    { to: '/dashboard', label: t('nav_dashboard') },
    { to: '/loans', label: t('nav_loans') },
    { to: '/repayments', label: t('nav_repayments') },
    { to: '/sales', label: t('nav_sales') },
    { to: '/insights', label: t('nav_insights') },
    { to: '/reports', label: t('nav_reports') },
    { to: '/help', label: t('nav_help') },
    { to: '/settings', label: t('nav_settings') },
  ];

  return (
    <nav
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-5xl"
      aria-label="Main navigation"
    >
      {/* ── Desktop pill ────────────────────────────────────── */}
      <div className="hidden md:flex items-center justify-between px-3 py-1.5 bg-bg/95 backdrop-blur border border-ink/20 rounded-full shadow-nav">
        {/* Left: Brand + main links */}
        <div className="flex items-center gap-1">
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="font-heading font-extrabold text-base tracking-tight px-3 py-1 text-ink flex items-center gap-1.5"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-sage border border-ink/40 inline-block" />
            VLT
          </Link>
          <span className="w-px h-5 bg-ink/15 mx-1" aria-hidden="true" />

          {isAuthenticated ? (
            authenticatedLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full text-xs font-body font-semibold tracking-wide transition-colors ` +
                  (isActive
                    ? 'bg-sage-soft text-ink'
                    : 'text-ink/70 hover:text-ink hover:bg-sage-soft/50')
                }
              >
                {l.label}
              </NavLink>
            ))
          ) : (
            <>
              <a
                href="/#"
                className="px-3 py-1.5 rounded-full text-xs font-body font-semibold text-ink/70 hover:text-ink hover:bg-sage-soft/50 transition-colors"
              >
                Home
              </a>
              <a
                href="/#features"
                className="px-3 py-1.5 rounded-full text-xs font-body font-semibold text-ink/70 hover:text-ink hover:bg-sage-soft/50 transition-colors"
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                className="px-3 py-1.5 rounded-full text-xs font-body font-semibold text-ink/70 hover:text-ink hover:bg-sage-soft/50 transition-colors"
              >
                How It Works
              </a>
              <a
                href="/#faq"
                className="px-3 py-1.5 rounded-full text-xs font-body font-semibold text-ink/70 hover:text-ink hover:bg-sage-soft/50 transition-colors"
              >
                FAQ
              </a>
              <NavLink
                to="/design-preview"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full text-xs font-body font-semibold transition-colors ` +
                  (isActive
                    ? 'bg-sage-soft text-ink'
                    : 'text-ink/70 hover:text-ink hover:bg-sage-soft/50')
                }
              >
                Design
              </NavLink>
            </>
          )}
        </div>

        {/* Right: Auth buttons or User Profile */}
        <div className="flex items-center gap-2">
          {/* Language Switcher Pill */}
          <div className="flex items-center rounded-full border border-ink/20 p-0.5 bg-ink/5 text-[11px] font-bold">
            <button
              onClick={() => handleLanguageToggle('en')}
              className={`px-2 py-0.5 rounded-full transition-colors ${
                (i18n.language || 'en').startsWith('en')
                  ? 'bg-sage text-ink font-black shadow-xs'
                  : 'text-ink/60 hover:text-ink'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => handleLanguageToggle('hi')}
              className={`px-2 py-0.5 rounded-full transition-colors ${
                (i18n.language || '').startsWith('hi')
                  ? 'bg-sage text-ink font-black shadow-xs'
                  : 'text-ink/60 hover:text-ink'
              }`}
            >
              हिं
            </button>
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <NotificationBell />
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft border border-ink/20 text-xs font-semibold text-ink hover:bg-sage/20 transition-colors"
                title="Edit vendor profile"
              >
                <span className="w-2 h-2 rounded-full bg-sage border border-ink/30" />
                <span>{user?.name || 'Vendor'}</span>
                {user?.shop_type && (
                  <span className="text-[10px] text-ink/60 hidden lg:inline">
                    ({user.shop_type})
                  </span>
                )}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="!px-3 !py-1 text-xs"
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full text-xs font-body font-bold text-ink hover:bg-sage-soft/50 transition-colors"
              >
                Login
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm" className="!text-xs !px-4 !py-1.5">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* ── Mobile pill ─────────────────────────────────────── */}
      <div className="md:hidden flex items-center justify-between px-4 py-2 bg-bg/95 backdrop-blur border border-ink/20 rounded-full shadow-nav">
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className="font-heading font-extrabold text-sm tracking-tight text-ink flex items-center gap-1.5"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-sage border border-ink/40 inline-block" />
          VLT
        </Link>

        <div className="flex items-center gap-1.5">
          {/* Mobile Language Switcher */}
          <div className="flex items-center rounded-full border border-ink/20 p-0.5 bg-ink/5 text-[10px] font-bold">
            <button
              onClick={() => handleLanguageToggle('en')}
              className={`px-1.5 py-0.5 rounded-full ${
                (i18n.language || 'en').startsWith('en') ? 'bg-sage text-ink font-black' : 'text-ink/60'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => handleLanguageToggle('hi')}
              className={`px-1.5 py-0.5 rounded-full ${
                (i18n.language || '').startsWith('hi') ? 'bg-sage text-ink font-black' : 'text-ink/60'
              }`}
            >
              हिं
            </button>
          </div>

          {isAuthenticated && <NotificationBell />}
          {!isAuthenticated && (
            <Link to="/register">
              <Button variant="primary" size="sm" className="!text-[11px] !px-3 !py-1">
                Get Started
              </Button>
            </Link>
          )}

          <button
            onClick={() => setOpen(!open)}
            className="p-1.5 rounded-full hover:bg-sage-soft/50 transition-colors text-ink"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {open ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="8" x2="20" y2="8" />
                  <line x1="4" y1="16" x2="20" y2="16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* ── Mobile dropdown ─────────────────────────────────── */}
      {open && (
        <div className="md:hidden mt-2 flex flex-col gap-1.5 p-3 bg-bg/95 backdrop-blur border border-ink/20 rounded-2xl shadow-nav">
          {isAuthenticated ? (
            <>
              <div className="px-3 py-2 border-b border-ink/10 flex items-center justify-between">
                <div>
                  <p className="font-heading text-xs font-bold">{user?.name}</p>
                  <p className="text-[11px] text-ink/60">{user?.shop_type || user?.phone}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="text-xs text-sage font-bold underline"
                >
                  Edit
                </Link>
              </div>
              {authenticatedLinks.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-xl text-sm font-body font-semibold transition-colors ` +
                    (isActive ? 'bg-sage-soft text-ink' : 'text-ink/70 hover:bg-sage-soft/30')
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              <NavLink
                to="/profile"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/70 hover:bg-sage-soft/30"
              >
                Vendor Profile
              </NavLink>
              <div className="pt-2 border-t border-ink/10">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full justify-start !text-danger"
                >
                  Logout
                </Button>
              </div>
            </>
          ) : (
            <>
              <a
                href="/#"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/80 hover:bg-sage-soft/40"
              >
                Home
              </a>
              <a
                href="/#features"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/80 hover:bg-sage-soft/40"
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/80 hover:bg-sage-soft/40"
              >
                How It Works
              </a>
              <a
                href="/#faq"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/80 hover:bg-sage-soft/40"
              >
                FAQ
              </a>
              <Link
                to="/design-preview"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-body font-semibold text-ink/80 hover:bg-sage-soft/40"
              >
                Design System
              </Link>
              <div className="pt-2 border-t border-ink/10 flex flex-col gap-2">
                <Link to="/login" onClick={() => setOpen(false)}>
                  <Button variant="secondary" size="sm" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">
                    Get Started Free
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
