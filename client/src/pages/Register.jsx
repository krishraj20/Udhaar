import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    shop_type: 'Kirana Store',
    language: 'en',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const shopTypes = [
    'Kirana / Grocery',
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
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!formData.phone.trim()) {
      setError('Please provide your mobile phone number.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-check.');
      return;
    }

    setLoading(true);
    try {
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
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 px-4">
      <div className="w-full max-w-lg">
        <StampCard className="!p-8 sm:!p-10 shadow-card">
          <div className="text-center mb-6">
            <InfoChip color="sage" className="mb-2">
              Free Vendor Registration
            </InfoChip>
            <PageHeader
              title="Create Account"
              subtitle="Start tracking micro-loans, installments, and daily sales."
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

          <form onSubmit={handleSubmit} className="space-y-4 font-body">
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Full Name <span className="text-danger">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Ramesh Kumar"
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              />
            </div>

            {/* Mobile Phone Number */}
            <div>
              <label htmlFor="phone" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Mobile Number <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-ink/50 select-none">
                  +91
                </span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="98765 43210"
                  className="w-full pl-14 pr-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
                />
              </div>
              <p className="mt-1 text-[11px] text-ink/50">
                Used for your secure login and instant loan alerts.
              </p>
            </div>

            {/* Shop / Business Type */}
            <div>
              <label htmlFor="shop_type" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Shop / Stall Type
              </label>
              <select
                id="shop_type"
                name="shop_type"
                value={formData.shop_type}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              >
                {shopTypes.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Email (Optional) */}
            <div>
              <label htmlFor="email" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Email Address <span className="text-ink/40 font-normal lowercase">(optional)</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="vendor@example.com"
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              />
            </div>

            {/* Preferred Language */}
            <div>
              <label htmlFor="language" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Preferred Language
              </label>
              <select
                id="language"
                name="language"
                value={formData.language}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              >
                <option value="en">English (English)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Password <span className="text-danger">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                className="w-full px-4 py-3 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                Confirm Password <span className="text-danger">*</span>
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your password"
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
                {loading ? 'Creating Account…' : 'Create Free Account →'}
              </Button>
            </div>
          </form>

          <div className="mt-8 pt-4 border-t border-ink/10 text-center">
            <p className="text-xs text-ink/60 font-body">
              Already have an account?{' '}
              <Link to="/login" className="font-heading font-bold text-ink underline hover:text-sage transition-colors">
                Sign in here
              </Link>
            </p>
          </div>
        </StampCard>
      </div>
    </div>
  );
}
