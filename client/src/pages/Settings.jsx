import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

const PALETTE_OPTIONS = [
  { id: 'pastel', key: 'set_pal_pastel', sw: ['#a9d2f1', '#a7e1ca', '#f1e08f', '#f6b4a3'] },
  { id: 'mono', key: 'set_pal_mono', sw: ['#121212', '#ffffff', '#e2e2de', '#a6a6a1'] },
  { id: 'ocean', key: 'set_pal_ocean', sw: ['#173f5f', '#9fcbef', '#9fdce0', '#8fc6d6'] },
  { id: 'sage', key: 'set_pal_sage', sw: ['#234a3a', '#bfe0c4', '#ece2a8', '#e9c9a7'] },
];

export default function Settings() {
  const { user, token, updateProfile } = useAuth();
  const { theme, palette, setTheme, setPalette } = useTheme();
  const { language: appLang, setLanguage: setAppLanguage, t } = useLanguage();

  const [name, setName] = useState(user?.name || '');
  const [shopType, setShopType] = useState(user?.shop_type || '');
  const [email, setEmail] = useState(user?.email || '');
  const [language, setLanguage] = useState(user?.language || appLang || 'en');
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
      setLanguage(user.language || appLang || 'en');
    }
  }, [user, appLang]);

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

        const timingArray = (data.reminder_timing || '3,1,0').split(',').map((item) => item.trim());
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
      setAppLanguage(language);
      await updateProfile({
        name,
        shop_type: shopType,
        email: email.trim() || null,
        language,
      });
      setMsg(t('set_saved_msg'));
    } catch (error) {
      setErr(error.message || t('common_unable_connect'));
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
      if (!res.ok) throw new Error(data.error || t('common_unable_connect'));
      setMsg(data.message || t('set_saved_msg'));
    } catch (error) {
      setErr(error.message || t('common_unable_connect'));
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
      if (!res.ok) throw new Error(data.error || t('common_unable_connect'));
      setMsg(data.message);
    } catch (error) {
      setErr(error.message || t('common_unable_connect'));
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6 pb-8 animate-fade-in">
      <PageHeader
        title={t('settings_title')}
        subtitle={t('settings_subtitle')}
      />

      {msg && (
        <div className="p-3.5 rounded-lg bg-[var(--cb-up-soft)] border border-green/20 text-green text-sm font-medium flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-green/70 hover:text-green text-sm">
            ✕
          </button>
        </div>
      )}

      {err && (
        <div className="p-3.5 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium flex items-center justify-between">
          <span>{err}</span>
          <button onClick={() => setErr('')} className="text-red/70 hover:text-red text-sm">
            ✕
          </button>
        </div>
      )}

      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-section-title text-navy">{t('set_appearance')}</h3>
              <p className="text-xs text-muted mt-0.5">
                {t('set_appearance_sub')}
              </p>
            </div>
            <InfoChip color="indigo">{theme === 'dark' ? t('set_mode_dark') : t('set_mode_light')}</InfoChip>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--cb-line)]">
              <div>
                <span className="text-sm font-semibold text-navy block">{t('set_theme')}</span>
                <span className="text-xs text-muted">{t('set_theme_sub')}</span>
              </div>
              <div className="cb-well inline-flex rounded-lg border border-[var(--cb-line)] p-0.5" role="group" aria-label={t('set_theme')}>
                {[
                  { id: 'light', label: t('header_light_theme') },
                  { id: 'dark', label: t('header_dark_theme') },
                ].map((opt) => {
                  const on = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={on}
                      onClick={(e) => setTheme(opt.id, e.currentTarget)}
                      className={`h-8 px-4 rounded-md text-xs font-semibold transition-all ${
                        on
                          ? 'bg-[var(--cb-surface)] text-navy shadow-sm'
                          : 'text-muted hover:text-navy'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-sm font-semibold text-navy block">{t('set_palette')}</span>
                <span className="text-xs text-muted">{t('set_palette_sub')}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full sm:w-auto" role="radiogroup" aria-label={t('set_palette')}>
                {PALETTE_OPTIONS.map((p) => {
                  const on = palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPalette(p.id)}
                      className={`flex items-center gap-2 rounded-lg p-2 pr-3 text-[13px] font-semibold transition-all border ${
                        on
                          ? 'bg-[var(--cb-surface)] border-navy'
                          : 'bg-[var(--cb-surface-2)] border-[var(--cb-line)] hover:border-[var(--cb-line-2)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="grid h-6 w-6 shrink-0 grid-cols-2 overflow-hidden rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                      >
                        {p.sw.map((hex) => (
                          <i key={hex} style={{ background: hex }} />
                        ))}
                      </span>
                      <span className="text-navy">{t(p.key)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-section-title text-navy">{t('set_identity')}</h3>
              <InfoChip color="green">{t('status_active')}</InfoChip>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label={t('set_full_name')}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <Input
                label={t('set_shop_type')}
                type="text"
                value={shopType}
                onChange={(e) => setShopType(e.target.value)}
                placeholder={t('set_shop_placeholder')}
              />

              <Input
                label={t('set_reg_mobile_sms')}
                type="text"
                disabled
                value={`+91 ${user?.phone || '—'}`}
                className="bg-[var(--cb-surface-2)] text-muted cursor-not-allowed tabular-nums"
              />

              <Input
                label={t('set_email_reminders')}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vendor@example.com"
              />

              <div>
                <label htmlFor="settings-lang" className="block text-sm font-medium text-navy mb-1.5">
                  {t('profile_lang')}
                </label>
                <select
                  id="settings-lang"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setAppLanguage(e.target.value);
                  }}
                  className="cb-input h-10 px-3.5 text-sm"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <div className="pt-2">
                <Button size="md" type="submit" disabled={savingProfile}>
                  {savingProfile ? t('common_saving') : t('set_save_profile')}
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-6">
            <Card>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-section-title text-navy">{t('set_reminders')}</h3>
                <InfoChip color="indigo">{t('set_cron_active')}</InfoChip>
              </div>
              <p className="text-xs text-muted mb-5">
                {t('set_reminders_sub')}
              </p>

              <div className="space-y-5">
                <div className="p-4 rounded-lg border border-[var(--cb-line)] bg-[var(--cb-surface-2)] space-y-3">
                  <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                    {t('set_channels')}
                  </span>

                  <label className="flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="text-sm font-medium text-navy block">{t('set_email_notif')}</span>
                      <span className="text-xs text-muted">
                        {t('set_email_notif_sub', { email: email || t('set_your_email') })}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={emailEnabled}
                      onChange={(e) => setEmailEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[var(--cb-primary)] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-[var(--cb-line)]">
                    <div>
                      <span className="text-sm font-medium text-navy block">{t('set_sms_alerts')}</span>
                      <span className="text-xs text-muted">
                        {t('set_sms_alerts_sub', { phone: user?.phone || t('set_reg_number') })}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={smsEnabled}
                      onChange={(e) => setSmsEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[var(--cb-primary)] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <span className="font-semibold text-xs uppercase tracking-wider text-muted block">
                    {t('set_timing')}
                  </span>

                  {[
                    { checked: timing3d, set: setTiming3d, label: t('set_t_3d') },
                    { checked: timing1d, set: setTiming1d, label: t('set_t_1d') },
                    { checked: timing0d, set: setTiming0d, label: t('set_t_0d') },
                    { checked: timingOverdue, set: setTimingOverdue, label: t('set_t_over') },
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
                    {savingAlerts ? t('common_saving') : t('set_save_alerts')}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleSendTestReminder} disabled={sendingTest}>
                    {sendingTest ? t('set_sending_test') : t('set_send_test')}
                  </Button>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-section-title text-navy mb-1">{t('set_security')}</h3>
              <p className="text-xs text-muted mb-3 leading-relaxed">
                {t('set_security_sub')}
              </p>
              <div className="flex flex-wrap gap-2">
                <InfoChip color="green">{t('set_sqlite')}</InfoChip>
                <InfoChip color="muted">{t('set_encrypted')}</InfoChip>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
