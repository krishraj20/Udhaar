const { queryAll, queryOne } = require('../db');
const { predictRisk } = require('../ai/predict');

const FEATURE_REASONS = {
  ratio: 'Your installments take a large share of your profit',
  late_count: 'You paid late on recent installments',
  avg_late_days: 'Your late payments took several days to clear',
  sales_trend: 'Your sales have been falling recently',
  sales_cv: 'Your daily sales go up and down a lot',
  active_loans: 'You have several loans running at once',
};

const FEATURE_LABELS = {
  ratio: 'Installments vs. weekly profit',
  late_count: 'Late payments (last 5 dues)',
  avg_late_days: 'Average days paid late',
  sales_trend: 'Recent 2-week profit trend',
  sales_cv: 'Day-to-day sales ups & downs',
  active_loans: 'Active loans running',
};

function getLocalDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function diffDaysStr(laterDateStr, earlierDateStr) {
  const later = new Date(`${laterDateStr}T00:00:00Z`);
  const earlier = new Date(`${earlierDateStr}T00:00:00Z`);
  return Math.round((later - earlier) / (1000 * 60 * 60 * 24));
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function round4(val) {
  return Math.round(val * 10000) / 10000;
}

/**
 * Classify risk percentage (0..100) into Low / Medium / High.
 * Low if below 30, Medium 30 to 60, High above 60.
 */
function classifyRiskLevel(percent) {
  if (percent < 30) return 'Low';
  if (percent <= 60) return 'Medium';
  return 'High';
}

function getRiskTip(level) {
  if (level === 'High') {
    return 'Try to reduce your installment or save a little each day';
  }
  if (level === 'Medium') {
    return 'Set aside a small amount from daily sales before other expenses';
  }
  return 'Keep logging your daily sales and paying installments on time';
}

/**
 * Build the 6 logistic regression features from a vendor's database records.
 *
 * @param {number} userId
 * @returns {{ ratio: number, late_count: number, avg_late_days: number, sales_trend: number, sales_cv: number, active_loans: number }}
 */
function buildFeatures(userId) {
  const todayStr = getLocalDateStr(0);
  const date28Start = getLocalDateStr(-27);
  const date14Start = getLocalDateStr(-13);
  const datePrev14End = getLocalDateStr(-14);
  const datePrev14Start = getLocalDateStr(-27);
  const date30Start = getLocalDateStr(-29);

  // 1. Loans & Schedule
  const loans = queryAll(`SELECT * FROM loans WHERE user_id = ?`, [userId]);
  const nonClosedLoans = loans.filter((l) => l.status !== 'closed');
  const activeLoansCount = nonClosedLoans.length;

  const scheduleItems = queryAll(
    `SELECT s.*, l.frequency, l.principal, l.tenure_count
     FROM repayment_schedule s
     JOIN loans l ON s.loan_id = l.id
     WHERE l.user_id = ?
     ORDER BY s.due_date ASC, s.installment_no ASC`,
    [userId]
  );

  const paymentsList = queryAll(
    `SELECT * FROM payments WHERE user_id = ? ORDER BY payment_date ASC, id ASC`,
    [userId]
  );

  // Weekly installment obligation across all active (non-closed) loans
  let totalWeeklyInstallment = 0;
  for (const loan of nonClosedLoans) {
    const loanSched = scheduleItems.filter((s) => s.loan_id === loan.id);
    const instAmt =
      loanSched.length > 0
        ? loanSched[0].amount_due
        : loan.principal / Math.max(loan.tenure_count || 1, 1);

    if (loan.frequency === 'daily') {
      totalWeeklyInstallment += instAmt * 7;
    } else if (loan.frequency === 'weekly') {
      totalWeeklyInstallment += instAmt;
    } else if (loan.frequency === 'monthly') {
      totalWeeklyInstallment += instAmt / 4.33;
    }
  }

  // 2. Sales data over last 30 days
  const sales30 = queryAll(
    `SELECT entry_date, sales_amount, expense_amount
     FROM sales
     WHERE user_id = ? AND entry_date >= ? AND entry_date <= ?
     ORDER BY entry_date ASC`,
    [userId, date30Start, todayStr]
  );

  const getProfit = (r) => (Number(r.sales_amount) || 0) - (Number(r.expense_amount) || 0);

  // Feature 1: ratio = weekly installment / avg weekly profit (last 28 days), clamped 0.05..1.2
  const sales28 = sales30.filter((r) => r.entry_date >= date28Start && r.entry_date <= todayStr);
  const totalProfit28 = sales28.reduce((sum, r) => sum + getProfit(r), 0);
  const avgDailyProfit28 = sales28.length > 0 ? totalProfit28 / sales28.length : 0;
  const avgWeeklyProfit28 = avgDailyProfit28 * 7;

  let rawRatio;
  if (totalWeeklyInstallment <= 0) {
    rawRatio = 0.05;
  } else if (avgWeeklyProfit28 <= 0) {
    rawRatio = 1.2;
  } else {
    rawRatio = totalWeeklyInstallment / avgWeeklyProfit28;
  }
  const ratio = round4(clamp(rawRatio, 0.05, 1.2));

  // Feature 2 & 3: late_count & avg_late_days among user's last 5 installments that were due
  // Replay payments per loan to know the exact settlement date even for fully paid installments
  const settledDateByInstId = new Map();
  const schedByLoan = new Map();
  for (const s of scheduleItems) {
    if (!schedByLoan.has(s.loan_id)) schedByLoan.set(s.loan_id, []);
    schedByLoan.get(s.loan_id).push(s);
  }
  const payByLoan = new Map();
  for (const p of paymentsList) {
    if (!payByLoan.has(p.loan_id)) payByLoan.set(p.loan_id, []);
    payByLoan.get(p.loan_id).push(p);
  }

  for (const [loanId, insts] of schedByLoan.entries()) {
    const sortedInsts = [...insts].sort((a, b) => a.installment_no - b.installment_no);
    const lPayments = payByLoan.get(loanId) || [];
    let pIdx = 0;
    let pRemaining = lPayments.length > 0 ? Number(lPayments[0].amount) || 0 : 0;

    for (const inst of sortedInsts) {
      let needed = Math.round((Number(inst.amount_due) || 0) * 100) / 100;
      let lastPayDate = null;

      while (needed > 0.01 && pIdx < lPayments.length) {
        if (pRemaining <= 0) {
          pIdx++;
          if (pIdx < lPayments.length) {
            pRemaining = Number(lPayments[pIdx].amount) || 0;
          }
          continue;
        }
        const applyAmt = Math.min(needed, pRemaining);
        needed -= applyAmt;
        pRemaining -= applyAmt;
        lastPayDate = lPayments[pIdx].payment_date;
      }

      if (needed <= 0.01 && lastPayDate) {
        settledDateByInstId.set(inst.id, lastPayDate);
      }
    }
  }

  const dueInstallments = scheduleItems
    .filter((s) => s.due_date <= todayStr)
    .sort((a, b) => {
      if (a.due_date !== b.due_date) return a.due_date < b.due_date ? 1 : -1;
      return b.installment_no - a.installment_no;
    });

  const last5Due = dueInstallments.slice(0, 5);
  const lateDaysArr = [];

  for (const inst of last5Due) {
    let daysLate = 0;
    const isPaid = inst.status === 'paid' || (inst.amount_paid || 0) >= inst.amount_due - 0.01;

    if (isPaid) {
      const settledDate = settledDateByInstId.get(inst.id);
      if (settledDate && settledDate > inst.due_date) {
        daysLate = Math.max(1, diffDaysStr(settledDate, inst.due_date));
      } else if ((inst.late_days || 0) > 0) {
        daysLate = inst.late_days;
      }
    } else {
      if (inst.due_date < todayStr) {
        daysLate = Math.max(1, inst.late_days || 0, diffDaysStr(todayStr, inst.due_date));
      } else if ((inst.late_days || 0) > 0) {
        daysLate = inst.late_days;
      }
    }

    if (daysLate > 0) {
      lateDaysArr.push(daysLate);
    }
  }

  const late_count = lateDaysArr.length;
  const avg_late_days =
    late_count > 0
      ? round4(lateDaysArr.reduce((sum, d) => sum + d, 0) / late_count)
      : 0;

  // Feature 4: sales_trend = (avg profit last 14d - avg profit prev 14d) / avg profit prev 14d, clamped -0.8..0.8
  const last14Rows = sales30.filter((r) => r.entry_date >= date14Start && r.entry_date <= todayStr);
  const prev14Rows = sales30.filter((r) => r.entry_date >= datePrev14Start && r.entry_date <= datePrev14End);

  const avgLast14 =
    last14Rows.length > 0
      ? last14Rows.reduce((sum, r) => sum + getProfit(r), 0) / last14Rows.length
      : 0;
  const avgPrev14 =
    prev14Rows.length > 0
      ? prev14Rows.reduce((sum, r) => sum + getProfit(r), 0) / prev14Rows.length
      : 0;

  let sales_trend = 0;
  if (prev14Rows.length > 0 && avgPrev14 !== 0) {
    sales_trend = round4(clamp((avgLast14 - avgPrev14) / Math.abs(avgPrev14), -0.8, 0.8));
  }

  // Feature 5: sales_cv = std / mean of daily sales over last 30 days, clamped 0.05..1
  let sales_cv = 0.05;
  if (sales30.length > 0) {
    const salesVals = sales30.map((r) => Number(r.sales_amount) || 0);
    const mean = salesVals.reduce((sum, v) => sum + v, 0) / salesVals.length;
    if (mean > 0) {
      const variance = salesVals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / salesVals.length;
      const std = Math.sqrt(variance);
      sales_cv = round4(clamp(std / mean, 0.05, 1));
    }
  }

  return {
    ratio,
    late_count,
    avg_late_days,
    sales_trend,
    sales_cv,
    active_loans: activeLoansCount,
  };
}

/**
 * Evaluate missed-payment risk from a feature vector (pure helper for unit tests & service).
 */
function evaluateRiskFeatures(features) {
  const { probability, parts } = predictRisk(features);
  const percent = Math.min(100, Math.max(0, Math.round(probability * 100)));
  const level = classifyRiskLevel(percent);

  const reasons = parts
    .filter((p) => p.contribution > 0.15)
    .slice(0, 2)
    .map((p) => FEATURE_REASONS[p.name])
    .filter(Boolean);

  return {
    status: 'ok',
    percent,
    probability,
    level,
    reasons,
    tip: getRiskTip(level),
    features,
    parts: parts.map((p) => ({
      name: p.name,
      label: FEATURE_LABELS[p.name] || p.name,
      reason: FEATURE_REASONS[p.name] || '',
      value: features[p.name],
      contribution: Math.round(p.contribution * 1000) / 1000,
    })),
  };
}

/**
 * Generate full missed-payment risk report for a logged-in vendor.
 * Returns { status: 'not_enough_data' } if fewer than 14 days of sales entries exist.
 *
 * @param {number} userId
 */
function riskReport(userId) {
  const countRow = queryOne(`SELECT COUNT(*) AS cnt FROM sales WHERE user_id = ?`, [userId]);
  const totalSalesEntries = countRow ? Number(countRow.cnt) : 0;

  if (totalSalesEntries < 14) {
    return { status: 'not_enough_data' };
  }

  const features = buildFeatures(userId);
  return evaluateRiskFeatures(features);
}

module.exports = {
  buildFeatures,
  riskReport,
  evaluateRiskFeatures,
  classifyRiskLevel,
  FEATURE_REASONS,
  FEATURE_LABELS,
};
