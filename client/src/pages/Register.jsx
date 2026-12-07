import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Register() {
  const { register } = useAuth();
  const { language: appLang, setLanguage: setAppLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    shop_type: 'Kirana / Grocery',
    language: appLang || 'en',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const shopTypes = [
    'Kirana / Grocery',
    'Tea Stall & Snack Corner',
    'Chai & Snack Stall',
    'Vegetable / Fruit Cart',
    'Clothing & Tailor',
    'Street Food Vendor',
    'Electronics & Mobile Repair',
    'Flower Stall',
    'Handicrafts / Artisan',
    'Other Small Business',
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'language') {
      setAppLanguage(value);
    }
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: '' }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = t('profile_err_name');
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = t('auth_mobile_number');
    } else if (formData.phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = t('auth_mobile_number');
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = t('profile_email');
    }
    if (formData.password.length < 6) {
      nextErrors.password = t('auth_pw_ph');
    }
    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = t('auth_confirm_pw');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      setAppLanguage(formData.language);
      await register({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        shop_type: formData.shop_type,
        language: formData.language,
        password: formData.password,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-4 sm:py-8 animate-fade-in">
      <div className="w-full max-w-lg">
        <Card className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <InfoChip color="indigo" className="mb-3">{t('auth_reg_badge')}</InfoChip>
            <h1 className="text-page-title text-navy">{t('auth_reg_title')}</h1>
            <p className="text-sm text-muted mt-1">
              {t('auth_reg_sub')}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-[var(--cb-down-soft)] border border-red/25 text-red text-sm font-medium" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label={t('set_full_name')}
              id="name"
              name="name"
              type="text"
              size="lg"
              required
              autoComplete="name"
              error={fieldErrors.name}
              value={formData.name}
              onChange={handleChange}
              placeholder="Ramesh Kumar"
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-navy">
                {t('auth_mobile_number')} <span className="text-red ml-0.5">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-medium text-muted select-none">
                  +91
                </span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel-national"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="98765 43210"
                  className={`cb-input w-full pl-14 pr-4 h-11 text-[15px] tabular-nums ${
                    fieldErrors.phone ? '!shadow-[inset_0_0_0_1.5px_var(--cb-down)]' : ''
                  }`}
                />
              </div>
              {fieldErrors.phone ? (
                <p className="text-xs text-red">{fieldErrors.phone}</p>
              ) : (
                <p className="text-xs text-muted">{t('auth_mobile_hint')}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="shop_type" className="text-sm font-medium text-navy">
                  {t('auth_shop_stall')}
                </label>
                <select
                  id="shop_type"
                  name="shop_type"
                  value={formData.shop_type}
                  onChange={handleChange}
                  className="cb-input w-full h-11 px-4 text-[15px]"
                >
                  {shopTypes.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="language" className="text-sm font-medium text-navy">
                  {t('auth_pref_lang')}
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="cb-input w-full h-11 px-4 text-[15px]"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            <Input
              label={t('auth_email_opt')}
              id="email"
              name="email"
              type="email"
              size="lg"
              autoComplete="email"
              error={fieldErrors.email}
              value={formData.email}
              onChange={handleChange}
              placeholder="vendor@example.com"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('auth_password')}
                id="password"
                name="password"
                type="password"
                size="lg"
                required
                minLength={6}
                autoComplete="new-password"
                error={fieldErrors.password}
                value={formData.password}
                onChange={handleChange}
                placeholder={t('auth_pw_ph')}
              />
              <Input
                label={t('auth_confirm_pw')}
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                size="lg"
                required
                autoComplete="new-password"
                error={fieldErrors.confirmPassword}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder={t('auth_confirm_ph')}
              />
            </div>

            <div className="pt-2">
              <Button variant="primary" size="lg" type="submit" disabled={loading} className="w-full">
                {loading ? t('auth_creating') : t('auth_create_account')}
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-border text-center">
            <p className="text-xs text-muted">
              {t('auth_already_account')}{' '}
              <Link to="/login" className="font-semibold text-indigo hover:text-indigo-hover transition-colors">
                {t('auth_login_here')}
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
