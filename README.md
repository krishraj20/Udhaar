/# 🏷️ VendorLoan Tracker

> **A tactile, transparent micro-loan and daily cashbook tracking platform designed specifically for street stalls, daily markets, and small enterprise vendors.**

---

## 🌟 Overview

Small vendors, tea stalls, and micro-business owners often juggle multiple small loans from banks, microfinance institutions (MFIs), self-help groups (SHGs), and local moneylenders while managing volatile cash flows.

**VendorLoan Tracker** brings clarity, dignity, and calm to vendor bookkeeping. It eliminates debt traps by providing:
- **Exact loan repayment schedules** for both flat and reducing balance calculations.
- **Waterfall payment tracking** that automatically credits the oldest due installments first.
- **Daily sales & expense ledger** with consecutive day streaks.
- **Affordability ratings & Repayment Scores (0–100)** to build financial creditworthiness.
- **Automated payment reminders** via Email and SMS before due dates.
- **Official verifiable reports (PDF & Excel)** including a branded *Income and Repayment Proof* document.
- **Bilingual interface** in English and Hindi (हिन्दी) using simple, street-friendly wording.

---

## 🎨 Design System & Aesthetic Rules

VendorLoan Tracker is crafted with an earthy, physical, print-inspired aesthetic honoring ledger books, stamps, and receipts:

| Token | Hex Code | Purpose | Rule |
|---|---|---|---|
| **Background** | `#F7F5EF` | Primary page backdrop | Fixed 12% opacity topographic contour SVG pattern |
| **Primary Sage** | `#9CAF88` | Active tabs, accents, soft fills | Never use white text on sage; always use `#26301F` (ink) text |
| **Sage Soft** | `#E4EBDB` | Hover states, pill backgrounds | High contrast with ink text |
| **Ink** | `#26301F` | All typography, borders, shadows | High legibility WCAG AA compliant |
| **Danger** | `#B5533C` | Overdue debts, errors, losses | Terracotta alert badge & button highlights |
| **Mustard** | `#E3B448` | Watch-status indicators, stars | Controlled accent highlights |

### Key UI Components
- **Sticker Buttons**: `rounded-full`, 2px solid ink border, hard `4px 4px 0 ink` drop shadow with physical press translation.
- **Stamp Ticket Cards**: Scalloped/perforated radial edges with thin inner borders and soft depth.
- **Rubber Stamp Badges**: Double-bordered `-8°` angled stamp badges (`PAID`, `PENDING`, `OVERDUE`, `CLOSED`).
- **Floating Pill Navbar**: Centered floating pill with active sage highlight and collapsible mobile drawer.

---

## 🚀 Key Features

```
                      ┌────────────────────────────────────────┐
                      │        VENDORLOAN TRACKER CORE         │
                      └──────────────────┬─────────────────────┘
                                         │
        ┌───────────────────┬────────────┴───────────┬────────────────────┐
        ▼                   ▼                        ▼                    ▼
┌──────────────┐    ┌──────────────┐         ┌──────────────┐     ┌──────────────┐
│  Micro-Loans │    │ Daily Sales  │         │Smart Insights│     │   Reports    │
│  & Schedule  │    │  & Cashbook  │         │& Credit Score│     │ & Proof PDFs │
└───────┬──────┘    └──────┬───────┘         └──────┬───────┘     └──────┬───────┘
        │                  │                        │                    │
        └──────────────────┼────────────────────────┴────────────────────┘
                           ▼
        ┌────────────────────────────────────────┐
        │  Multi-Channel Reminders (SMS & Email) │
        │  + Real-time Recharts Command Center   │
        └────────────────────────────────────────┘
```

### 1. Loan Management & Amortization Scheduler
- Supports **Daily**, **Weekly**, and **Monthly** tenures.
- Precise calculations for **Flat Interest** and **Reducing Balance (EMI)**.
- Live real-time schedule preview before saving.
- Month-end calendar clamping prevents 31st spilling over into non-existent dates.

### 2. Waterfall Repayment Tracking & Overdue Engine
- Applies repayment amounts to the oldest pending or overdue installment first.
- Tracks partial installment payments and remaining balances.
- Automatic **Overdue Detection** calculates accurate `late_days`.
- Deleting or editing a payment safely unrolls schedules and restores exact balances.
- High-tactile animated **"PAID" Rubber Stamp Toast** confirms every logged payment.

### 3. Daily Cashbook & Consecutive Streaks
- Mobile-first quick entry: date, gross sales, expenses, category, and notes.
- Instant calculation of daily net profit (ink for gains, terracotta for loss days).
- **Streak Counter Pill**: Tracks consecutive days recorded to encourage discipline.
- Timeframe summary chips for Today, This Week, and This Month.

### 4. Command Center Dashboard
- **Next Due Banner**: Immediate visibility on upcoming payment obligations.
- **Critical Overdue Alert Card**: Highlighted in terracotta with a one-click "Pay Now" sticker button.
- **Interactive Recharts**:
  - 30-Day Sales vs. Expenses vs. Profit area chart.
  - Repaid vs. Remaining debt donut chart.
  - 6-Month monthly repayment bar chart.
- Upcoming 7-day payment list & recent activity feed.

### 5. Smart Financial Insights
- **Affordability Meter**: Weekly debt burden vs. 30-day average profit (`Safe <30%`, `Watch 30–50%`, `Risky >50%`).
- **Repayment Score (0–100)**: 5-factor credit rating (On-time rate, average delay, loan completion, recording consistency, account age).
- **What-If Planner Slider**: "If I earn ₹X more daily, when will I be debt-free?"
- **Early Repayment Calculator**: Calculate interest saved and days shaved by prepaying.

### 6. Automated Reminders (SMS & Email)
- Daily `node-cron` scheduler checks for installments due in 3 days, 1 day, today, or overdue.
- **SMS Integration**: Pluggable provider with instant local Mock mode or production Twilio.
- **Branded Email**: Off-white & sage HTML templates via Nodemailer.
- Bell notification dropdown in the top navbar with unread counts.

### 7. Official Proof Reports & Multi-Language
- **Loan Statement**: PDF & Excel download per loan.
- **Sales & Profit Report**: Date-filtered statement in PDF & Excel.
- **Income & Repayment Proof PDF**: Designed for banks, SHGs, and landlords to demonstrate creditworthiness.
- **Localization**: English and Hindi (`EN | हिं`) support powered by `react-i18next`.

### 8. Security & UX Polish
- **Security**: Express Helmet HTTP headers, auth rate limiters (100 reqs / 15 mins), strict user-scoped queries, bcrypt salted hashes, JWT sessions.
- **Tactile UX**: Stamp-card loading skeletons, custom `ConfirmModal` for all deletions, `EmptyState` views, and a stamped 404 "Unregistered Ticket" page.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Recharts, Lucide Icons, react-i18next, KaTeX.
- **Backend**: Node.js, Express, Helmet, express-rate-limit, Nodemailer, node-cron.
- **Database**: SQLite via `sql.js` (WebAssembly with disk persistence to `./server/data/vendorloan.db`).
- **Document Generation**: PDFKit (branded PDF reports) and ExcelJS (styled spreadsheets).
- **Testing**: Node.js test runner with zero-dependency assertions (`assert`).

---

## 💻 Getting Started

### Prerequisites
- Node.js 18+ installed on your system.

> 💡 **Windows PowerShell Tip:**
> If Windows blocks scripts with a `PSSecurityException`, either run:
> ```powershell
> npm.cmd run dev
> ```
> or allow script execution for your user account:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---

### Installation & Setup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <repo-url>
   cd "Community project"
   npm install
   npm run install:all
   ```

2. **Configure Environment Variables:**
   - Server: copy `server/.env.example` to `server/.env`
   - Client: copy `client/.env.example` to `client/.env` (optional in local dev)

---

## 🎯 Seeding Demo Data (For Presentations)

To populate the database with a complete demo vendor and realistic financial history, run:

```bash
npm run seed
# or: cd server && npm run seed
```

### Demo Account Credentials
- **Phone Number:** `9876543210`
- **Password:** `Password123!`
- **Vendor Name:** Ramesh Kumar (Tea Stall & Snack Corner)

**What gets seeded:**
- **3 Active Loans**:
  1. *State Bank Micro Credit* (₹30,000, 11% reducing, monthly, partially paid).
  2. *Pragati Mahila SHG Fund* (₹15,000, 8% flat, weekly, partially paid).
  3. *Shree Ganesh Finance* (₹10,000, 14% flat, daily, with 1 past-due overdue installment to trigger the critical dashboard alert).
- **60 Consecutive Days of Sales & Expenses** (unbroken 60-day streak with realistic weekend revenue spikes).
- **30+ Completed Payments** with automatic waterfall amortization.
- **Automated Notifications** in email, SMS, and in-app logs.

---

## 🏃 Running in Development

Start both backend and frontend together with one command:
```bash
npm run dev
```

Or run them in separate terminals:
```bash
# Terminal 1 - Backend Server (Port 3001)
npm run server

# Terminal 2 - Frontend Client (Port 5173)
npm run client
```

### Application URLs
- **Web App:** [http://localhost:5173](http://localhost:5173)
- **API Health Check:** [http://localhost:3001/api/health](http://localhost:3001/api/health)
- **Design Tokens Preview:** [http://localhost:5173/design-preview](http://localhost:5173/design-preview)

---

## 🧪 Running Automated Tests

VendorLoan Tracker includes a complete test suite covering unit math and end-to-end integration:

```bash
npm test
# or: cd server && npm test
```

### Test Coverage (46+ Passing Tests):
1. `tests/schedule.test.js`: Flat, reducing, daily, weekly, monthly, zero-interest, and calendar month-end clamping.
2. `tests/repayments.test.js`: Waterfall payment allocation, overdue detection with late days, partial payments, and delete recalculations.
3. `tests/sales.test.js`: Consecutive daily streak algorithms and upsert handling.
4. `tests/dashboard.test.js`: Financial aggregates and recent activities.
5. `tests/insights.test.js`: Affordability bands, 5-factor repayment scoring, early repayment savings, and projection dates.
6. `tests/notifications.test.js`: Mock SMS delivery, branded HTML email generator, and duplicate reminder prevention.
7. `tests/reports.test.js`: PDFKit binary signatures and ExcelJS XLSX spreadsheet generation.
8. `tests/api.test.js`: Full lifecycle integration tests for register, login, loan creation, schedule retrieval, waterfall payments, and deletion.

---

## 🚢 Deployment Guide

### Frontend (Vercel or Netlify)
The frontend is pre-configured with SPA route rewrites:
- **Vercel**: `client/vercel.json` rewrites all routes to `/index.html`. Deploy by connecting the `/client` directory to Vercel.
- **Netlify**: `client/netlify.toml` handles build command (`npm run build`), publish directory (`dist`), and SPA redirects (`/* -> /index.html 200`).

### Backend (Render or Railway)
- **Render**: Pre-configured `server/render.yaml` creates a Node web service running `npm install` and `node index.js`.
- **Railway / Heroku**: Pre-configured `server/Procfile` defines `web: node index.js`.
- Ensure environment variables from `server/.env.example` are added in the hosting provider's dashboard.

---

## 📄 License

ISC License. Built for community micro-vendors and self-help entrepreneurs.
