import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = t('auth_err_id');
    }
    if (!password) {
      nextErrors.password = t('auth_err_pw');
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || t('common_unable_connect'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10 animate-fade-in">
      <div className="w-full max-w-md">
        <Card className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <InfoChip color="indigo" className="mb-3">{t('auth_login_badge')}</InfoChip>
            <h1 className="text-page-title text-navy">{t('auth_login_title')}</h1>
            <p className="text-sm text-muted mt-1">
              {t('auth_login_sub')}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-[var(--cb-down-soft)] border border-red/25 text-red text-sm font-medium" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label={t('auth_identifier')}
              id="identifier"
              type="text"
              size="lg"
              required
              autoComplete="username"
              error={fieldErrors.identifier}
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: '' }));
                if (error) setError('');
              }}
              placeholder={t('auth_identifier_ph')}
            />

            <Input
              label={t('auth_password')}
              id="password"
              type="password"
              size="lg"
              required
              autoComplete="current-password"
              error={fieldErrors.password}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                if (error) setError('');
              }}
              placeholder="••••••••"
            />

            <div className="pt-2">
              <Button variant="primary" size="lg" type="submit" disabled={loading} className="w-full">
                {loading ? t('auth_signing_in') : t('nav_login')}
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-border text-center">
            <p className="text-xs text-muted">
              {t('auth_new_user')}{' '}
              <Link to="/register" className="font-semibold text-indigo hover:text-indigo-hover transition-colors">
                {t('auth_get_started_free')}
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
