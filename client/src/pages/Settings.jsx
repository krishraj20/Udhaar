import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Settings() {
  const { user, token, updateProfile } = useAuth();

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [shopType, setShopType] = useState(user?.shop_type || '');
  const [email, setEmail] = useState(user?.email || '');
  const [language, setLanguage] = useState(user?.language || 'en');
  const [savingProfile, setSavingProfile] = useState(false);

  // Notification alerts & reminder timing
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [timing3d, setTiming3d] = useState(true);
  const [timing1d, setTiming1d] = useState(true);
  const [timing0d, setTiming0d] = useState(true);
  const [timingOverdue, setTimingOverdue] = useState(true);

  const [savingAlerts, setSavingAlerts] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  // Feedback states
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Sync profile data
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setShopType(user.shop_type || '');
      setEmail(user.email || '');
      setLanguage(user.language || 'en');
    }
  }, [user]);

  // Fetch notification settings
  useEffect(() => {
    async function loadSettings() {
      if (!token) return;
      try {
        const res = await fetch('/api/notifications/settings', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();

        setEmailEnabled(data.email_enabled);
        setSmsEnabled(data.sms_enabled);

        const timingArray = (data.reminder_timing || '3,1,0').split(',').map((t) => t.trim());
        setTiming3d(timingArray.includes('3'));
        setTiming1d(timingArray.includes('1'));
        setTiming0d(timingArray.includes('0'));
        setTimingOverdue(timingArray.includes('overdue') || true);
      } catch (e) {
        console.error('Failed to load notification settings:', e);
      }
    }
    loadSettings();
  }, [token]);

  // Save profile info
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSavingProfile(true);
    try {
      await updateProfile({
        name,
        shop_type: shopType,
        email: email.trim() || null,
        language,
      });
      setMsg('Vendor profile preferences updated successfully!');
    } catch (error) {
      setErr(error.message || 'Failed to update preferences.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Save notification & reminder timing
  const handleSaveAlerts = async () => {
    setMsg('');
    setErr('');
    setSavingAlerts(true);
    try {
      const timingList = [];
      if (timing3d) timingList.push('3');
      if (timing1d) timingList.push('1');
      if (timing0d) timingList.push('0');
      if (timingOverdue) timingList.push('overdue');

      const res = await fetch('/api/notifications/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email_enabled: emailEnabled,
          sms_enabled: smsEnabled,
          reminder_timing: timingList.join(','),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save alert settings.');
      }

      setMsg(data.message || 'Notification alert settings saved!');
    } catch (error) {
      setErr(error.message || 'Unable to update notification settings.');
    } finally {
      setSavingAlerts(false);
    }
  };

  // Dispatch test reminder
  const handleSendTestReminder = async () => {
    setMsg('');
    setErr('');
    setSendingTest(true);
    try {
      const res = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send test reminder.');
      }

      setMsg(`✓ ${data.message}`);
    } catch (error) {
      setErr(error.message || 'Unable to send test reminder.');
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Settings"
        subtitle="Manage your vendor identity, automated payment reminders, and security preferences."
      />

      {msg && (
        <div className="p-3.5 rounded-xl bg-sage-soft border-2 border-sage text-ink text-xs font-bold flex items-center justify-between">
          <span>✓ {msg}</span>
          <button onClick={() => setMsg('')} className="text-ink/60 hover:text-ink text-sm">✕</button>
        </div>
      )}

      {err && (
        <div className="p-3.5 rounded-xl bg-danger/10 border-2 border-danger text-danger text-xs font-bold flex items-center justify-between">
          <span>⚠️ {err}</span>
          <button onClick={() => setErr('')} className="text-danger/60 hover:text-danger text-sm">✕</button>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Profile Card */}
        <StampCard rotate={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading text-subheading font-bold text-ink">Vendor Identity</h3>
            <InfoChip color="sage">Active</InfoChip>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4 font-body">
            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage transition-colors text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Shop Type / Stall
              </label>
              <input
                type="text"
                value={shopType}
                onChange={(e) => setShopType(e.target.value)}
                placeholder="e.g. Kirana Store, Chai Stall"
                className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage transition-colors text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Registered Mobile (SMS Alerts)
              </label>
              <input
                type="text"
                disabled
                value={`+91 ${user?.phone || '—'}`}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/10 bg-ink/5 text-ink/60 text-sm font-mono cursor-not-allowed select-none"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Email Address (Email Reminders)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vendor@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage transition-colors text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Interface Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-1 focus:ring-sage transition-colors text-sm font-medium"
              >
                <option value="en">English (English)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <Button size="sm" type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save Profile'}
            </Button>
          </form>
        </StampCard>

        {/* Notifications & Preferences Card */}
        <div className="space-y-6">
          <StampCard rotate={false} className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-heading text-subheading font-bold text-ink">
                Payment Reminders
              </h3>
              <InfoChip color="mustard">Daily Cron Active</InfoChip>
            </div>
            <p className="text-xs text-ink/60 font-body mb-5">
              Automated notifications ensure you never miss an installment or hurt your credit score.
            </p>

            <div className="space-y-5 font-body">
              {/* Channel Toggles */}
              <div className="p-3.5 rounded-xl bg-ink/5 border border-ink/15 space-y-3">
                <span className="font-heading font-bold text-[11px] uppercase tracking-wider text-ink block">
                  Delivery Channels
                </span>

                {/* Email Toggle */}
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-ink block">Email Notifications</span>
                    <span className="text-[11px] text-ink/60">
                      HTML receipts and reminders to {email || 'your email'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailEnabled}
                    onChange={(e) => setEmailEnabled(e.target.checked)}
                    className="w-4 h-4 accent-sage cursor-pointer"
                  />
                </label>

                {/* SMS Toggle */}
                <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-ink/10">
                  <div>
                    <span className="text-xs font-bold text-ink block">SMS Text Alerts</span>
                    <span className="text-[11px] text-ink/60">
                      Instant text messages to +91 {user?.phone || 'registered number'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={smsEnabled}
                    onChange={(e) => setSmsEnabled(e.target.checked)}
                    className="w-4 h-4 accent-sage cursor-pointer"
                  />
                </label>
              </div>

              {/* Timing Options */}
              <div className="space-y-2">
                <span className="font-heading font-bold text-[11px] uppercase tracking-wider text-ink block">
                  Reminder Timing
                </span>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={timing3d}
                    onChange={(e) => setTiming3d(e.target.checked)}
                    className="w-4 h-4 accent-sage"
                  />
                  <span>3 Days before due date</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={timing1d}
                    onChange={(e) => setTiming1d(e.target.checked)}
                    className="w-4 h-4 accent-sage"
                  />
                  <span>1 Day before due date (urgent notice)</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={timing0d}
                    onChange={(e) => setTiming0d(e.target.checked)}
                    className="w-4 h-4 accent-sage"
                  />
                  <span>On due date (09:00 AM morning prompt)</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={timingOverdue}
                    onChange={(e) => setTimingOverdue(e.target.checked)}
                    className="w-4 h-4 accent-sage"
                  />
                  <span>Overdue warnings (immediate & daily until paid)</span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleSaveAlerts}
                  disabled={savingAlerts}
                >
                  {savingAlerts ? 'Saving…' : 'Save Alert Settings'}
                </Button>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleSendTestReminder}
                  disabled={sendingTest}
                >
                  {sendingTest ? 'Sending Test…' : 'Send Test Reminder'}
                </Button>
              </div>
            </div>
          </StampCard>

          <StampCard rotate={false} className="p-6">
            <h3 className="font-heading text-subheading font-bold text-ink mb-1">
              Account Security & Data
            </h3>
            <p className="text-xs text-ink/60 mb-3 font-body">
              Your session is authenticated via JSON Web Tokens and stored in your private local SQLite database.
            </p>
            <div className="flex flex-wrap gap-2">
              <InfoChip color="sage">● SQLite Local Storage</InfoChip>
              <InfoChip color="ink">● Encrypted Passwords</InfoChip>
            </div>
          </StampCard>
        </div>
      </div>
    </div>
  );
}
