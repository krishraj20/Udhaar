import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const mobileMoreItems = [
  { to: '/insights', labelKey: 'page_cashflow_health', group: 'Financials' },
  { to: '/reports', labelKey: 'nav_reports', group: 'Financials' },
  { to: '/profile', labelKey: 'nav_profile', group: 'Account' },
  { to: '/settings', labelKey: 'nav_settings', group: 'Account' },
  { to: '/help', labelKey: 'nav_help', group: 'Account' },
];

export default function Sidebar({ mobileOpen, onClose, onToggleMobile }) {
  const { theme, palette, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onClose]);

  const isMoreRoute = mobileMoreItems.some((item) => location.pathname.startsWith(item.to));

  const mobileSheetContent = mobileOpen ? (
    <div data-theme={theme} data-palette={palette} className="cb lg:hidden">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('common_close')}
        onClick={onClose}
        className="fixed inset-0 z-[55] cursor-default bg-[rgba(17,24,39,0.35)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('mobile_more')}
        className="cb-float cb-scroll fixed inset-x-3 bottom-[calc(max(8px,env(safe-area-inset-bottom))+64px)] z-[60] mx-auto max-h-[calc(100dvh-110px)] max-w-[380px] overflow-y-auto rounded-xl p-2.5 animate-slide-down"
      >
        <div className="flex items-center justify-between px-2.5 pb-2 pt-1 border-b border-[var(--cb-line)]">
          <p className="text-sm font-semibold text-navy">{t('mobile_more')}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common_close')}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-[var(--cb-well)] hover:text-navy transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {[
          { key: 'Financials', title: t('mobile_financials') },
          { key: 'Account', title: t('mobile_account') },
        ].map((group) => (
          <nav key={group.key} className="mt-1">
            <p className="text-[var(--cb-faint)] px-2.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider">
              {group.title}
            </p>
            <ul className="grid gap-0.5">
              {mobileMoreItems
                .filter((i) => i.group === group.key)
                .map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex h-10 w-full items-center rounded-lg px-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] font-semibold'
                            : 'text-navy hover:bg-[var(--cb-well)]'
                        }`
                      }
                    >
                      <span>{t(item.labelKey)}</span>
                    </NavLink>
                  </li>
                ))}
            </ul>
          </nav>
        ))}

        <div className="mt-2 pt-2 border-t border-[var(--cb-line)] space-y-2 px-2.5 py-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-navy">{t('header_language')}</span>
            <div className="cb-well grid grid-cols-3 relative items-center rounded-lg border border-[var(--cb-line)] p-0.5 text-xs font-medium">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-lg bg-[var(--cb-surface)] shadow-card transition-transform duration-200 ease-out"
                style={{
                  transform: `translateX(${
                    (language === 'hi' ? 1 : language === 'kn' ? 2 : 0) * 100
                  }%)`,
                }}
              />
              {[
                { code: 'en', short: 'EN', title: 'English' },
                { code: 'hi', short: 'हिं', title: 'हिन्दी (Hindi)' },
                { code: 'kn', short: 'ಕ', title: 'ಕನ್ನಡ (Kannada)' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  title={opt.title}
                  onClick={() => setLanguage(opt.code)}
                  className={`relative z-10 min-w-[28px] px-2 py-0.5 rounded-lg text-center transition-colors duration-150 active:scale-[0.96] ${
                    language === opt.code ? 'text-navy font-semibold' : 'text-muted'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-navy">{t('mobile_theme')}</span>
            <button
              type="button"
              onClick={(e) => toggleTheme(e.currentTarget)}
              className="px-3 py-1 rounded-lg border border-[var(--cb-line-2)] bg-[var(--cb-surface)] text-xs font-medium text-navy"
            >
              {theme === 'dark' ? t('mobile_switch_light') : t('mobile_switch_dark')}
            </button>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--cb-line)] bg-[var(--cb-surface)] pb-[env(safe-area-inset-bottom)]"
      >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-2 text-xs font-medium border-t-2 -mt-px transition-colors ${
              isActive ? 'border-[var(--cb-pill)] text-navy font-semibold' : 'border-transparent text-muted'
            }`
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mb-0.5">
            <rect x="3" y="3" width="7" height="9" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="12" width="7" height="9" rx="1" />
            <rect x="3" y="16" width="7" height="5" rx="1" />
          </svg>
          <span>{t('nav_dashboard')}</span>
        </NavLink>

        <NavLink
          to="/loans"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-2 text-xs font-medium border-t-2 -mt-px transition-colors ${
              isActive ? 'border-[var(--cb-pill)] text-navy font-semibold' : 'border-transparent text-muted'
            }`
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mb-0.5">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
          <span>{t('nav_loans')}</span>
        </NavLink>

        <NavLink
          to="/sales"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-2 text-xs font-medium border-t-2 -mt-px transition-colors ${
              isActive ? 'border-[var(--cb-pill)] text-navy font-semibold' : 'border-transparent text-muted'
            }`
          }
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mb-0.5">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
          </svg>
          <span>{t('nav_sales')}</span>
        </NavLink>

        <button
          type="button"
          onClick={onToggleMobile}
          aria-expanded={mobileOpen}
          className={`flex flex-col items-center justify-center py-2 text-xs font-medium border-t-2 -mt-px transition-colors ${
            isMoreRoute || mobileOpen ? 'border-[var(--cb-pill)] text-navy font-semibold' : 'border-transparent text-muted'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mb-0.5">
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
          </svg>
          <span>{t('mobile_more')}</span>
        </button>
      </nav>

      {mobileSheetContent &&
        (typeof document !== 'undefined'
          ? createPortal(mobileSheetContent, document.body)
          : mobileSheetContent)}
    </>
  );
}
