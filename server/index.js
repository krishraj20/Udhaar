require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDB, getDB } = require('./db');
const authRoutes = require('./routes/auth');
const loanRoutes = require('./routes/loans');
const paymentRoutes = require('./routes/payments');
const salesRoutes = require('./routes/sales');
const dashboardRoutes = require('./routes/dashboard');
const insightsRoutes = require('./routes/insights');
const notificationRoutes = require('./routes/notifications');
const reportsRoutes = require('./routes/reports');
const aiRoutes = require('./routes/ai');
const { startCronScheduler } = require('./utils/reminderService');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(express.json());

// Rate Limiting on authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again after 15 minutes.' },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ── Auth & Profile Routes ──────────────────────────────────────
app.use('/api/auth', authRoutes);
// Direct alias for PUT /api/profile
const { authMiddleware } = require('./middleware/auth');
app.put('/api/profile', (req, res, next) => {
  // Delegate directly to auth router's profile handler
  req.url = '/profile';
  authRoutes(req, res, next);
});

// ── Loans, Payments, Sales, Dashboard, Insights & Notifications ──
app.use('/api/loans', loanRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/ai', aiRoutes);

// ── Health Check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  try {
    const db = getDB();
    const [tableNamesRes] = db.exec(
      `SELECT name FROM sqlite_master WHERE type='table' AND SUBSTR(name, 1, 1) != '_' AND name NOT LIKE 'sqlite_%' ORDER BY name`
    );
    const tables = tableNamesRes ? tableNamesRes.values.map((v) => v[0]) : [];
    const tableCount = tables.length;

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      db: {
        connected: true,
        tables: tableCount,
        tablesList: tables,
      },
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ── Start Server (after DB init) ──────────────────────────────
async function start() {
  console.log('Database initializing…');
  await initDB();
  console.log('Database ready.\n');

  // Start automated reminder daily cron
  startCronScheduler();

  app.listen(PORT, () => {
    console.log(`🚀 VendorLoan server running → http://localhost:${PORT}`);
    console.log(`   Health check → http://localhost:${PORT}/api/health\n`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
