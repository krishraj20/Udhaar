/**
 * VendorLoan Tracker - Smart Insights Engine
 * Plain-language financial intelligence for small street and stall vendors.
 * Zero banking jargon.
 */

function getLocalTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * 1. Calculate Affordability
 * (total weekly installment) / (average weekly profit over last 30 days)
 * Safe: < 30%, Watch: 30% - 50%, Risky: > 50%
 */
function calculateAffordability(loans, scheduleItems, salesRows) {
  const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');

  if (activeLoans.length === 0) {
    return {
      ratio: 0,
      weekly_installment: 0,
      weekly_profit: 0,
      level: 'safe',
      level_label: 'Safe',
      has_loans: false,
      message: 'You currently have no active loans. Your loan load is 0% of your profit.',
    };
  }

  // Calculate equivalent weekly installment obligation
  let totalWeeklyInstallment = 0;
  for (const loan of activeLoans) {
    // Find representative installment amount from schedule
    const loanSchedule = scheduleItems.filter((s) => s.loan_id === loan.id);
    const avgInstallment =
      loanSchedule.length > 0
        ? loanSchedule[0].amount_due
        : loan.principal / Math.max(loan.tenure_count, 1);

    if (loan.frequency === 'daily') {
      totalWeeklyInstallment += avgInstallment * 7;
    } else if (loan.frequency === 'weekly') {
      totalWeeklyInstallment += avgInstallment;
    } else if (loan.frequency === 'monthly') {
      totalWeeklyInstallment += (avgInstallment * 12) / 52;
    }
  }

  totalWeeklyInstallment = Math.round(totalWeeklyInstallment);

  // Calculate average weekly profit over the last 30 days
  const totalProfit30 = salesRows.reduce(
    (sum, r) => sum + ((r.sales_amount || 0) - (r.expense_amount || 0)),
    0
  );

  const daysRecorded = salesRows.length;
  // If user has entries, extrapolate based on 30 calendar days
  const avgDailyProfit = Math.max(0, totalProfit30 / 30);
  const avgWeeklyProfit = Math.round(avgDailyProfit * 7);

  if (daysRecorded === 0 || avgWeeklyProfit <= 0) {
    return {
      ratio: 100,
      weekly_installment: totalWeeklyInstallment,
      weekly_profit: 0,
      level: 'risky',
      level_label: 'Needs Sales Log',
      has_loans: true,
      message:
        'Log your daily sales to calculate your profit. Right now, we cannot verify if ₹' +
        totalWeeklyInstallment.toLocaleString('en-IN') +
        '/week is affordable.',
    };
  }

  const rawRatio = (totalWeeklyInstallment / avgWeeklyProfit) * 100;
  const ratio = Math.round(rawRatio);

  let level = 'safe';
  let levelLabel = 'Safe';
  let message = '';

  if (ratio < 30) {
    level = 'safe';
    levelLabel = 'Safe (Under 30%)';
    message = `Your weekly installments take ${ratio}% of your profit. You are in a safe, healthy zone.`;
  } else if (ratio <= 50) {
    level = 'watch';
    levelLabel = 'Watch (30% - 50%)';
    message = `Your weekly installments take ${ratio}% of your profit. Be careful and avoid taking on new loans.`;
  } else {
    level = 'risky';
    levelLabel = 'Risky (Over 50%)';
    message = `Your weekly installments take ${ratio}% of your profit. More than half your profit goes to loan payments!`;
  }

  return {
    ratio,
    weekly_installment: totalWeeklyInstallment,
    weekly_profit: avgWeeklyProfit,
    level,
    level_label: levelLabel,
    has_loans: true,
    message,
  };
}

/**
 * 2. Calculate Repayment Score (0 - 100)
 * 40% On-time payment rate
 * 20% Average delay (lower is better)
 * 20% Completed vs defaulted/overdue loans
 * 10% Sales-recording consistency
 * 10% Account age
 */
function calculateRepaymentScore(user, loans, scheduleItems, salesRows, paymentsList) {
  const todayStr = getLocalTodayStr();

  // 1. On-time payment rate (40 pts)
  // An installment is evaluated if its due_date <= today OR it has been paid
  const matureInstallments = scheduleItems.filter(
    (s) => s.due_date <= todayStr || s.status === 'paid'
  );

  let onTimeScore = 40;
  let onTimePercentage = 100;

  if (matureInstallments.length > 0) {
    const onTimeCount = matureInstallments.filter(
      (s) => s.status === 'paid' && (!s.late_days || s.late_days === 0)
    ).length;
    onTimePercentage = Math.round((onTimeCount / matureInstallments.length) * 100);
    onTimeScore = Math.round((onTimePercentage / 100) * 40);
  }

  // 2. Average delay (20 pts - lower is better)
  const delayedItems = scheduleItems.filter((s) => s.late_days > 0);
  let avgDelayDays = 0;
  let delayScore = 20;

  if (delayedItems.length > 0) {
    const totalDelay = delayedItems.reduce((sum, s) => sum + s.late_days, 0);
    avgDelayDays = Math.round(totalDelay / delayedItems.length);

    if (avgDelayDays === 0) delayScore = 20;
    else if (avgDelayDays <= 2) delayScore = 16;
    else if (avgDelayDays <= 5) delayScore = 12;
    else if (avgDelayDays <= 10) delayScore = 8;
    else if (avgDelayDays <= 20) delayScore = 4;
    else delayScore = 0;
  }

  // 3. Completed vs defaulted/overdue loans (20 pts)
  let loanHealthScore = 20;
  const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');
  const closedLoans = loans.filter((l) => l.status === 'closed');
  const overdueLoans = loans.filter((l) => l.status === 'overdue');

  if (loans.length > 0) {
    if (overdueLoans.length > 0) {
      const overdueRatio = overdueLoans.length / loans.length;
      loanHealthScore = Math.max(0, Math.round(20 * (1 - overdueRatio)));
    } else if (closedLoans.length > 0) {
      loanHealthScore = 20;
    }
  }

  // 4. Sales-recording consistency (10 pts)
  // Number of days recorded in the last 30 days
  const recordedDaysCount = salesRows.length;
  let consistencyScore = 0;
  if (recordedDaysCount >= 24) consistencyScore = 10;
  else if (recordedDaysCount >= 18) consistencyScore = 8;
  else if (recordedDaysCount >= 10) consistencyScore = 6;
  else if (recordedDaysCount >= 5) consistencyScore = 4;
  else if (recordedDaysCount >= 1) consistencyScore = 2;
  else consistencyScore = 0;

  // 5. Account age (10 pts)
  const userCreatedAt = user?.created_at ? new Date(user.created_at) : new Date();
  const accountAgeDays = Math.max(
    1,
    Math.floor((new Date() - userCreatedAt) / (1000 * 60 * 60 * 24))
  );

  let accountAgeScore = 4;
  if (accountAgeDays >= 90) accountAgeScore = 10;
  else if (accountAgeDays >= 30) accountAgeScore = 8;
  else if (accountAgeDays >= 14) accountAgeScore = 6;
  else accountAgeScore = 4;

  const totalScore = Math.min(
    100,
    Math.max(0, onTimeScore + delayScore + loanHealthScore + consistencyScore + accountAgeScore)
  );

  let label = 'Good';
  if (totalScore >= 80) label = 'Excellent';
  else if (totalScore >= 65) label = 'Good';
  else if (totalScore >= 50) label = 'Fair';
  else label = 'Risky';

  // Actionable tips to improve
  const tips = [];
  if (overdueLoans.length > 0) {
    tips.push('Clear your overdue installments immediately to recover up to 20 delay & health points.');
  }
  if (onTimePercentage < 90) {
    tips.push('Pay your upcoming dues 1 day before due date to boost your on-time score.');
  }
  if (recordedDaysCount < 20) {
    tips.push(
      `Record your daily sales every day (you logged ${recordedDaysCount}/30 days) to earn up to 10 consistency points.`
    );
  }
  if (loans.length === 0) {
    tips.push('Adding a loan and making your first on-time payment will establish your vendor credit history.');
  }
  if (tips.length === 0) {
    tips.push('Outstanding work! Keep maintaining your daily sales record and on-time payments.');
  }

  return {
    score: totalScore,
    label,
    breakdown: {
      on_time_rate: {
        score: onTimeScore,
        max: 40,
        percentage: onTimePercentage,
        description: `${onTimePercentage}% of installments paid on time`,
      },
      average_delay: {
        score: delayScore,
        max: 20,
        avg_days: avgDelayDays,
        description: avgDelayDays === 0 ? 'No late payment history' : `Average delay: ${avgDelayDays} day(s)`,
      },
      loan_health: {
        score: loanHealthScore,
        max: 20,
        active: activeLoans.length,
        closed: closedLoans.length,
        overdue: overdueLoans.length,
        description:
          overdueLoans.length > 0
            ? `${overdueLoans.length} loan(s) currently overdue`
            : `${closedLoans.length} closed loans, all active loans healthy`,
      },
      sales_consistency: {
        score: consistencyScore,
        max: 10,
        days_logged: recordedDaysCount,
        description: `${recordedDaysCount} of last 30 days recorded`,
      },
      account_age: {
        score: accountAgeScore,
        max: 10,
        days_active: accountAgeDays,
        description: `Active member for ${accountAgeDays} day(s)`,
      },
    },
    tips,
  };
}

/**
 * 3. Early Repayment Calculator
 * For an extra amount or payoff date, return interest saved and new end date.
 */
function calculateEarlyRepayment(loan, scheduleItems, extraMonthlyAmount = 0, targetPayoffDate = null) {
  const unpaidInstallments = scheduleItems
    .filter((s) => s.loan_id === loan.id && s.status !== 'paid')
    .sort((a, b) => a.installment_no - b.installment_no);

  if (unpaidInstallments.length === 0) {
    return {
      interest_saved: 0,
      months_saved: 0,
      original_end_date: loan.start_date,
      new_end_date: loan.start_date,
      summary: 'This loan has already been fully repaid!',
    };
  }

  const originalEndDate = unpaidInstallments[unpaidInstallments.length - 1].due_date;
  const remainingPrincipal = unpaidInstallments.reduce(
    (sum, s) => sum + Math.max(0, s.principal_part - (s.amount_paid > s.interest_part ? s.amount_paid - s.interest_part : 0)),
    0
  );
  const originalRemainingInterest = unpaidInstallments.reduce((sum, s) => sum + s.interest_part, 0);

  // Scenario A: Lump sum payoff by target date
  if (targetPayoffDate) {
    // If paying off lump sum on target date, all future interest on installments after target date is saved
    const installmentsAfterDate = unpaidInstallments.filter((s) => s.due_date > targetPayoffDate);
    const interestSaved = Math.round(
      installmentsAfterDate.reduce((sum, s) => sum + s.interest_part, 0)
    );
    const monthsSaved = Math.max(1, installmentsAfterDate.length);

    return {
      interest_saved: interestSaved,
      months_saved: monthsSaved,
      original_end_date: originalEndDate,
      new_end_date: targetPayoffDate,
      summary: `Paying off this loan by ${targetPayoffDate} saves ₹${interestSaved.toLocaleString('en-IN')} in interest and closes ${monthsSaved} installment(s) early.`,
    };
  }

  // Scenario B: Paying extra amount per installment
  const extra = Math.max(0, Number(extraMonthlyAmount) || 0);
  if (extra <= 0) {
    return {
      interest_saved: 0,
      months_saved: 0,
      original_end_date: originalEndDate,
      new_end_date: originalEndDate,
      summary: 'Enter an extra payment amount to calculate interest savings.',
    };
  }

  const regularInstallment = unpaidInstallments[0].amount_due;
  const newInstallment = regularInstallment + extra;
  const totalBalance = unpaidInstallments.reduce(
    (sum, s) => sum + (s.amount_due - (s.amount_paid || 0)),
    0
  );

  const originalCount = unpaidInstallments.length;
  const newCount = Math.max(1, Math.ceil(totalBalance / newInstallment));
  const monthsSaved = Math.max(0, originalCount - newCount);

  // Interest saved estimate based on installments saved
  const avgInterestPerInstallment = originalRemainingInterest / originalCount;
  const interestSaved = Math.round(monthsSaved * avgInterestPerInstallment);

  const newEndInstallment = unpaidInstallments[Math.min(newCount - 1, unpaidInstallments.length - 1)];
  const newEndDate = newEndInstallment ? newEndInstallment.due_date : originalEndDate;

  return {
    interest_saved: interestSaved,
    months_saved: monthsSaved,
    original_end_date: originalEndDate,
    new_end_date: newEndDate,
    summary:
      monthsSaved > 0
        ? `By paying ₹${extra.toLocaleString('en-IN')} extra each installment, you will finish ${monthsSaved} installment(s) earlier and save ₹${interestSaved.toLocaleString('en-IN')} in interest!`
        : `An extra ₹${extra.toLocaleString('en-IN')} helps pay down principal faster.`,
  };
}

/**
 * 4. Projection ("If I sell ₹X more per day, when will I be debt-free?")
 */
function calculateProjection(totalOutstanding, latestDueDate, salesRows, extraDailySales = 0) {
  const extraSales = Math.max(0, Number(extraDailySales) || 0);
  const todayStr = getLocalTodayStr();

  if (totalOutstanding <= 0) {
    return {
      extra_daily_sales: extraSales,
      extra_daily_profit: 0,
      current_debt_free_date: todayStr,
      new_debt_free_date: todayStr,
      days_saved: 0,
      summary: 'You are already debt-free! No outstanding balance remains.',
    };
  }

  // Calculate vendor profit margin over last 30 days
  const totalSales30 = salesRows.reduce((sum, r) => sum + (r.sales_amount || 0), 0);
  const totalProfit30 = salesRows.reduce(
    (sum, r) => sum + ((r.sales_amount || 0) - (r.expense_amount || 0)),
    0
  );

  let margin = 0.35; // Standard 35% stall vendor margin fallback
  if (totalSales30 > 0 && totalProfit30 > 0) {
    margin = Math.min(0.8, Math.max(0.15, totalProfit30 / totalSales30));
  }

  const extraDailyProfit = Math.round(extraSales * margin);
  const extraMonthlyProfit = extraDailyProfit * 30;

  // Current baseline days remaining until latestDueDate
  const todayDate = new Date(todayStr);
  const baselineDueDate = latestDueDate ? new Date(latestDueDate) : new Date(todayDate.getTime() + 180 * 24 * 60 * 60 * 1000);
  const baselineDays = Math.max(1, Math.ceil((baselineDueDate - todayDate) / (1000 * 60 * 60 * 24)));

  if (extraSales === 0 || extraDailyProfit === 0) {
    return {
      extra_daily_sales: 0,
      extra_daily_profit: 0,
      current_debt_free_date: latestDueDate || todayStr,
      new_debt_free_date: latestDueDate || todayStr,
      days_saved: 0,
      summary: 'Move the slider to see how increasing daily sales accelerates your debt-free date.',
    };
  }

  // Acceleration factor: how much extra profit contributes to total outstanding
  // If user earns extraDailyProfit daily and directs it toward debt
  const dailyDebtContribution = totalOutstanding / baselineDays;
  const newDailyContribution = dailyDebtContribution + extraDailyProfit;
  const newDaysNeeded = Math.max(1, Math.ceil(totalOutstanding / newDailyContribution));
  const daysSaved = Math.max(0, baselineDays - newDaysNeeded);

  const acceleratedDate = new Date(todayDate);
  acceleratedDate.setDate(acceleratedDate.getDate() + newDaysNeeded);
  const newDebtFreeDate = `${acceleratedDate.getFullYear()}-${String(acceleratedDate.getMonth() + 1).padStart(2, '0')}-${String(acceleratedDate.getDate()).padStart(2, '0')}`;

  return {
    extra_daily_sales: extraSales,
    extra_daily_profit: extraDailyProfit,
    profit_margin_pct: Math.round(margin * 100),
    current_debt_free_date: latestDueDate || todayStr,
    new_debt_free_date: newDebtFreeDate,
    days_saved: daysSaved,
    summary: `Selling ₹${extraSales.toLocaleString('en-IN')} more each day adds ₹${extraDailyProfit.toLocaleString('en-IN')} extra daily profit. Putting this toward your debt lets you finish ${daysSaved} days sooner—debt-free by ${newDebtFreeDate}!`,
  };
}

/**
 * 5. Debt-Free Countdown
 */
function calculateDebtFreeCountdown(loans, scheduleItems) {
  const todayStr = getLocalTodayStr();
  const unpaidItems = scheduleItems.filter((s) => s.status !== 'paid');

  const totalPayable = scheduleItems.reduce((sum, s) => sum + s.amount_due, 0);
  const totalPaid = scheduleItems.reduce((sum, s) => sum + (s.amount_paid || 0), 0);
  const totalOutstanding = Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100);

  if (unpaidItems.length === 0 || totalOutstanding <= 0) {
    return {
      is_debt_free: true,
      target_date: null,
      days_remaining: 0,
      percentage_paid: 100,
      total_paid: totalPaid,
      total_outstanding: 0,
      message: 'Congratulations! You are 100% debt-free.',
    };
  }

  // Latest due date among remaining installments
  unpaidItems.sort((a, b) => (b.due_date > a.due_date ? 1 : -1));
  const targetDate = unpaidItems[0].due_date;

  const today = new Date(todayStr);
  const target = new Date(targetDate);
  const diffTime = target - today;
  const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const percentagePaid = totalPayable > 0 ? Math.round((totalPaid / totalPayable) * 100) : 0;

  return {
    is_debt_free: false,
    target_date: targetDate,
    days_remaining: daysRemaining,
    percentage_paid: percentagePaid,
    total_paid: Math.round(totalPaid),
    total_outstanding: Math.round(totalOutstanding),
    message: `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} until you are completely debt-free (Target: ${targetDate}).`,
  };
}

module.exports = {
  calculateAffordability,
  calculateRepaymentScore,
  calculateEarlyRepayment,
  calculateProjection,
  calculateDebtFreeCountdown,
};

