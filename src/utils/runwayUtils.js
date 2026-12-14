/**
 * Pure Budget Runway & Ledger Insight computations built strictly from live data.
 */

export const getDaysInMonth = (year, monthIndexZeroBased) => {
  return new Date(year, monthIndexZeroBased + 1, 0).getDate();
};

/**
 * Computes full Budget Runway metrics for a given month.
 */
export const computeBudgetRunway = ({
  expenses = [],
  monthlyBudget = 0,
  now = new Date(),
  monthPrefix,
}) => {
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const activePrefix = monthPrefix || `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const [pYear, pMonth] = activePrefix.split('-').map(Number);

  const daysInMonth = getDaysInMonth(pYear, pMonth - 1);
  const currentMonthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const isCurrentMonth = activePrefix === currentMonthPrefix;
  const elapsedDays = isCurrentMonth ? Math.max(now.getDate(), 1) : daysInMonth;
  const daysRemainingInMonth = isCurrentMonth ? Math.max(daysInMonth - now.getDate() + 1, 1) : 0;
  const futureDaysAfterToday = isCurrentMonth ? Math.max(daysInMonth - now.getDate(), 0) : 0;

  const monthExpenses = expenses.filter(e => e.date && e.date.startsWith(activePrefix));
  const monthSpent = monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const currentDailyPace = elapsedDays > 0 ? monthSpent / elapsedDays : 0;
  const remainingBudget = monthlyBudget > 0 ? monthlyBudget - monthSpent : 0;
  const budgetPct = monthlyBudget > 0 ? Math.round((monthSpent / monthlyBudget) * 100) : 0;

  // Safe daily spend across remaining days (including today)
  const safeDailySpend = monthlyBudget > 0
    ? Math.max(remainingBudget, 0) / Math.max(daysRemainingInMonth, 1)
    : 0;

  // Runway days: how many days remaining budget will last at current daily pace
  let runwayDays = 0;
  if (monthlyBudget > 0 && remainingBudget > 0) {
    if (currentDailyPace > 0) {
      runwayDays = Math.min(Math.round(remainingBudget / currentDailyPace), 999);
    } else {
      runwayDays = daysRemainingInMonth;
    }
  }

  // Build 31-day (or daysInMonth) segment map:
  // 'spent' (elapsed days up to today), 'funded' (remaining days covered by runway), 'unfunded' (days beyond runway)
  const fundedFutureDays = isCurrentMonth
    ? Math.max(Math.min(runwayDays - 1, futureDaysAfterToday), 0)
    : 0;

  const segments = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateKey = `${activePrefix}-${String(dayNum).padStart(2, '0')}`;
    const daySpend = monthExpenses
      .filter(e => e.date === dateKey)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    let status = 'spent';
    if (isCurrentMonth && dayNum > now.getDate()) {
      const daysAhead = dayNum - now.getDate();
      status = monthlyBudget > 0
        ? (daysAhead <= fundedFutureDays ? 'funded' : 'unfunded')
        : 'unfunded';
    } else if (isCurrentMonth && dayNum === now.getDate() && remainingBudget <= 0 && monthlyBudget > 0) {
      status = 'unfunded';
    }

    return {
      day: dayNum,
      dateKey,
      amount: daySpend,
      status, // 'spent' | 'funded' | 'unfunded'
      isToday: isCurrentMonth && dayNum === now.getDate(),
    };
  });

  // Top spending category
  const byCategory = {};
  monthExpenses.forEach(e => {
    const cat = e.category || 'Other';
    byCategory[cat] = (byCategory[cat] || 0) + Number(e.amount || 0);
  });
  const topCategoryEntry = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  return {
    activePrefix,
    daysInMonth,
    elapsedDays,
    daysRemainingInMonth,
    monthExpenses,
    monthSpent,
    remainingBudget,
    budgetPct,
    currentDailyPace,
    safeDailySpend,
    runwayDays,
    segments,
    topCategory: topCategoryEntry ? { name: topCategoryEntry[0], amount: topCategoryEntry[1] } : null,
  };
};

/**
 * Computes impact of a single expense on monthly budget and runway.
 */
export const computeExpenseRunwayImpact = (expense, { monthlyBudget = 0, currentDailyPace = 0, monthSpent = 0 }) => {
  const amt = Number(expense?.amount || 0);
  const pctOfBudget = monthlyBudget > 0 ? ((amt / monthlyBudget) * 100) : null;
  const pctOfMonthSpend = monthSpent > 0 ? ((amt / monthSpent) * 100) : null;
  const effectivePace = currentDailyPace > 0 ? currentDailyPace : (monthlyBudget > 0 ? monthlyBudget / 30 : 0);
  const daysAffected = effectivePace > 0 ? +(amt / effectivePace).toFixed(1) : null;

  return {
    pctOfBudget: pctOfBudget !== null ? +pctOfBudget.toFixed(1) : null,
    pctOfMonthSpend: pctOfMonthSpend !== null ? +pctOfMonthSpend.toFixed(1) : null,
    daysAffected,
  };
};

/**
 * Generates an editorial "In the margin" insight sentence from real data.
 */
export const generateMarginInsight = ({ runway, expenses, todos, formatCurrency }) => {
  if (!expenses || expenses.length === 0) {
    return 'Your ledger starts clean. Record your first rupee to track daily pace and monthly runway.';
  }

  const { monthSpent, remainingBudget, daysRemainingInMonth, currentDailyPace, safeDailySpend, topCategory, runwayDays } = runway;

  if (runway.monthExpenses.length === 0) {
    return 'No entries yet for this month. Add a quick expense to begin calculating your safe daily pace.';
  }

  if (remainingBudget < 0) {
    const overAmt = formatCurrency(Math.abs(remainingBudget));
    return `You have crossed your budget by ${overAmt}. Pausing non-essential buys in ${topCategory?.name || 'top categories'} helps rebalance.`;
  }

  if (safeDailySpend > 0 && currentDailyPace > safeDailySpend * 1.15) {
    return `Current pace (${formatCurrency(Math.round(currentDailyPace))}/day) leaves roughly ${runwayDays} day${runwayDays === 1 ? '' : 's'} of runway; easing to ${formatCurrency(Math.round(safeDailySpend))}/day stretches through the month.`;
  }

  if (topCategory && monthSpent > 0) {
    const share = Math.round((topCategory.amount / monthSpent) * 100);
    return `${topCategory.name} accounts for ${share}% of this month's ledger (${formatCurrency(topCategory.amount)} across ${daysRemainingInMonth} remaining days).`;
  }

  const pendingCount = (todos || []).filter(t => !t.completed).length;
  return `Spending holds steady at ${formatCurrency(Math.round(currentDailyPace))}/day with ${pendingCount} open deadline${pendingCount === 1 ? '' : 's'} ahead.`;
};

/**
 * Extracts up to 4 most frequently repeated expense templates for quick-add chips.
 */
export const getFrequentQuickAdds = (expenses = [], limit = 4) => {
  if (!Array.isArray(expenses) || expenses.length === 0) return [];
  const freqMap = new Map();

  expenses.forEach(exp => {
    const titleKey = (exp.title || '').trim();
    if (!titleKey) return;
    const normKey = `${titleKey.toLowerCase()}__${(exp.category || 'Other').toLowerCase()}`;
    const existing = freqMap.get(normKey);
    if (existing) {
      existing.count += 1;
      existing.lastUsed = exp.createdAt || exp.date || existing.lastUsed;
    } else {
      freqMap.set(normKey, {
        title: titleKey,
        amount: Number(exp.amount || 0),
        category: exp.category || 'Other',
        paymentMethod: exp.paymentMethod || 'UPI',
        count: 1,
        lastUsed: exp.createdAt || exp.date || '',
      });
    }
  });

  return Array.from(freqMap.values())
    .sort((a, b) => b.count - a.count || String(b.lastUsed).localeCompare(String(a.lastUsed)))
    .slice(0, limit);
};
