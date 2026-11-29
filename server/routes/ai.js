const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { checkAndUpdateOverdue } = require('../utils/payments');
const { riskReport } = require('../services/risk');

const router = express.Router();
router.use(authMiddleware);

// ── GET /api/ai/risk ───────────────────────────────────────────
// Returns Missed-Payment Risk prediction report for the logged-in vendor.
router.get('/risk', (req, res) => {
  try {
    checkAndUpdateOverdue();
    const report = riskReport(req.user.id);
    return res.json(report);
  } catch (err) {
    console.error('Error generating AI risk report:', err);
    return res.status(500).json({ error: 'Failed to generate missed-payment risk analysis.' });
  }
});

module.exports = router;
