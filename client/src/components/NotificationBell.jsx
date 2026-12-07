import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Badge from './Badge';

export default function NotificationBell() {
  const { token } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const getTypeLabel = (type) => {
    const map = {
      overdue: { status: 'overdue', label: t('notif_overdue') },
      due_today: { status: 'pending', label: t('notif_due_today') },
      upcoming_1d: { status: 'pending', label: t('notif_upcoming_1d') },
      upcoming_3d: { status: 'active', label: t('notif_upcoming_3d') },
      test: { status: 'active', label: t('notif_test') },
    };
    return map[type] || { status: 'active', label: t('notif_alert') };
  };

  const getChannelLabel = (channel) => {
    if (channel === 'email') return 'Email';
    if (channel === 'sms') return 'SMS';
    return 'In-app';
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative grid h-9 w-9 place-items-center rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface)] text-muted hover:text-navy hover:bg-[var(--cb-surface-2)] transition-colors duration-150"
        aria-label={t('notif_title')}
        aria-expanded={isOpen}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 text-[10px] font-bold rounded-full flex items-center justify-center bg-red text-white shadow-[0_0_0_2px_var(--cb-surface)]"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="cb-float absolute -right-12 sm:right-0 top-11 w-[min(22rem,calc(100vw-2rem))] sm:w-96 rounded-xl overflow-hidden z-50 animate-slide-down">
          <div className="px-4 py-3.5 border-b border-[var(--cb-line)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-navy">{t('notif_title')}</span>
              {unreadCount > 0 && (
                <span
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                  style={{ background: 'var(--cb-primary-soft)', color: 'var(--cb-primary-ink)' }}
                >
                  {t('notif_new', { count: unreadCount })}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold hover:underline transition-colors"
                style={{ color: 'var(--cb-primary-ink)' }}
              >
                {t('notif_mark_all')}
              </button>
            )}
          </div>

          <div className="cb-scroll max-h-80 overflow-y-auto divide-y divide-[var(--cb-line)]">
            {notifications.length > 0 ? (
              notifications.map((notif) => {
                const typeInfo = getTypeLabel(notif.type);
                return (
                  <div
                    key={notif.id}
                    onClick={() => !notif.is_read && handleMarkAsRead(notif.id, { stopPropagation: () => {} })}
                    className={`px-4 py-3 transition-colors duration-150 cursor-pointer text-sm ${
                      notif.is_read
                        ? 'opacity-70 hover:bg-[var(--cb-surface-2)]'
                        : 'bg-[color-mix(in_srgb,var(--cb-primary-soft)_55%,transparent)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Badge status={typeInfo.status} label={typeInfo.label} />
                        <span className="text-[11px] text-muted font-medium">{getChannelLabel(notif.channel)}</span>
                      </div>
                      <span className="text-[11px] text-[var(--cb-faint)] tabular-nums">{notif.sent_at?.slice(0, 10)}</span>
                    </div>
                    <p className="text-[13.5px] text-navy leading-relaxed">{notif.message}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-muted">
                        {notif.lender_name ? t('notif_loan_prefix', { name: notif.lender_name }) : t('notif_alert')}
                      </span>
                      {!notif.is_read && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkAsRead(notif.id, e)}
                          className="text-xs font-semibold hover:underline"
                          style={{ color: 'var(--cb-primary-ink)' }}
                        >
                          {t('notif_dismiss')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 px-4 text-center">
                <div className="cb-well w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-navy">{t('notif_empty')}</p>
                <p className="text-xs text-muted mt-1">{t('notif_caught_up')}</p>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--cb-line)] flex items-center justify-between bg-[var(--cb-surface-2)]">
            <button
              type="button"
              onClick={() => { setIsOpen(false); navigate('/settings'); }}
              className="text-xs text-muted hover:text-navy font-semibold transition-colors"
            >
              {t('notif_settings')}
            </button>
            <button
              type="button"
              onClick={() => { setIsOpen(false); navigate('/loans'); }}
              className="text-xs font-semibold hover:underline transition-colors"
              style={{ color: 'var(--cb-primary-ink)' }}
            >
              {t('notif_view_loans')} →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
