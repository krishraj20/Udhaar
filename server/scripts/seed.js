const bcrypt = require('bcryptjs');
const { initDB, queryOne, queryAll, run, save } = require('../db');
const { generateSchedule } = require('../utils/schedule');
const { recalculateLoanRepayments, checkAndUpdateOverdue } = require('../utils/payments');
const { riskReport } = require('../services/risk');

function getRelativeDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function upsertVendor({ name, phone, email, shopType, passwordHash, createdAtOffsetDays = 0 }) {
  let user = queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
  const createdModifier = `${createdAtOffsetDays >= 0 ? '+' : ''}${createdAtOffsetDays} days`;
  if (!user) {
    run(
      `INSERT INTO users (name, phone, password_hash, email, shop_type, language, email_enabled, sms_enabled, reminder_timing, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`,
      [name, phone, passwordHash, email, shopType, 'en', 1, 1, '3,1,0', createdModifier]
    );
    user = queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
  } else {
    run(
      `UPDATE users SET password_hash = ?, name = ?, email = ?, shop_type = ?, email_enabled = 1, sms_enabled = 1, created_at = datetime('now', ?) WHERE id = ?`,
      [passwordHash, name, email, shopType, createdModifier, user.id]
    );
  }
  return user;
}

function clearUserData(userId) {
  run('DELETE FROM notifications WHERE user_id = ?', [userId]);
  run('DELETE FROM payments WHERE user_id = ?', [userId]);
  const existingLoans = queryAll('SELECT id FROM loans WHERE user_id = ?', [userId]);
  for (const l of existingLoans) {
    run('DELETE FROM repayment_schedule WHERE loan_id = ?', [l.id]);
  }
  run('DELETE FROM loans WHERE user_id = ?', [userId]);
  run('DELETE FROM sales WHERE user_id = ?', [userId]);
}

function createLoanWithSchedule(userId, loanSpec) {
  const schedData = generateSchedule({
    principal: loanSpec.principal,
    interest_rate: loanSpec.interest_rate,
    interest_type: loanSpec.interest_type,
    start_date: loanSpec.start_date,
    tenure_count: loanSpec.tenure_count,
    frequency: loanSpec.frequency,
  });

  const res = run(
    `INSERT INTO loans (user_id, lender_name, lender_type, principal, interest_rate, interest_type, start_date, tenure_count, frequency, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [
      userId,
      loanSpec.lender_name,
      loanSpec.lender_type,
      loanSpec.principal,
      loanSpec.interest_rate,
      loanSpec.interest_type,
      loanSpec.start_date,
      loanSpec.tenure_count,
      loanSpec.frequency,
      loanSpec.notes || '',
    ]
  );

  const loanId = res.lastInsertRowid;
  for (const item of schedData.schedule) {
    run(
      `INSERT INTO repayment_schedule (loan_id, installment_no, due_date, amount_due, principal_part, interest_part, amount_paid, status, late_days)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'pending', 0)`,
      [loanId, item.installment_no, item.due_date, item.amount_due, item.principal_part, item.interest_part]
    );
  }

  return { loanId, schedule: schedData.schedule };
}

/**
 * Seed script for presentation & demo.
 * Creates two contrasting demo vendors, each with 45 days of sales:
 * 1) Safe Vendor (Ramesh Kumar - 9876543210): steady sales, 1 small loan, all on-time payments
 * 2) Risky Vendor (Suresh Verma - 9876543211): falling & volatile sales, 3 loans, large installments, 3 late payments
 */
async function seedDemoData() {
  console.log('🌱 Starting VendorLoan Tracker dual-vendor demo seed...');
  await initDB();

  const demoPassword = 'Password123!';
  const passwordHash = bcrypt.hashSync(demoPassword, 10);

  // =========================================================================
  // 1. SAFE DEMO VENDOR: Ramesh Kumar (Phone: 9876543210)
  // =========================================================================
  const safeUser = upsertVendor({
    name: 'Ramesh Kumar',
    phone: '9876543210',
    email: 'ramesh.safe@example.com',
    shopType: 'Tea Stall & Snack Corner',
    passwordHash,
  });
  clearUserData(safeUser.id);
  console.log(`  ✔ Prepared Safe Vendor: ${safeUser.name} (${safeUser.phone})`);

  // 1 small weekly loan (₹8,000, 8% flat, 12 weeks) started 42 days ago
  const safeStartDate = getRelativeDateStr(-42);
  const { loanId: safeLoanId, schedule: safeSched } = createLoanWithSchedule(safeUser.id, {
    lender_name: 'Pragati Mahila SHG Fund',
    lender_type: 'SHG',
    principal: 8000,
    interest_rate: 8,
    interest_type: 'flat',
    start_date: safeStartDate,
    tenure_count: 12,
    frequency: 'weekly',
    notes: 'Small SHG revolving credit for stainless steel tea kettle and cups.',
  });

  // Pay all 6 due installments strictly on time (due at -35, -28, -21, -14, -7, 0)
  const todayStr = getRelativeDateStr(0);
  for (const inst of safeSched) {
    if (inst.due_date <= todayStr) {
      run(
        `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
         VALUES (?, ?, ?, ?, 'UPI', ?, 'On-time weekly SHG payment')`,
        [safeLoanId, safeUser.id, inst.amount_due, inst.due_date, `UPI-SHG-SAFE-${inst.installment_no}`]
      );
    }
  }
  recalculateLoanRepayments(safeLoanId);
  checkAndUpdateOverdue(safeLoanId);

  // 45 days of steady, slowly growing daily sales (day -44 .. day 0)
  const categories = ['stock', 'transport', 'wages', 'rent', 'other'];
  for (let offset = -44; offset <= 0; offset++) {
    const dateStr = getRelativeDateStr(offset);
    // Steady sales around ₹2,500..₹2,750 with minor upward trend in last 2 weeks
    const trendBoost = offset >= -13 ? 160 : 0;
    const minorWave = ((Math.abs(offset) % 3) - 1) * 70;
    const salesAmt = 2550 + trendBoost + minorWave;
    const expenseAmt = 820 + (Math.abs(offset) % 2) * 30;

    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [safeUser.id, dateStr, salesAmt, expenseAmt, categories[Math.abs(offset) % categories.length], 'Steady daily stall sales']
    );
  }

  run(
    `INSERT INTO notifications (user_id, loan_id, channel, type, message, status, is_read, sent_at)
     VALUES (?, ?, 'in-app', 'upcoming_3d', 'Friendly reminder: Next SHG installment of ₹679 is coming up next week.', 'sent', 0, datetime('now'))`,
    [safeUser.id, safeLoanId]
  );

  // =========================================================================
  // 2. RISKY DEMO VENDOR: Suresh Verma (Phone: 9876543211)
  // =========================================================================
  const riskyUser = upsertVendor({
    name: 'Suresh Verma',
    phone: '9876543211',
    email: 'suresh.risky@example.com',
    shopType: 'Street Garments & Footwear Cart',
    passwordHash,
  });
  clearUserData(riskyUser.id);
  console.log(`  ✔ Prepared Risky Vendor: ${riskyUser.name} (${riskyUser.phone})`);

  // Several active loans (3 active loans) with large weekly obligations
  // Loan A: Large weekly MFI loan (₹42,000, 18% flat, 12 wks, start -31d -> due -24, -17, -10, -3, +4)
  const { loanId: riskyLoanA, schedule: schedA } = createLoanWithSchedule(riskyUser.id, {
    lender_name: 'Shree Ganesh Finance',
    lender_type: 'MFI',
    principal: 42000,
    interest_rate: 18,
    interest_type: 'flat',
    start_date: getRelativeDateStr(-31),
    tenure_count: 12,
    frequency: 'weekly',
    notes: 'High-value inventory finance with tight weekly collection.',
  });

  // Pay #1 (-24d) on time; #2 (-17d) 4d late (-13d); #3 (-10d) 5d late (-5d); leave #4 (-3d) overdue!
  const paymentOffsetsA = [
    { idx: 0, payDate: getRelativeDateStr(-24), mode: 'cash', note: 'Inst #1 paid on time' },
    { idx: 1, payDate: getRelativeDateStr(-13), mode: 'cash', note: 'Inst #2 paid 4 days late' },
    { idx: 2, payDate: getRelativeDateStr(-5), mode: 'UPI', note: 'Inst #3 paid 5 days late' },
  ];
  for (const p of paymentOffsetsA) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [riskyLoanA, riskyUser.id, schedA[p.idx].amount_due, p.payDate, p.mode, `RISKY-A-${p.idx + 1}`, p.note]
    );
  }
  recalculateLoanRepayments(riskyLoanA);

  // Loan B: Weekly moneylender loan (₹24,000, 16% flat, 10 wks, start -18d -> due -11, -4, +3)
  const { loanId: riskyLoanB, schedule: schedB } = createLoanWithSchedule(riskyUser.id, {
    lender_name: 'Lakshmi Local Lender',
    lender_type: 'moneylender',
    principal: 24000,
    interest_rate: 16,
    interest_type: 'flat',
    start_date: getRelativeDateStr(-18),
    tenure_count: 10,
    frequency: 'weekly',
    notes: 'Emergency market credit for winter jackets stock.',
  });

  // Pay #1 (-11d) and #2 (-4d) on time
  for (let i = 0; i < 2; i++) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, 'cash', ?, 'Paid weekly due on time')`,
      [riskyLoanB, riskyUser.id, schedB[i].amount_due, schedB[i].due_date, `RISKY-B-${i + 1}`]
    );
  }
  recalculateLoanRepayments(riskyLoanB);

  // Loan C: Active monthly bank loan (₹30,000, 12% reducing, 12 mos, start -15d -> next due +15d)
  const { loanId: riskyLoanC } = createLoanWithSchedule(riskyUser.id, {
    lender_name: 'Metro Micro Credit',
    lender_type: 'bank',
    principal: 30000,
    interest_rate: 12,
    interest_type: 'reducing',
    start_date: getRelativeDateStr(-15),
    tenure_count: 12,
    frequency: 'monthly',
    notes: 'Monthly working capital bank loan.',
  });
  recalculateLoanRepayments(riskyLoanC);

  checkAndUpdateOverdue();

  // 45 days of falling & volatile sales (day -44 .. day 0)
  // Older period (-44..-14): higher sales around ₹2,900..₹4,300 -> avg profit ~₹2,400/day
  // Recent 14 days (-13..0): sales drop and swing wildly (₹850 to ₹2,550) -> avg profit ~₹650/day
  const volatileRecentPattern = [950, 2400, 1100, 2100, 850, 2500, 1000, 1950, 900, 2250, 1050, 1850, 920, 1980];
  for (let offset = -44; offset <= 0; offset++) {
    const dateStr = getRelativeDateStr(offset);
    let salesAmt;
    let expenseAmt;

    if (offset >= -13) {
      salesAmt = volatileRecentPattern[offset + 13];
      expenseAmt = 920;
    } else {
      const swing = (Math.abs(offset) % 2 === 0 ? 500 : -400);
      salesAmt = 3600 + swing;
      expenseAmt = 1150;
    }

    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        riskyUser.id,
        dateStr,
        salesAmt,
        expenseAmt,
        categories[Math.abs(offset) % categories.length],
        offset >= -13 ? 'Slow footfall & fluctuating demand' : 'Strong festive cart sales',
      ]
    );
  }

  run(
    `INSERT INTO notifications (user_id, loan_id, channel, type, message, status, is_read, sent_at)
     VALUES (?, ?, 'in-app', 'overdue', 'URGENT: Weekly installment for Shree Ganesh Finance is overdue by 3 days!', 'sent', 0, datetime('now'))`,
    [riskyUser.id, riskyLoanA]
  );

  // =========================================================================
  // 3. PRESENTATION SHOWCASE VENDOR: Aarav Patel (Phone: 9876543212)
  //    Designed to demonstrate every chart, loan state, risk driver,
  //    6-month forecast bar, affordability band, and score metric in one login.
  // =========================================================================
  const showcaseUser = upsertVendor({
    name: 'Aarav Patel',
    phone: '9876543212',
    email: 'aarav.demo@example.com',
    shopType: 'Patel Kirana & General Store',
    passwordHash,
    createdAtOffsetDays: -105,
  });
  clearUserData(showcaseUser.id);
  console.log(`  ✔ Prepared Showcase Vendor: ${showcaseUser.name} (${showcaseUser.phone})`);

  // Loan 1 (CLOSED): SHG flat weekly loan completed across months -3..-1
  const { loanId: scLoan1, schedule: scSched1 } = createLoanWithSchedule(showcaseUser.id, {
    lender_name: 'Mahila Bachat Mandal SHG',
    lender_type: 'SHG',
    principal: 12000,
    interest_rate: 10,
    interest_type: 'flat',
    start_date: getRelativeDateStr(-105),
    tenure_count: 10,
    frequency: 'weekly',
    notes: 'Completed SHG festive inventory loan (fully settled on time).',
  });
  for (const inst of scSched1) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, 'UPI', ?, 'Settled SHG weekly installment on time')`,
      [scLoan1, showcaseUser.id, inst.amount_due, inst.due_date, `UPI-MBM-${inst.installment_no}`]
    );
  }
  recalculateLoanRepayments(scLoan1);

  // Loan 2 (OVERDUE + PARTIAL): MFI flat weekly loan showing late + partial + overdue alert + next week due
  const { loanId: scLoan2, schedule: scSched2 } = createLoanWithSchedule(showcaseUser.id, {
    lender_name: 'Shree Ganesh Microfinance',
    lender_type: 'MFI',
    principal: 28000,
    interest_rate: 16,
    interest_type: 'flat',
    start_date: getRelativeDateStr(-46),
    tenure_count: 12,
    frequency: 'weekly',
    notes: 'Working capital for staples, cooking oil, and dry grocery stock.',
  });
  const scLoan2Payments = [
    { amount: scSched2[0].amount_due, date: scSched2[0].due_date, mode: 'UPI', ref: 'UPI-SGM-101', note: 'Installment #1 paid on time' },
    { amount: scSched2[1].amount_due, date: scSched2[1].due_date, mode: 'bank', ref: 'IMPS-SGM-102', note: 'Installment #2 paid on time' },
    { amount: scSched2[2].amount_due, date: getRelativeDateStr(-22), mode: 'cash', ref: 'CASH-SGM-103', note: 'Installment #3 paid 3 days late' },
    { amount: scSched2[3].amount_due, date: scSched2[3].due_date, mode: 'UPI', ref: 'UPI-SGM-104', note: 'Installment #4 paid on time' },
    { amount: scSched2[4].amount_due, date: getRelativeDateStr(-7), mode: 'cash', ref: 'CASH-SGM-105', note: 'Installment #5 paid 4 days late' },
    { amount: 1000, date: getRelativeDateStr(-2), mode: 'UPI', ref: 'UPI-SGM-106P', note: 'Partial payment toward installment #6' },
  ];
  for (const p of scLoan2Payments) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [scLoan2, showcaseUser.id, p.amount, p.date, p.mode, p.ref, p.note]
    );
  }
  recalculateLoanRepayments(scLoan2);

  // Loan 3 (ACTIVE REDUCING MONTHLY): Bank loan spanning -2mo..+10mo for 6-month forecast & early-repay calculator
  const { loanId: scLoan3, schedule: scSched3 } = createLoanWithSchedule(showcaseUser.id, {
    lender_name: 'Janata Co-operative Bank',
    lender_type: 'bank',
    principal: 45000,
    interest_rate: 14,
    interest_type: 'reducing',
    start_date: getRelativeDateStr(-65),
    tenure_count: 12,
    frequency: 'monthly',
    notes: 'Shop refrigeration & billing counter upgrade (reducing balance EMI).',
  });
  for (let i = 0; i < 2; i++) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, 'bank', ?, ?)`,
      [scLoan3, showcaseUser.id, scSched3[i].amount_due, scSched3[i].due_date, `NEFT-JCB-20${i + 1}`, `Monthly EMI #${i + 1} auto-debited on time`]
    );
  }
  recalculateLoanRepayments(scLoan3);

  // Loan 4 (ACTIVE WEEKLY WITH UPCOMING PARTIAL DUE): Moneylender credit due in +2 days
  const { loanId: scLoan4, schedule: scSched4 } = createLoanWithSchedule(showcaseUser.id, {
    lender_name: 'Kaveri Market Credit',
    lender_type: 'moneylender',
    principal: 10000,
    interest_rate: 15,
    interest_type: 'flat',
    start_date: getRelativeDateStr(-19),
    tenure_count: 10,
    frequency: 'weekly',
    notes: 'Short-term supplier bridge credit for beverage and snack cartons.',
  });
  const scLoan4Payments = [
    { amount: scSched4[0].amount_due, date: scSched4[0].due_date, mode: 'cash', ref: 'CASH-KMC-301', note: 'Weekly due #1 paid on time' },
    { amount: scSched4[1].amount_due, date: scSched4[1].due_date, mode: 'cash', ref: 'CASH-KMC-302', note: 'Weekly due #2 paid on time' },
    { amount: 400, date: getRelativeDateStr(-1), mode: 'UPI', ref: 'UPI-KMC-303P', note: 'Advance partial payment for upcoming due #3' },
  ];
  for (const p of scLoan4Payments) {
    run(
      `INSERT INTO payments (loan_id, user_id, amount, payment_date, mode, reference_no, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [scLoan4, showcaseUser.id, p.amount, p.date, p.mode, p.ref, p.note]
    );
  }
  recalculateLoanRepayments(scLoan4);

  checkAndUpdateOverdue();

  // 59 sales entries across -59..0 (skipping -30 as a monthly stock-audit off day so
  // the last 30 days -29..0 show a full 30/30 streak and 30/30 consistency score):
  // - Days -59..-31: steady baseline (avg profit ~₹2,100/day)
  // - Days -27..-14: higher festive demand (avg profit ~₹2,350/day)
  // - Days -13..0: moderated post-festive demand (avg profit ~₹1,700/day) -> ~28% dip, steady low volatility
  const scPrev14Sales = [4550, 4800, 4450, 5050, 4700, 5150, 4900, 4500, 4750, 4400, 5000, 4650, 5100, 4750];
  const scRecent14Sales = [3900, 3650, 4050, 3550, 3850, 4150, 3950, 3600, 3850, 3450, 4000, 3700, 4050, 3880];
  const scCategoryCycle = [
    { cat: 'stock', note: 'Wholesale grains, oil & packaged food restock' },
    { cat: 'stock', note: 'Daily dairy, bread & beverage crates' },
    { cat: 'transport', note: 'Tempo freight for market mandi supplies' },
    { cat: 'stock', note: 'FMCG soaps, detergent & spice refills' },
    { cat: 'wages', note: 'Shop assistant daily wage & evening shift' },
    { cat: 'other', note: 'Carry bags, weighing roll & electricity bill' },
    { cat: 'rent', note: 'Weekly shop space & cold storage share' },
  ];

  for (let offset = -59; offset <= 0; offset++) {
    if (offset === -30) continue; // Monthly stock audit closed day (keeps 30/30 recent consistency)
    const dateStr = getRelativeDateStr(offset);
    let salesAmt;
    let expenseAmt;

    if (offset >= -13) {
      const idx = offset + 13;
      salesAmt = scRecent14Sales[idx];
      expenseAmt = 2050 + (idx % 4) * 70;
    } else if (offset >= -27) {
      const idx = offset + 27;
      salesAmt = scPrev14Sales[idx];
      expenseAmt = 2280 + (idx % 4) * 75;
    } else {
      const wave = [0, 200, -130, 280, -90, 360, 140][Math.abs(offset) % 7];
      salesAmt = 4250 + wave;
      expenseAmt = 2120 + (Math.abs(offset) % 3) * 85;
    }

    const catInfo = scCategoryCycle[Math.abs(offset) % scCategoryCycle.length];
    run(
      `INSERT INTO sales (user_id, entry_date, sales_amount, expense_amount, expense_category, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [showcaseUser.id, dateStr, salesAmt, expenseAmt, catInfo.cat, catInfo.note]
    );
  }

  // Notifications covering overdue, upcoming_3d (unread), and due_today (read)
  const scOverdueBalance = Math.max(0, Math.round((scSched2[5].amount_due - 1000) * 100) / 100);
  const scUpcomingBalance = Math.max(0, Math.round((scSched4[2].amount_due - 400) * 100) / 100);
  run(
    `INSERT INTO notifications (user_id, loan_id, channel, type, message, status, is_read, sent_at)
     VALUES (?, ?, 'in-app', 'overdue', ?, 'sent', 0, datetime('now', '-1 hours'))`,
    [
      showcaseUser.id,
      scLoan2,
      `Overdue alert: ₹${scOverdueBalance.toLocaleString('en-IN')} remaining on Shree Ganesh Microfinance installment #6 (4 days late).`,
    ]
  );
  run(
    `INSERT INTO notifications (user_id, loan_id, channel, type, message, status, is_read, sent_at)
     VALUES (?, ?, 'in-app', 'upcoming_3d', ?, 'sent', 0, datetime('now', '-3 hours'))`,
    [
      showcaseUser.id,
      scLoan4,
      `Upcoming due in 2 days: Kaveri Market Credit installment #3 has ₹${scUpcomingBalance.toLocaleString('en-IN')} left after your ₹400 advance.`,
    ]
  );
  run(
    `INSERT INTO notifications (user_id, loan_id, channel, type, message, status, is_read, sent_at)
     VALUES (?, ?, 'in-app', 'due_today', ?, 'sent', 1, datetime('now', '-4 days'))`,
    [
      showcaseUser.id,
      scLoan3,
      `Payment received: Janata Co-operative Bank EMI #2 of ₹${Math.round(scSched3[1].amount_due).toLocaleString('en-IN')} cleared on time.`,
    ]
  );

  save();

  // Verify computed AI risk reports
  const safeReport = riskReport(safeUser.id);
  const riskyReport = riskReport(riskyUser.id);
  const showcaseReport = riskReport(showcaseUser.id);

  console.log('\n======================================================');
  console.log('🎉 DUAL-VENDOR DEMO SEED COMPLETED!');
  console.log('======================================================');
  console.log('1) SAFE VENDOR DEMO:');
  console.log(`   Name:     ${safeUser.name}`);
  console.log(`   Phone:    ${safeUser.phone}  |  Password: ${demoPassword}`);
  console.log(`   AI Risk:  ${safeReport.percent}% (${safeReport.level})`);
  console.log(`   Features: ratio=${safeReport.features.ratio}, late=${safeReport.features.late_count}, trend=${safeReport.features.sales_trend}, loans=${safeReport.features.active_loans}`);
  console.log('------------------------------------------------------');
  console.log('2) RISKY VENDOR DEMO:');
  console.log(`   Name:     ${riskyUser.name}`);
  console.log(`   Phone:    ${riskyUser.phone}  |  Password: ${demoPassword}`);
  console.log(`   AI Risk:  ${riskyReport.percent}% (${riskyReport.level})`);
  console.log(`   Reasons:  ${riskyReport.reasons.join(' | ')}`);
  console.log(`   Features: ratio=${riskyReport.features.ratio}, late=${riskyReport.features.late_count}, avg_late=${riskyReport.features.avg_late_days}, trend=${riskyReport.features.sales_trend}, cv=${riskyReport.features.sales_cv}, loans=${riskyReport.features.active_loans}`);
  console.log('------------------------------------------------------');
  console.log('3) PRESENTATION SHOWCASE VENDOR:');
  console.log(`   Name:     ${showcaseUser.name} (${showcaseUser.shop_type})`);
  console.log(`   Phone:    ${showcaseUser.phone}  |  Password: ${demoPassword}`);
  console.log(`   AI Risk:  ${showcaseReport.percent}% (${showcaseReport.level})`);
  console.log(`   Reasons:  ${showcaseReport.reasons.join(' | ')}`);
  console.log(`   Features: ratio=${showcaseReport.features.ratio}, late=${showcaseReport.features.late_count}, avg_late=${showcaseReport.features.avg_late_days}, trend=${showcaseReport.features.sales_trend}, cv=${showcaseReport.features.sales_cv}, loans=${showcaseReport.features.active_loans}`);
  console.log('======================================================\n');
}

seedDemoData().catch((err) => {
  console.error('Seed script error:', err);
  process.exit(1);
});
