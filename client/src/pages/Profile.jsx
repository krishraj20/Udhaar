import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import StampCard from '../components/StampCard';
import Button from '../components/Button';
import InfoChip from '../components/InfoChip';

export default function Profile() {
  const { user, updateProfile } = useAuth();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    shop_type: user?.shop_type || 'Kirana / Grocery',
    email: user?.email || '',
    language: user?.language || 'en',
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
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

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        shop_type: user.shop_type || 'Kirana / Grocery',
        email: user.email || '',
        language: user.language || 'en',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (success) setSuccess('');
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    if (!formData.name.trim()) {
      setError('Please provide your vendor name.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: formData.name.trim(),
        shop_type: formData.shop_type,
        email: formData.email.trim() || null,
        language: formData.language,
      });
      setSuccess('Profile details saved successfully!');
    } catch (err) {
      setError(err.message || 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-6">
      <PageHeader
        title="Vendor Profile"
        subtitle="Manage your business identity, contact information, and display preferences."
      />

      <div className="grid gap-6 sm:grid-cols-3">
        {/* Profile Card / Summary */}
        <div className="sm:col-span-1">
          <StampCard className="text-center !p-6 flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-sage-soft border-2 border-ink flex items-center justify-center font-heading text-2xl font-black text-ink mb-3 shadow-sticker">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'VN'}
            </div>
            <h3 className="font-heading text-base font-bold text-ink mb-1">
              {user?.name}
            </h3>
            <p className="text-xs text-ink/60 font-body mb-3">
              {user?.shop_type || 'Micro Vendor'}
            </p>

            <div className="w-full pt-3 border-t border-ink/10 flex flex-col gap-2 text-left text-xs">
              <div>
                <span className="text-ink/40 block text-[10px] uppercase font-bold">Registered Phone</span>
                <span className="font-mono font-semibold text-ink">
                  +91 {user?.phone || '—'}
                </span>
              </div>
              <div>
                <span className="text-ink/40 block text-[10px] uppercase font-bold">Account Created</span>
                <span className="text-ink/70">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-ink/10 w-full flex justify-center">
              <InfoChip color="sage">● Verified Vendor</InfoChip>
            </div>
          </StampCard>
        </div>

        {/* Profile Edit Form */}
        <div className="sm:col-span-2">
          <StampCard className="!p-6 sm:!p-8">
            <h3 className="font-heading text-lg font-bold text-ink mb-4 pb-2 border-b border-ink/10">
              Edit Business Information
            </h3>

            {success && (
              <div
                className="mb-5 p-3 rounded-xl bg-sage-soft border border-sage text-ink text-sm font-semibold flex items-center gap-2"
                role="status"
              >
                <span>✓</span>
                <span>{success}</span>
              </div>
            )}

            {error && (
              <div
                className="mb-5 p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-semibold flex items-center gap-2"
                role="alert"
              >
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 font-body">
              {/* Full Name */}
              <div>
                <label htmlFor="name" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Vendor Name <span className="text-danger">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
                />
              </div>

              {/* Shop / Business Type */}
              <div>
                <label htmlFor="shop_type" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Shop / Business Type
                </label>
                <select
                  id="shop_type"
                  name="shop_type"
                  value={formData.shop_type}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
                >
                  {shopTypes.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Registered Phone (Read Only) */}
              <div>
                <label htmlFor="phone-ro" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Registered Mobile Phone <span className="text-ink/40 font-normal lowercase">(cannot be changed)</span>
                </label>
                <input
                  id="phone-ro"
                  type="text"
                  readOnly
                  disabled
                  value={`+91 ${user?.phone || ''}`}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/10 bg-ink/5 text-ink/60 text-sm font-mono cursor-not-allowed select-none"
                />
              </div>

              {/* Email Address */}
              <div>
                <label htmlFor="email" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Email Address <span className="text-ink/40 font-normal lowercase">(for report receipts)</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@store.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink placeholder:text-ink/30 focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
                />
              </div>

              {/* Preferred Language */}
              <div>
                <label htmlFor="language" className="block text-xs font-heading font-bold uppercase tracking-wider mb-1 text-ink">
                  Interface Language
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/20 bg-bg text-ink focus:border-sage focus:ring-2 focus:ring-sage/20 text-sm font-medium transition-all"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end">
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving Changes…' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </StampCard>
        </div>
      </div>
    </div>
  );
}

