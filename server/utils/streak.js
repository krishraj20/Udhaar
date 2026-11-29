function getLocalTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Calculate the consecutive daily entry streak for a vendor.
 *
 * @param {string[]} sortedDatesDesc - Array of 'YYYY-MM-DD' dates, sorted newest first
 * @param {string} [todayStr] - Optional reference date (default: today)
 * @returns {number} Consecutive streak in days
 */
function calculateStreak(sortedDatesDesc, todayStr) {
  if (!sortedDatesDesc || sortedDatesDesc.length === 0) return 0;

  const refDateStr = todayStr || getLocalTodayStr();

  // Helper to get previous day in YYYY-MM-DD
  function getPrevDay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().split('T')[0];
  }

  const latest = sortedDatesDesc[0];
  const yesterdayStr = getPrevDay(refDateStr);

  // If latest entry is older than yesterday, the streak is broken
  if (latest !== refDateStr && latest !== yesterdayStr) {
    return 0;
  }

  let streak = 0;
  let expectedDate = latest;

  for (const date of sortedDatesDesc) {
    if (date === expectedDate) {
      streak++;
      expectedDate = getPrevDay(expectedDate);
    } else {
      break;
    }
  }

  return streak;
}

module.exports = { calculateStreak };
