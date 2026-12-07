import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { language: appLang, setLanguage: setAppLanguage, t } = useLanguage();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    shop_type: user?.shop_type || 'Kirana / Grocery',
    email: user?.email || '',
    language: user?.language || appLang || 'en',
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const shopTypes = [
    'Kirana / Grocery',
    'Chai & Snack Stall',
    'Tea Stall & Snack Corner',
    'Vegetable / Fruit Cart',
    'Clothing & Tailor',
    'Street Food Vendor',
    'Electronics & Mobile Repair',
    'Flower Stall',
    'Handicrafts / Artisan',
    'Other Small Business',
  ];

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        shop_type: user.shop_type || 'Kirana / Grocery',
        email: user.email || '',
        language: user.language || appLang || 'en',
      });
    }
  }, [user, appLang]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'language') {
      setAppLanguage(value);
    }
    if (success) setSuccess('');
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    if (!formData.name.trim()) {
      setError(t('profile_err_name'));
      return;
    }

    setSaving(true);
    try {
      setAppLanguage(formData.language);
      await updateProfile({
        name: formData.name.trim(),
        shop_type: formData.shop_type,
        email: formData.email.trim() || null,
        language: formData.language,
      });
      setSuccess(t('profile_saved'));
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
    } finally {
      setSaving(false);
    }
  };

  const shopOptions = shopTypes.includes(formData.shop_type)
    ? shopTypes
    : [formData.shop_type, ...shopTypes];

  return (
    <div className="max-w-4xl mx-auto pb-8 animate-fade-in">
      <PageHeader
        title={t('profile_title')}
        subtitle={t('profile_sub')}
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <Card className="text-center flex flex-col items-center">
            <div className="cb-av w-20 h-20 text-2xl mb-3">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'VN'}
            </div>
            <h3 className="text-section-title text-navy mb-0.5">{user?.name}</h3>
            <p className="text-xs text-muted mb-4">{user?.shop_type || t('header_vendor_fallback')}</p>

            <div className="w-full pt-4 border-t border-border flex flex-col gap-3 text-left text-xs">
              <div>
                <span className="text-muted block mb-0.5">{t('profile_reg_phone')}</span>
                <span className="font-semibold text-navy tabular-nums">+91 {user?.phone || '—'}</span>
              </div>
              <div>
                <span className="text-muted block mb-0.5">{t('profile_created')}</span>
                <span className="text-navy">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : t('status_active')}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border w-full flex justify-center">
              <InfoChip color="green">{t('profile_verified')}</InfoChip>
            </div>
          </Card>
        </div>

        <div className="sm:col-span-2">
          <Card>
            <h3 className="text-section-title text-navy mb-5 pb-3 border-b border-border">
              {t('profile_edit_info')}
            </h3>

            {success && (
              <div className="mb-4 p-3 rounded-lg bg-[var(--cb-up-soft)] border border-green/20 text-green text-sm font-medium" role="status">
                {success}
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-[var(--cb-down-soft)] border border-red/20 text-red text-sm font-medium" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={t('profile_vendor_name')}
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
              />

              <div>
                <label htmlFor="shop_type" className="block text-sm font-medium text-navy mb-1.5">
                  {t('profile_shop_type')}
                </label>
                <select
                  id="shop_type"
                  name="shop_type"
                  value={formData.shop_type}
                  onChange={handleChange}
                  className="cb-input h-10 px-3.5 text-sm"
                >
                  {shopOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label={t('profile_reg_mobile')}
                id="phone-ro"
                type="text"
                readOnly
                disabled
                value={`+91 ${user?.phone || ''}`}
                hint={t('profile_mobile_hint')}
                className="opacity-60 cursor-not-allowed tabular-nums"
              />

              <Input
                label={t('profile_email')}
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@store.com"
                hint={t('profile_email_hint')}
              />

              <div>
                <label htmlFor="language" className="block text-sm font-medium text-navy mb-1.5">
                  {t('profile_lang')}
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="cb-input h-10 px-3.5 text-sm"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end">
                <Button variant="primary" size="md" type="submit" disabled={saving}>
                  {saving ? t('profile_saving') : t('profile_save')}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
