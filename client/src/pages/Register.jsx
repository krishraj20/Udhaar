import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    shop_type: 'Kirana / Grocery',
    language: 'en',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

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
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: '' }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = 'Enter your full name or shop owner name.';
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = 'Enter your 10-digit mobile number.';
    } else if (formData.phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Enter a valid mobile number (at least 10 digits).';
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = 'Enter a valid email address or leave blank.';
    }
    if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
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
    <div className="flex-1 flex flex-col items-center justify-center py-4 sm:py-8 animate-fade-in">
      <div className="w-full max-w-lg">
        <Card className="p-6 sm:p-8 bg-white">
          <div className="text-center mb-6">
            <InfoChip color="indigo" className="mb-3">Free Vendor Account</InfoChip>
            <h1 className="text-page-title text-navy">Get started</h1>
            <p className="text-sm text-muted mt-1">
              Set up your micro-loan ledger and daily cashbook in under two minutes.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-btn bg-red/8 border border-red/25 text-red text-sm font-medium" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full Name"
              id="name"
              name="name"
              type="text"
              size="lg"
              required
              autoComplete="name"
              error={fieldErrors.name}
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Ramesh Kumar"
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-navy">
                Mobile Number <span className="text-red ml-0.5">*</span>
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
                  className={`w-full pl-14 pr-4 py-2.5 rounded-btn border bg-white text-[15px] text-navy tabular-nums placeholder:text-muted/60 focus:outline-none transition-colors duration-150 ${
                    fieldErrors.phone
                      ? 'border-red focus:border-red focus:ring-1 focus:ring-red/30'
                      : 'border-border hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30'
                  }`}
                />
              </div>
              {fieldErrors.phone ? (
                <p className="text-xs text-red">{fieldErrors.phone}</p>
              ) : (
                <p className="text-xs text-muted">Used for login and upcoming installment alerts.</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="shop_type" className="text-sm font-medium text-navy">
                  Shop / Stall Type
                </label>
                <select
                  id="shop_type"
                  name="shop_type"
                  value={formData.shop_type}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-btn border border-border bg-white text-navy text-[15px] hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none transition-colors duration-150"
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
                  Preferred Language
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-btn border border-border bg-white text-navy text-[15px] hover:border-navy/30 focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none transition-colors duration-150"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            <Input
              label="Email Address (optional)"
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
                label="Password"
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
                placeholder="At least 6 characters"
              />
              <Input
                label="Confirm Password"
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                size="lg"
                required
                autoComplete="new-password"
                error={fieldErrors.confirmPassword}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
              />
            </div>

            <div className="pt-2">
              <Button variant="primary" size="lg" type="submit" disabled={loading} className="w-full">
                {loading ? 'Creating account…' : 'Create free account'}
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-border text-center">
            <p className="text-xs text-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo hover:text-indigo-hover transition-colors">
                Login here
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
