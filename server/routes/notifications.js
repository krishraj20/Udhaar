const express = require('express');
const { queryAll, queryOne, run } = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { getSMSProvider } = require('../utils/smsProvider');
const { sendEmail, renderEmailHTML } = require('../utils/emailProvider');

const router = express.Router();
router.use(authMiddleware);

// ── GET /api/notifications ─────────────────────────────────────
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;

    const notifications = queryAll(
      `SELECT n.*, l.lender_name
       FROM notifications n
       LEFT JOIN loans l ON n.loan_id = l.id
       WHERE n.user_id = ?
       ORDER BY n.sent_at DESC, n.id DESC
       LIMIT 40`,
      [userId]
    );

    const unreadCountRow = queryOne(
      `SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    const unreadCount = unreadCountRow ? unreadCountRow.unread_count : 0;

    return res.json({
      notifications,
      unread_count: unreadCount,
    });
  } catch (err) {
    console.error('Failed to fetch notifications:', err);
    return res.status(500).json({ error: 'Failed to retrieve notifications.' });
  }
});

// ── PUT /api/notifications/:id/read ────────────────────────────
router.put('/:id/read', (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = Number(req.params.id);

    const notif = queryOne(
      `SELECT * FROM notifications WHERE id = ? AND user_id = ?`,
      [notificationId, userId]
    );

    if (!notif) {
      return res.status(404).json({ error: 'Notification not found.' });
    }

    run(`UPDATE notifications SET is_read = 1 WHERE id = ?`, [notificationId]);

    return res.json({ success: true, id: notificationId, is_read: 1 });
  } catch (err) {
    console.error('Failed to mark notification read:', err);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
});

// ── PUT /api/notifications/read-all ────────────────────────────
router.put('/read-all', (req, res) => {
  try {
    const userId = req.user.id;
    run(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`, [userId]);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    console.error('Failed to mark all notifications read:', err);
    return res.status(500).json({ error: 'Failed to update notifications.' });
  }
});

// ── GET /api/notifications/settings ────────────────────────────
router.get('/settings', (req, res) => {
  try {
    const userId = req.user.id;
    const user = queryOne(
      `SELECT email_enabled, sms_enabled, reminder_timing, email, phone FROM users WHERE id = ?`,
      [userId]
    );

    return res.json({
      email_enabled: user ? !!user.email_enabled : true,
      sms_enabled: user ? !!user.sms_enabled : true,
      reminder_timing: user?.reminder_timing || '3,1,0',
      email: user?.email || '',
      phone: user?.phone || '',
    });
  } catch (err) {
    console.error('Failed to get notification settings:', err);
    return res.status(500).json({ error: 'Failed to fetch settings.' });
  }
});

// ── PUT /api/notifications/settings ────────────────────────────
router.put('/settings', (req, res) => {
  try {
    const userId = req.user.id;
    const { email_enabled, sms_enabled, reminder_timing } = req.body;

    const emailVal = email_enabled ? 1 : 0;
    const smsVal = sms_enabled ? 1 : 0;
    const timingVal = typeof reminder_timing === 'string' ? reminder_timing.trim() : '3,1,0';

    run(
      `UPDATE users
       SET email_enabled = ?, sms_enabled = ?, reminder_timing = ?
       WHERE id = ?`,
      [emailVal, smsVal, timingVal, userId]
    );

    return res.json({
      success: true,
      email_enabled: !!emailVal,
      sms_enabled: !!smsVal,
      reminder_timing: timingVal,
      message: 'Notification preferences saved successfully.',
    });
  } catch (err) {
    console.error('Failed to update notification settings:', err);
    return res.status(500).json({ error: 'Failed to update notification settings.' });
  }
});

// ── POST /api/notifications/test ───────────────────────────────
router.post('/test', async (req, res) => {
  try {
    const userId = req.user.id;
    const user = queryOne(`SELECT * FROM users WHERE id = ?`, [userId]);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const testMessage = `Hello ${user.name}! This is a test reminder from VendorLoan Tracker. Your notification channels are active and working properly.`;
    const channelsDelivered = [];
    const channelLabels = [];
    const failedChannels = [];

    // 1. In-App Notification
    run(
      `INSERT INTO notifications (user_id, channel, type, message, status)
       VALUES (?, 'in-app', 'test', ?, 'sent')`,
      [userId, testMessage]
    );
    channelsDelivered.push('in-app');
    channelLabels.push('in-app');

    // 2. SMS if enabled
    let smsMode = null;
    if (user.sms_enabled !== 0 && user.phone) {
      const smsProvider = getSMSProvider();
      const smsResult = await smsProvider.sendSMS({
        to: user.phone,
        message: `[VendorLoan Test] ${testMessage}`,
      });
      smsMode = smsResult.provider;

      run(
        `INSERT INTO notifications (user_id, channel, type, message, status)
         VALUES (?, 'sms', 'test', ?, ?)`,
        [userId, testMessage, smsResult.success ? 'sent' : 'failed']
      );

      if (smsResult.success) {
        channelsDelivered.push('sms');
        channelLabels.push(
          smsResult.provider === 'mock' ? 'sms (mock console only)' : 'sms'
        );
      } else {
        failedChannels.push(`sms (${smsResult.error || 'delivery failed'})`);
      }
    }

    // 3. Email if enabled and email provided
    if (user.email_enabled !== 0 && user.email) {
      const html = renderEmailHTML({
        vendorName: user.name,
        title: 'VendorLoan Tracker — Test Notification',
        message: 'This is a test notification confirming your email alerts are connected and functioning.',
        amountDue: 1250,
        dueDate: new Date().toISOString().split('T')[0],
        lenderName: 'Demo Micro Credit',
        isOverdue: false,
      });

      const emailResult = await sendEmail({
        to: user.email,
        subject: 'VendorLoan Tracker — Test Notification',
        html,
        text: testMessage,
      });

      run(
        `INSERT INTO notifications (user_id, channel, type, message, status)
         VALUES (?, 'email', 'test', ?, ?)`,
        [userId, testMessage, emailResult.success ? 'sent' : 'failed']
      );

      if (emailResult.success) {
        channelsDelivered.push('email');
        channelLabels.push(
          emailResult.provider === 'mock' ? 'email (mock console only)' : 'email'
        );
      } else {
        failedChannels.push(`email (${emailResult.error || 'SMTP delivery failed'})`);
      }
    }

    const summaryParts = [`Test reminder dispatched via: ${channelLabels.join(', ')}`];
    if (failedChannels.length > 0) {
      summaryParts.push(`Failed: ${failedChannels.join(', ')}`);
    }

    return res.json({
      success: true,
      message: summaryParts.join('. '),
      channels: channelsDelivered,
      failed_channels: failedChannels,
      sms_mode: smsMode,
    });
  } catch (err) {
    console.error('Failed to send test notification:', err);
    return res.status(500).json({ error: 'Failed to send test notification.' });
  }
});

module.exports = router;

