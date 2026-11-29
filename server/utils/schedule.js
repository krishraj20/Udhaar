/**
 * Calculate due dates based on start date, frequency, and installment number.
 */
function calculateDueDate(startDateStr, frequency, installmentNo) {
  if (frequency === 'daily') {
    const d = new Date(startDateStr + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + installmentNo);
    return d.toISOString().split('T')[0];
  }

  if (frequency === 'weekly') {
    const d = new Date(startDateStr + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + installmentNo * 7);
    return d.toISOString().split('T')[0];
  }

  if (frequency === 'monthly') {
    const parts = startDateStr.split('-').map(Number);
    const startYear = parts[0];
    const startMonthIndex = parts[1] - 1; // 0-based
    const startDay = parts[2];

    const targetMonthIndex = startMonthIndex + installmentNo;
    const targetYear = startYear + Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;

    // Get max days in target month
    const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    const targetDay = Math.min(startDay, daysInTargetMonth);

    const mm = String(targetMonth + 1).padStart(2, '0');
    const dd = String(targetDay).padStart(2, '0');
    return `${targetYear}-${mm}-${dd}`;
  }

  throw new Error(`Unsupported frequency: ${frequency}`);
}

/**
 * Generate an automatic repayment schedule for a loan.
 * Supports:
 * - Flat and Reducing balance interest
 * - Daily, Weekly, and Monthly frequencies
 * - Accurate date progressions and penny-rounding balancing
 *
 * @param {Object} loan
 * @param {number} loan.principal
 * @param {number} loan.interest_rate - Annual percentage (e.g. 12 for 12%)
 * @param {'flat'|'reducing'} loan.interest_type
 * @param {string} loan.start_date - 'YYYY-MM-DD'
 * @param {number} loan.tenure_count - Number of installments
 * @param {'daily'|'weekly'|'monthly'} loan.frequency
 */
function generateSchedule(loan) {
  const principal = parseFloat(loan.principal);
  const annualRate = parseFloat(loan.interest_rate) || 0;
  const interestType = (loan.interest_type || 'flat').toLowerCase();
  const startDate = loan.start_date;
  const tenureCount = parseInt(loan.tenure_count, 10);
  const frequency = (loan.frequency || 'monthly').toLowerCase();

  if (!principal || principal <= 0) {
    throw new Error('Principal must be greater than 0.');
  }

  if (tenureCount <= 0) {
    throw new Error('Tenure count must be at least 1.');
  }

  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    throw new Error('Start date must be in YYYY-MM-DD format.');
  }

  // Periods per year
  const periodsPerYearMap = {
    daily: 365,
    weekly: 52,
    monthly: 12,
  };

  const N = periodsPerYearMap[frequency] || 12;
  const periodRate = (annualRate / 100) / N;
  const totalYears = tenureCount / N;

  const schedule = [];
  let totalInterest = 0;

  if (interestType === 'flat') {
    // Total flat interest over tenure
    const calcTotalInterest = principal * (annualRate / 100) * totalYears;
    totalInterest = Math.round(calcTotalInterest * 100) / 100;

    const basePrincipalPart = Math.floor((principal / tenureCount) * 100) / 100;
    const baseInterestPart = Math.floor((totalInterest / tenureCount) * 100) / 100;

    let cumulativePrincipal = 0;
    let cumulativeInterest = 0;

    for (let i = 1; i <= tenureCount; i++) {
      const isLast = i === tenureCount;
      const principalPart = isLast
        ? Math.round((principal - cumulativePrincipal) * 100) / 100
        : basePrincipalPart;
      const interestPart = isLast
        ? Math.round((totalInterest - cumulativeInterest) * 100) / 100
        : baseInterestPart;

      cumulativePrincipal += principalPart;
      cumulativeInterest += interestPart;

      const amountDue = Math.round((principalPart + interestPart) * 100) / 100;
      const dueDate = calculateDueDate(startDate, frequency, i);

      schedule.push({
        installment_no: i,
        due_date: dueDate,
        amount_due: amountDue,
        principal_part: principalPart,
        interest_part: interestPart,
        amount_paid: 0,
        status: 'pending',
      });
    }
  } else if (interestType === 'reducing') {
    // Reducing Balance (Standard EMI)
    let emi = 0;
    if (periodRate > 0) {
      const compound = Math.pow(1 + periodRate, tenureCount);
      emi = principal * (periodRate * compound) / (compound - 1);
    } else {
      emi = principal / tenureCount;
    }

    let remainingPrincipal = principal;
    let cumulativeInterest = 0;

    for (let i = 1; i <= tenureCount; i++) {
      const isLast = i === tenureCount;
      let interestPart = Math.round(remainingPrincipal * periodRate * 100) / 100;
      let principalPart = 0;

      if (isLast) {
        principalPart = Math.round(remainingPrincipal * 100) / 100;
      } else {
        principalPart = Math.round((emi - interestPart) * 100) / 100;
        // Don't let principal part overshoot
        if (principalPart > remainingPrincipal) {
          principalPart = Math.round(remainingPrincipal * 100) / 100;
        }
      }

      cumulativeInterest += interestPart;
      remainingPrincipal = Math.max(0, Math.round((remainingPrincipal - principalPart) * 100) / 100);

      const amountDue = Math.round((principalPart + interestPart) * 100) / 100;
      const dueDate = calculateDueDate(startDate, frequency, i);

      schedule.push({
        installment_no: i,
        due_date: dueDate,
        amount_due: amountDue,
        principal_part: principalPart,
        interest_part: interestPart,
        amount_paid: 0,
        status: 'pending',
      });
    }

    totalInterest = Math.round(cumulativeInterest * 100) / 100;
  } else {
    throw new Error(`Unsupported interest type: ${interestType}`);
  }

  const totalPayable = schedule.reduce((sum, item) => sum + item.amount_due, 0);

  return {
    schedule,
    totals: {
      principal: Math.round(principal * 100) / 100,
      total_interest: totalInterest,
      total_payable: Math.round(totalPayable * 100) / 100,
      installment_amount: schedule[0]?.amount_due || 0,
      start_date: startDate,
      end_date: schedule[schedule.length - 1]?.due_date || startDate,
      tenure_count: tenureCount,
      frequency,
      interest_type: interestType,
    },
  };
}

module.exports = { generateSchedule, calculateDueDate };

