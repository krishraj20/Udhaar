const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { queryOne, run } = require('../db');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

function createToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

// ── POST /api/auth/register ────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, phone, password, email, shop_type, language = 'en' } = req.body;

    // Validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }

    if (!phone || typeof phone !== 'string' || !phone.trim()) {
      return res.status(400).json({ error: 'Please provide a valid phone number.' });
    }

    const cleanPhone = phone.trim().replace(/[\s\-\(\)]/g, '');
    if (cleanPhone.length < 8 || cleanPhone.length > 15) {
      return res.status(400).json({ error: 'Phone number should be between 8 and 15 digits.' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email && typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // Check if phone already exists
    const existingPhone = queryOne('SELECT id FROM users WHERE phone = ?', [cleanPhone]);
    if (existingPhone) {
      return res.status(409).json({ error: 'This phone number is already registered. Please log in.' });
    }

    // Check if email already exists
    if (cleanEmail) {
      const existingEmail = queryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
      if (existingEmail) {
        return res.status(409).json({ error: 'This email is already in use by another account.' });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insert user
    const result = run(
      `INSERT INTO users (name, phone, email, password_hash, shop_type, language)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), cleanPhone, cleanEmail, passwordHash, shop_type ? shop_type.trim() : null, language || 'en']
    );

    const user = queryOne(
      'SELECT id, name, phone, email, shop_type, language, created_at FROM users WHERE id = ?',
      [result.lastInsertRowid]
    );

    const token = createToken(user.id);

    return res.status(201).json({
      message: 'Registration successful! Welcome to VendorLoan Tracker.',
      token,
      user,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Unable to complete registration. Please try again later.' });
  }
});

// ── POST /api/auth/login ───────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { identifier, phone, email, password } = req.body;
    const loginId = (identifier || phone || email || '').trim();

    if (!loginId) {
      return res.status(400).json({ error: 'Please enter your phone number or email.' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Please enter your password.' });
    }

    const cleanPhone = loginId.replace(/[\s\-\(\)]/g, '');
    const cleanEmail = loginId.toLowerCase();

    // Find by phone or email
    const userWithHash = queryOne(
      'SELECT id, name, phone, email, password_hash, shop_type, language, email_enabled, sms_enabled, reminder_timing, created_at FROM users WHERE phone = ? OR email = ?',
      [cleanPhone, cleanEmail]
    );

    if (!userWithHash) {
      return res.status(401).json({ error: 'Incorrect phone/email or password.' });
    }

    const match = await bcrypt.compare(password, userWithHash.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect phone/email or password.' });
    }

    const token = createToken(userWithHash.id);
    const { password_hash, ...user } = userWithHash;

    return res.json({
      message: 'Login successful!',
      token,
      user,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in. Please try again later.' });
  }
});

// ── GET /api/auth/me ───────────────────────────────────────────
router.get('/me', authMiddleware, (req, res) => {
  return res.json({ user: req.user });
});

// ── PUT /api/profile ───────────────────────────────────────────
router.put('/profile', authMiddleware, (req, res) => {
  try {
    const { name, shop_type, email, language } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Name cannot be empty.' });
    }

    const cleanEmail = email && typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null;
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // Check if new email conflicts with another user
    if (cleanEmail && cleanEmail !== req.user.email) {
      const existing = queryOne('SELECT id FROM users WHERE email = ? AND id != ?', [cleanEmail, req.user.id]);
      if (existing) {
        return res.status(409).json({ error: 'This email is already in use by another account.' });
      }
    }

    run(
      `UPDATE users
       SET name = ?, shop_type = ?, email = ?, language = ?
       WHERE id = ?`,
      [
        name.trim(),
        shop_type ? shop_type.trim() : null,
        cleanEmail,
        language || req.user.language || 'en',
        req.user.id,
      ]
    );

    const updatedUser = queryOne(
      'SELECT id, name, phone, email, shop_type, language, email_enabled, sms_enabled, reminder_timing, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    return res.json({
      message: 'Profile updated successfully!',
      user: updatedUser,
    });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Unable to update profile. Please try again.' });
  }
});

module.exports = router;

