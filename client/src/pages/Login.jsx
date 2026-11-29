import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Destination after login
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your mobile phone number or email.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Incorrect login details. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4">
      <div className="w-full max-w-md">
        <StampCard className="!p-8 sm:!p-10 shadow-card">
          <div className="text-center mb-6">
            <InfoChip color="ink" className="mb-2">
              Vendor Portal
            </InfoChip>
            <PageHeader
              title="Sign In"
              subtitle="Access your loan records, repayments, and daily cashbook."
              className="!mb-4 text-center"
            />
          </div>

          {error && (
            <div
              className="mb-6 p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-medium flex items-start gap-2.5"
              role="alert"
            >
              <span className="shrink-0 font-bold">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 font-body">
            <div>
              <label htmlFor="identifier" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Mobile Number or Email
              </label>
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. 9876543210 or name@shop.com"
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-xs font-heading font-bold uppercase tracking-wider text-ink">
                  Password
                </label>
                <span className="text-[11px] text-ink/50 hover:text-ink cursor-pointer">
                  Forgot?
                </span>
              </div>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              />
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="lg"
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? 'Signing In…' : 'Sign In →'}
              </Button>
            </div>
          </form>

          <div className="mt-8 pt-4 border-t border-ink/10 text-center">
            <p className="text-xs text-ink/60 font-body">
              New to VendorLoan Tracker?{' '}
              <Link to="/register" className="font-heading font-bold text-ink underline hover:text-sage transition-colors">
                Create a free account
              </Link>
            </p>
          </div>
        </StampCard>
      </div>
    </div>
  );
}
