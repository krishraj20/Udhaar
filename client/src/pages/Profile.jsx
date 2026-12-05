import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import Input from '../components/Input';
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
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
      setSuccess('Profile details saved successfully.');
    } catch (err) {
      setError(err.message || 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-8 animate-fade-in">
      <PageHeader
        title="Vendor Profile"
        subtitle="Manage your business identity, contact information, and display preferences."
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <Card className="text-center flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-indigo-tint border border-indigo/20 flex items-center justify-center text-2xl font-semibold text-indigo mb-3">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'VN'}
            </div>
            <h3 className="text-section-title text-navy mb-0.5">{user?.name}</h3>
            <p className="text-xs text-muted mb-4">{user?.shop_type || 'Micro Vendor'}</p>

            <div className="w-full pt-4 border-t border-border flex flex-col gap-3 text-left text-xs">
              <div>
                <span className="text-muted block mb-0.5">Registered Phone</span>
                <span className="font-semibold text-navy tabular-nums">+91 {user?.phone || '—'}</span>
              </div>
              <div>
                <span className="text-muted block mb-0.5">Account Created</span>
                <span className="text-navy">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border w-full flex justify-center">
              <InfoChip color="green">Verified Vendor</InfoChip>
            </div>
          </Card>
        </div>

        <div className="sm:col-span-2">
          <Card>
            <h3 className="text-section-title text-navy mb-5 pb-3 border-b border-border">
              Edit Business Information
            </h3>

            {success && (
              <div className="mb-4 p-3 rounded-btn bg-green/10 border border-green/20 text-green text-sm font-medium" role="status">
                {success}
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-btn bg-red/8 border border-red/20 text-red text-sm font-medium" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Vendor Name"
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
              />

              <div>
                <label htmlFor="shop_type" className="block text-sm font-medium text-navy mb-1.5">
                  Shop / Business Type
                </label>
                <select
                  id="shop_type"
                  name="shop_type"
                  value={formData.shop_type}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
                >
                  {shopTypes.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Registered Mobile Phone"
                id="phone-ro"
                type="text"
                readOnly
                disabled
                value={`+91 ${user?.phone || ''}`}
                hint="Mobile number cannot be changed"
                className="bg-surface text-muted cursor-not-allowed tabular-nums"
              />

              <Input
                label="Email Address"
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@store.com"
                hint="Used for report receipts and email alerts"
              />

              <div>
                <label htmlFor="language" className="block text-sm font-medium text-navy mb-1.5">
                  Interface Language
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-btn border border-border bg-white text-navy text-sm hover:border-navy/30 focus:border-indigo focus:outline-none"
                >
                  <option value="en">English (English)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end">
                <Button variant="primary" size="md" type="submit" disabled={saving}>
                  {saving ? 'Saving Changes…' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
