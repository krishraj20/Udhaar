import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Badge from './Badge';

export default function NotificationBell() {
  const { token } = useAuth();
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
      overdue: { status: 'overdue', label: 'Overdue' },
      due_today: { status: 'pending', label: 'Due today' },
      upcoming_1d: { status: 'pending', label: 'Due tomorrow' },
      upcoming_3d: { status: 'active', label: 'In 3 days' },
      test: { status: 'active', label: 'Test' },
    };
    return map[type] || { status: 'active', label: 'Alert' };
  };

  const getChannelLabel = (channel) => {
    const map = { email: 'Email', sms: 'SMS', 'in-app': 'In-app' };
    return map[channel] || 'In-app';
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-btn text-muted hover:text-navy hover:bg-surface transition-colors duration-150"
        aria-label="View notifications"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute -right-11 sm:right-0 top-11 w-[min(22rem,calc(100vw-2rem))] sm:w-96 bg-white border border-border rounded-card shadow-dropdown overflow-hidden z-50 animate-slide-down">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-navy">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-indigo-tint text-indigo text-[11px] font-medium">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-indigo hover:text-indigo-hover transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {notifications.length > 0 ? (
              notifications.map((notif) => {
                const typeInfo = getTypeLabel(notif.type);
                return (
                  <div
                    key={notif.id}
                    onClick={() => !notif.is_read && handleMarkAsRead(notif.id, { stopPropagation: () => {} })}
                    className={`px-4 py-3 transition-colors duration-100 cursor-pointer text-sm ${
                      notif.is_read ? 'bg-white opacity-70' : 'bg-surface/50 hover:bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Badge status={typeInfo.status} label={typeInfo.label} />
                        <span className="text-[11px] text-muted font-medium">{getChannelLabel(notif.channel)}</span>
                      </div>
                      <span className="text-[11px] text-muted tabular-nums">{notif.sent_at?.slice(0, 10)}</span>
                    </div>
                    <p className="text-sm text-navy leading-relaxed">{notif.message}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-muted">
                        {notif.lender_name ? `Loan: ${notif.lender_name}` : 'Alert'}
                      </span>
                      {!notif.is_read && (
                        <button
                          onClick={(e) => handleMarkAsRead(notif.id, e)}
                          className="text-xs font-medium text-indigo hover:text-indigo-hover"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 px-4 text-center">
                <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center mx-auto mb-3">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-navy">No notifications</p>
                <p className="text-xs text-muted mt-1">You're all caught up</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-border flex items-center justify-between">
            <button
              onClick={() => { setIsOpen(false); navigate('/settings'); }}
              className="text-xs text-muted hover:text-navy font-medium transition-colors"
            >
              Reminder Settings
            </button>
            <button
              onClick={() => { setIsOpen(false); navigate('/loans'); }}
              className="text-xs font-medium text-indigo hover:text-indigo-hover transition-colors"
            >
              View Loans →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
