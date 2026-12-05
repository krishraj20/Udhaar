import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Settings() {
  const { user, token, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [shopType, setShopType] = useState(user?.shop_type || '');
  const [email, setEmail] = useState(user?.email || '');
  const [language, setLanguage] = useState(user?.language || 'en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [timing3d, setTiming3d] = useState(true);
  const [timing1d, setTiming1d] = useState(true);
  const [timing0d, setTiming0d] = useState(true);
  const [timingOverdue, setTimingOverdue] = useState(true);

  const [savingAlerts, setSavingAlerts] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setShopType(user.shop_type || '');
      setEmail(user.email || '');
      setLanguage(user.language || 'en');
    }
  }, [user]);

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
      setMsg('Vendor profile preferences updated successfully.');
    } catch (error) {
      setErr(error.message || 'Failed to update preferences.');
    } finally {
      setSavingProfile(false);
    }
  };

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
      if (!res.ok) throw new Error(data.error || 'Failed to save alert settings.');
      setMsg(data.message || 'Notification alert settings saved.');
    } catch (error) {
      setErr(error.message || 'Unable to update notification settings.');
    } finally {
      setSavingAlerts(false);
    }
  };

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
      if (!res.ok) throw new Error(data.error || 'Failed to send test reminder.');
      setMsg(data.message);
    } catch (error) {
      setErr(error.message || 'Unable to send test reminder.');
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title="Settings"
        subtitle="Manage your vendor identity, automated payment reminders, and preferences."
      />

      {msg && (
        <div className="p-3.5 rounded-btn bg-green/10 border border-green/20 text-green text-sm font-medium flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-green/70 hover:text-green text-sm">
            ✕
          </button>
        </div>
      )}

      {err && (
        <div className="p-3.5 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium flex items-center justify-between">
          <span>{err}</span>
          <button onClick={() => setErr('')} className="text-red/70 hover:text-red text-sm">
            ✕
          </button>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-section-title text-navy">Vendor Identity</h3>
            <InfoChip color="green">Active</InfoChip>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              label="Shop Type / Stall"
              type="text"
              value={shopType}
              onChange={(e) => setShopType(e.target.value)}
              placeholder="e.g. Kirana Store, Chai Stall"
            />

            <Input
              label="Registered Mobile (SMS Alerts)"
              type="text"
              disabled
              value={`+91 ${user?.phone || '—'}`}
              className="bg-surface text-muted cursor-not-allowed tabular-nums"
            />

            <Input
              label="Email Address (Email Reminders)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vendor@example.com"
            />

            <div>
              <label htmlFor="settings-lang" className="block text-sm font-medium text-navy mb-1.5">
                Interface Language
              </label>
              <select
                id="settings-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
              >
                <option value="en">English (English)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <div className="pt-2">
              <Button size="md" type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-section-title text-navy">Payment Reminders</h3>
              <InfoChip color="indigo">Daily Cron Active</InfoChip>
            </div>
            <p className="text-xs text-muted mb-5">
              Automated alerts help ensure you never miss an installment or hurt your repayment score.
            </p>

            <div className="space-y-5">
              <div className="p-4 rounded-card bg-surface border border-border space-y-3">
                <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                  Delivery Channels
                </span>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="text-sm font-medium text-navy block">Email Notifications</span>
                    <span className="text-xs text-muted">
                      HTML receipts and reminders to {email || 'your email'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailEnabled}
                    onChange={(e) => setEmailEnabled(e.target.checked)}
                    className="w-4 h-4 accent-indigo cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-border">
                  <div>
                    <span className="text-sm font-medium text-navy block">SMS Text Alerts</span>
                    <span className="text-xs text-muted">
                      Instant text messages to +91 {user?.phone || 'registered number'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={smsEnabled}
                    onChange={(e) => setSmsEnabled(e.target.checked)}
                    className="w-4 h-4 accent-indigo cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-2.5">
                <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                  Reminder Timing
                </span>

                {[
                  { checked: timing3d, set: setTiming3d, label: '3 Days before due date' },
                  { checked: timing1d, set: setTiming1d, label: '1 Day before due date (urgent notice)' },
                  { checked: timing0d, set: setTiming0d, label: 'On due date (09:00 AM prompt)' },
                  { checked: timingOverdue, set: setTimingOverdue, label: 'Overdue warnings (daily until paid)' },
                ].map((opt, idx) => (
                  <label key={idx} className="flex items-center gap-2.5 cursor-pointer text-sm text-navy">
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="w-4 h-4 accent-indigo"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <Button size="sm" variant="primary" onClick={handleSaveAlerts} disabled={savingAlerts}>
                  {savingAlerts ? 'Saving…' : 'Save Alert Settings'}
                </Button>
                <Button size="sm" variant="secondary" onClick={handleSendTestReminder} disabled={sendingTest}>
                  {sendingTest ? 'Sending Test…' : 'Send Test Reminder'}
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-section-title text-navy mb-1">Account Security & Data</h3>
            <p className="text-xs text-muted mb-3 leading-relaxed">
              Your session is authenticated via JSON Web Tokens and stored in your private local SQLite database.
            </p>
            <div className="flex flex-wrap gap-2">
              <InfoChip color="green">SQLite Local Storage</InfoChip>
              <InfoChip color="muted">Encrypted Passwords</InfoChip>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
