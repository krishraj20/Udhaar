import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StampBadge from './StampBadge';

export default function NotificationBell() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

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

    // Check periodically for new notifications (every 30 seconds)
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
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

  const getTypeBadge = (type) => {
    switch (type) {
      case 'overdue':
        return <StampBadge status="overdue" label="OVERDUE" className="scale-75 origin-left" />;
      case 'due_today':
        return <StampBadge status="pending" label="DUE TODAY" className="scale-75 origin-left" />;
      case 'upcoming_1d':
        return <StampBadge status="pending" label="DUE TOMORROW" className="scale-75 origin-left" />;
      case 'upcoming_3d':
        return <StampBadge status="active" label="IN 3 DAYS" className="scale-75 origin-left" />;
      case 'test':
        return <StampBadge status="active" label="TEST ALERT" className="scale-75 origin-left" />;
      default:
        return <StampBadge status="active" label="ALERT" className="scale-75 origin-left" />;
    }
  };

  const getChannelTag = (channel) => {
    const channelMap = {
      email: { label: 'EMAIL', color: 'bg-sage-soft text-ink' },
      sms: { label: 'SMS', color: 'bg-mustard/20 text-ink' },
      'in-app': { label: 'IN-APP', color: 'bg-ink/10 text-ink' },
    };
    const c = channelMap[channel] || channelMap['in-app'];
    return (
      <span className={`text-[9px] font-heading font-black uppercase tracking-wider px-1.5 py-0.5 rounded border border-ink/20 ${c.color}`}>
        {c.label}
      </span>
    );
  };

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-sage-soft/70 transition-colors text-ink focus-visible:outline-sage flex items-center justify-center select-none"
        aria-label="View payment notifications"
        title="Notifications"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 text-ink"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread Counter Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-mustard border-2 border-ink text-ink font-heading font-black text-[9px] rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown Card */}
      {isOpen && (
        <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white border-2 border-ink rounded-2xl shadow-sticker overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Dropdown Header */}
          <div className="p-3.5 bg-sage-soft border-b-2 border-ink flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
                Reminders & Alerts
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-mustard text-ink text-[10px] font-bold border border-ink">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-ink underline hover:text-sage transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List of Notifications */}
          <div className="max-h-80 overflow-y-auto divide-y divide-ink/10 font-body">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => !notif.is_read && handleMarkAsRead(notif.id, { stopPropagation: () => {} })}
                  className={`p-3.5 transition-colors cursor-pointer text-xs ${
                    notif.is_read ? 'bg-white hover:bg-bg/50 opacity-80' : 'bg-sage-soft/30 hover:bg-sage-soft/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      {getTypeBadge(notif.type)}
                      {getChannelTag(notif.channel)}
                    </div>
                    <span className="text-[10px] text-ink/50 font-mono">
                      {notif.sent_at?.slice(0, 10)}
                    </span>
                  </div>

                  <p className="text-ink text-[11px] leading-relaxed font-medium">
                    {notif.message}
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-ink/5">
                    <span className="text-[10px] text-ink/60">
                      {notif.lender_name ? `Loan: ${notif.lender_name}` : 'Vendor Alert'}
                    </span>
                    {!notif.is_read && (
                      <button
                        onClick={(e) => handleMarkAsRead(notif.id, e)}
                        className="text-[10px] font-bold text-sage underline hover:text-ink"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 px-4 text-center">
                <span className="text-2xl block mb-1">🔔</span>
                <p className="font-heading font-bold text-xs uppercase tracking-wider text-ink">
                  No reminders right now
                </p>
                <p className="text-xs text-ink/60 mt-1">
                  You're all caught up with your upcoming loan schedules.
                </p>
              </div>
            )}
          </div>

          {/* Dropdown Footer */}
          <div className="p-2.5 bg-bg border-t border-ink/10 flex items-center justify-between text-xs">
            <button
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              className="text-ink/80 hover:text-ink font-semibold flex items-center gap-1 text-[11px]"
            >
              ⚙ Reminder Settings
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                navigate('/repayments');
              }}
              className="font-bold text-ink underline hover:text-sage text-[11px]"
            >
              Repayments →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

