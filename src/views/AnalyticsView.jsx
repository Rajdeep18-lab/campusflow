import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  BarController,
  LineController,
  DoughnutController,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Chart, Doughnut } from 'react-chartjs-2';
import {
  TrendingUp,
  TrendingDown,
  PieChart,
  Calendar,
  Wallet,
  CreditCard,
  FileText,
  Plus,
  ArrowUpRight,
  Sparkles,
  Repeat,
  Sliders,
  Check,
  X,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { EmptyState } from '../components/EmptyState';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  BarController,
  LineController,
  DoughnutController,
  Tooltip,
  Legend,
  Filler
);

const RANGE_OPTIONS = [
  { id: 'month', label: 'Selected Month' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '7d', label: 'Last 7 Days' },
  { id: 'all', label: 'All Time' },
];

export const AnalyticsView = () => {
  const {
    expenses,
    monthlyBudget,
    setMonthlyBudget,
    customCategories,
    formatCurrency,
    formatDate,
    theme,
    setIsReportModalOpen,
    openAddExpenseModal,
    openExpenseDetail,
  } = useApp();

  const isDark = theme === 'dark';
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentMonthKey = todayStr.substring(0, 7);

  const monthOptions = useMemo(() => {
    const keys = new Set([currentMonthKey]);
    expenses.forEach((e) => {
      if (e.date && /^\d{4}-\d{2}/.test(e.date)) {
        keys.add(e.date.substring(0, 7));
      }
    });
    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map((key) => {
        const [y, m] = key.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        });
        return { key, label };
      });
  }, [expenses, currentMonthKey]);

  const [rangeMode, setRangeMode] = useState('month');
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const activeMonthKey = monthOptions.some((m) => m.key === selectedMonthKey)
    ? selectedMonthKey
    : currentMonthKey;

  const [simBudget, setSimBudget] = useState(() => (monthlyBudget > 0 ? monthlyBudget : 5000));
  const [reviewedRecurring, setReviewedRecurring] = useState({});

  const filteredExpenses = useMemo(() => {
    if (rangeMode === 'all') return expenses;
    if (rangeMode === 'month') {
      return expenses.filter((e) => e.date?.startsWith(activeMonthKey));
    }
    const days = rangeMode === '7d' ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffStr = getLocalDateStr(cutoff);
    return expenses.filter((e) => e.date && e.date >= cutoffStr && e.date <= todayStr);
  }, [expenses, rangeMode, activeMonthKey, todayStr]);

  const totalSpent = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filteredExpenses]
  );

  // Daily breakdown
  const dailyStats = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      if (!e.date) return;
      map[e.date] = (map[e.date] || 0) + (Number(e.amount) || 0);
    });
    const sortedDates = Object.keys(map).sort();
    let highestDay = null;
    let highestAmount = 0;
    sortedDates.forEach((d) => {
      if (map[d] > highestAmount) {
        highestAmount = map[d];
        highestDay = d;
      }
    });
    const activeDays = sortedDates.length || 1;
    return {
      map,
      sortedDates,
      highestDay,
      highestAmount,
      avgPerActiveDay: totalSpent / activeDays,
    };
  }, [filteredExpenses, totalSpent]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      const cat = e.category || 'Other';
      map[cat] = (map[cat] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(map)
      .map(([category, amount]) => ({
        category,
        amount,
        percent: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
        color: getCategoryColor(category, theme, customCategories),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, totalSpent, theme, customCategories]);

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      const method = e.paymentMethod || 'Other';
      map[method] = (map[method] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(map)
      .map(([method, amount]) => ({
        method,
        amount,
        percent: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, totalSpent]);

  // Top 5 expenses
  const topExpenses = useMemo(
    () =>
      [...filteredExpenses]
        .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
        .slice(0, 5),
    [filteredExpenses]
  );

  // A. Spending Heatmap for activeMonthKey
  const heatmapData = useMemo(() => {
    const [y, m] = activeMonthKey.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const firstDayOfWeek = new Date(y, m - 1, 1).getDay();
    const monthExpenses = expenses.filter((e) => e.date?.startsWith(activeMonthKey));
    const dayTotals = {};
    monthExpenses.forEach((e) => {
      dayTotals[e.date] = (dayTotals[e.date] || 0) + (Number(e.amount) || 0);
    });
    const maxVal = Math.max(1, ...Object.values(dayTotals));
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${activeMonthKey}-${String(d).padStart(2, '0')}`;
      const amount = dayTotals[dateStr] || 0;
      const intensity = amount === 0 ? 0 : Math.min(4, Math.ceil((amount / maxVal) * 4));
      cells.push({ empty: false, key: dateStr, day: d, dateStr, amount, intensity });
    }
    return { cells, maxVal };
  }, [expenses, activeMonthKey]);

  // B. Budget Forecast (Prediction)
  const budgetForecast = useMemo(() => {
    const curMonthExps = expenses.filter((e) => e.date?.startsWith(currentMonthKey));
    const spentSoFar = curMonthExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const [y, m] = currentMonthKey.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const elapsedDays = Math.max(1, now.getDate());
    const dailyPace = spentSoFar / elapsedDays;
    const projectedTotal = dailyPace * daysInMonth;
    const projectedDiff = monthlyBudget > 0 ? monthlyBudget - projectedTotal : 0;
    return { spentSoFar, dailyPace, projectedTotal, projectedDiff, daysInMonth, elapsedDays };
  }, [expenses, currentMonthKey, monthlyBudget]);

  // C. Month-over-Month Comparison
  const momComparison = useMemo(() => {
    const [y, m] = activeMonthKey.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    const curExps = expenses.filter((e) => e.date?.startsWith(activeMonthKey));
    const prevExps = expenses.filter((e) => e.date?.startsWith(prevKey));
    const curTotal = curExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const prevTotal = prevExps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const deltaPct = prevTotal > 0 ? ((curTotal - prevTotal) / prevTotal) * 100 : null;
    const curDays = new Set(curExps.map((e) => e.date)).size || 1;
    const prevDays = new Set(prevExps.map((e) => e.date)).size || 1;
    return {
      prevKey,
      curTotal,
      prevTotal,
      deltaPct,
      curAvg: curTotal / curDays,
      prevAvg: prevTotal / prevDays,
      curUtil: monthlyBudget > 0 ? (curTotal / monthlyBudget) * 100 : null,
      prevUtil: monthlyBudget > 0 ? (prevTotal / monthlyBudget) * 100 : null,
    };
  }, [expenses, activeMonthKey, monthlyBudget]);

  // E. Weekday vs Weekend Analysis
  const weekdayVsWeekend = useMemo(() => {
    let weekdayTotal = 0;
    let weekendTotal = 0;
    const weekdayDates = new Set();
    const weekendDates = new Set();
    filteredExpenses.forEach((e) => {
      if (!e.date) return;
      const day = new Date(e.date + 'T00:00:00').getDay();
      const amt = Number(e.amount) || 0;
      if (day === 0 || day === 6) {
        weekendTotal += amt;
        weekendDates.add(e.date);
      } else {
        weekdayTotal += amt;
        weekdayDates.add(e.date);
      }
    });
    return {
      weekdayAvg: weekdayDates.size > 0 ? weekdayTotal / weekdayDates.size : 0,
      weekendAvg: weekendDates.size > 0 ? weekendTotal / weekendDates.size : 0,
      weekdayTotal,
      weekendTotal,
    };
  }, [filteredExpenses]);

  // F. Recurring Expense Detection
  const recurringSuggestions = useMemo(() => {
    const groups = {};
    expenses.forEach((e) => {
      const key = `${(e.title || e.category || '').trim().toLowerCase()}|${e.category}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(e);
    });
    return Object.entries(groups)
      .filter(([, list]) => list.length >= 2)
      .map(([key, list]) => {
        const avgAmt = list.reduce((s, x) => s + (Number(x.amount) || 0), 0) / list.length;
        return {
          key,
          title: list[0].title || list[0].category,
          category: list[0].category,
          count: list.length,
          avgAmount: Math.round(avgAmt),
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [expenses]);

  // H. Smart Insights (rule-based from real data)
  const smartInsights = useMemo(() => {
    const list = [];
    if (momComparison.deltaPct !== null) {
      if (momComparison.deltaPct > 10) {
        list.push(`Spending increased by ${momComparison.deltaPct.toFixed(1)}% compared with the previous month.`);
      } else if (momComparison.deltaPct < -10) {
        list.push(`Spending decreased by ${Math.abs(momComparison.deltaPct).toFixed(1)}% compared with the previous month.`);
      }
    }
    if (categoryBreakdown[0]) {
      list.push(`${categoryBreakdown[0].category} is your highest spending category (${categoryBreakdown[0].percent.toFixed(1)}% of total).`);
    }
    if (monthlyBudget > 0) {
      if (budgetForecast.projectedTotal <= monthlyBudget) {
        list.push(`At your current pace, you are on track to stay within your ${formatCurrency(monthlyBudget)} monthly budget.`);
      } else {
        list.push(`At your current pace, month-end spending is projected to exceed your budget by ${formatCurrency(Math.abs(budgetForecast.projectedDiff))}.`);
      }
    }
    if (weekdayVsWeekend.weekendAvg > weekdayVsWeekend.weekdayAvg * 1.25 && weekdayVsWeekend.weekendAvg > 0) {
      list.push(`Your average weekend spend (${formatCurrency(weekdayVsWeekend.weekendAvg)}/day) is notably higher than weekdays.`);
    }
    return list;
  }, [momComparison, categoryBreakdown, monthlyBudget, budgetForecast, weekdayVsWeekend, formatCurrency]);

  // Midnight Aurora Chart Colors
  const inkColor = isDark ? '#F1F5F9' : '#172033';
  const mutedColor = isDark ? '#A7B6CC' : '#64748B';
  const gridColor = isDark ? 'rgba(41, 59, 85, 0.55)' : 'rgba(226, 232, 240, 0.8)';
  const accentColor = isDark ? '#38BDF8' : '#0284C7';
  const secondaryAccent = isDark ? '#818CF8' : '#6366F1';
  const barBg = isDark ? 'rgba(56, 189, 248, 0.78)' : 'rgba(2, 132, 199, 0.82)';

  const trendChartData = useMemo(() => {
    const labels = dailyStats.sortedDates.map((d) => {
      const dt = new Date(d + 'T00:00:00');
      return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    });
    const values = dailyStats.sortedDates.map((d) => dailyStats.map[d]);
    let running = 0;
    const cumulative = values.map((v) => {
      running += v;
      return running;
    });

    return {
      labels,
      datasets: [
        {
          type: 'bar',
          label: 'Daily Spend',
          data: values,
          backgroundColor: barBg,
          borderRadius: 6,
          maxBarThickness: 28,
          yAxisID: 'y',
        },
        {
          type: 'line',
          label: 'Cumulative',
          data: cumulative,
          borderColor: secondaryAccent,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 2,
          tension: 0.3,
          yAxisID: 'y1',
        },
      ],
    };
  }, [dailyStats, barBg, secondaryAccent]);

  const trendChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: { color: mutedColor, boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 12 } },
        },
        tooltip: {
          backgroundColor: isDark ? '#1D2D45' : '#FFFFFF',
          titleColor: inkColor,
          bodyColor: inkColor,
          borderColor: isDark ? '#293B55' : '#E2E8F0',
          borderWidth: 1,
          padding: 10,
          callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: mutedColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { position: 'left', grid: { color: gridColor }, ticks: { color: mutedColor, callback: (val) => formatCurrency(val) } },
        y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { color: secondaryAccent, callback: (val) => formatCurrency(val) } },
      },
    }),
    [mutedColor, gridColor, inkColor, isDark, formatCurrency, secondaryAccent]
  );

  const doughnutData = useMemo(
    () => ({
      labels: categoryBreakdown.map((c) => c.category),
      datasets: [
        {
          data: categoryBreakdown.map((c) => c.amount),
          backgroundColor: categoryBreakdown.map((c) => c.color),
          borderColor: isDark ? '#162338' : '#FFFFFF',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    }),
    [categoryBreakdown, isDark]
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? '#1D2D45' : '#FFFFFF',
          titleColor: inkColor,
          bodyColor: inkColor,
          borderColor: isDark ? '#293B55' : '#E2E8F0',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed;
              const pct = totalSpent > 0 ? ((val / totalSpent) * 100).toFixed(1) : 0;
              return `${ctx.label}: ${formatCurrency(val)} (${pct}%)`;
            },
          },
        },
      },
    }),
    [isDark, inkColor, totalSpent, formatCurrency]
  );

  const budgetUtilPct =
    monthlyBudget > 0 && rangeMode === 'month'
      ? Math.min(999, Math.round((totalSpent / monthlyBudget) * 100))
      : null;

  const heatmapColors = isDark
    ? ['#1D2D45', '#0C4A6E', '#0284C7', '#38BDF8', '#7DD3FC']
    : ['#EDF3FA', '#BAE6FD', '#38BDF8', '#0284C7', '#0369A1'];

  const simulatedSavings = simBudget - budgetForecast.projectedTotal;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Header & Date Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 className="font-display" style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--ink)' }}>
            Financial Analytics
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--muted)' }}>
            Spending heatmap, budget forecast, comparisons, and category insights
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={() => setIsReportModalOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FileText size={15} />
            <span>Export Report</span>
          </button>
          <button type="button" className="btn-primary" onClick={() => openAddExpenseModal()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="ledger-card" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {RANGE_OPTIONS.map((opt) => {
            const active = rangeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRangeMode(opt.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--muted)',
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {rangeMode === 'month' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={15} color="var(--muted)" />
            <select
              value={activeMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="ledger-input"
              aria-label="Select month"
              style={{ padding: '6px 12px', fontSize: 13, minWidth: 160 }}
            >
              {monthOptions.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filteredExpenses.length === 0 ? (
        <div className="ledger-card" style={{ padding: 32 }}>
          <EmptyState
            icon={PieChart}
            title="No expenses in this period"
            description="Add an expense or switch the date filter to view your spending analytics."
            actionLabel="Add Expense"
            onAction={() => openAddExpenseModal()}
          />
        </div>
      ) : (
        <>
          {/* 2. Financial Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>Total Spent ({filteredExpenses.length} txns)</div>
              <div className="tnum" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--ink)' }}>{formatCurrency(totalSpent)}</div>
              {budgetUtilPct !== null && (
                <div style={{ fontSize: 12, color: budgetUtilPct > 100 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
                  {budgetUtilPct}% of {formatCurrency(monthlyBudget)} budget
                </div>
              )}
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>Daily Average (Active Days)</div>
              <div className="tnum" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--ink)' }}>{formatCurrency(dailyStats.avgPerActiveDay)}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>Across {dailyStats.sortedDates.length} active day{dailyStats.sortedDates.length === 1 ? '' : 's'}</div>
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>Highest Spend Day</div>
              <div className="tnum" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--ink)' }}>{formatCurrency(dailyStats.highestAmount)}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{dailyStats.highestDay ? formatDate(dailyStats.highestDay) : '—'}</div>
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>Top Category</div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--ink)' }}>{categoryBreakdown[0]?.category || '—'}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                {categoryBreakdown[0] ? `${formatCurrency(categoryBreakdown[0].amount)} (${categoryBreakdown[0].percent.toFixed(1)}%)` : '—'}
              </div>
            </div>
          </div>

          {/* 3. Spending Heatmap & 4. Budget Forecast */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                  <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Spending Heatmap</h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>Daily spending intensity for {activeMonthKey}</p>
                </div>
                <Calendar size={16} color={accentColor} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                  <div key={idx} style={{ fontSize: 11, textAlign: 'center', color: 'var(--muted)', fontWeight: 600 }}>{d}</div>
                ))}
                {heatmapData.cells.map((cell) =>
                  cell.empty ? (
                    <div key={cell.key} />
                  ) : (
                    <div
                      key={cell.key}
                      title={`${cell.dateStr}: ${formatCurrency(cell.amount)}`}
                      style={{
                        aspectRatio: '1',
                        borderRadius: 6,
                        background: heatmapColors[cell.intensity],
                        border: '1px solid var(--line-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 600,
                        color: cell.intensity >= 3 ? (isDark ? '#0B1220' : '#FFFFFF') : 'var(--muted)',
                      }}
                    >
                      {cell.day}
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="ledger-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Budget Forecast</h2>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    Prediction
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
                  Estimated month-end total based on your current daily pace ({formatCurrency(budgetForecast.dailyPace)}/day over {budgetForecast.elapsedDays} days).
                </p>
              </div>
              <div style={{ padding: 14, borderRadius: 'var(--radius-control)', background: 'var(--surface-2)', border: '1px solid var(--line-subtle)' }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Projected Month-End Spend</div>
                <div className="tnum" style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>
                  {formatCurrency(budgetForecast.projectedTotal)}
                </div>
                {monthlyBudget > 0 && (
                  <div style={{ fontSize: 12.5, marginTop: 6, color: budgetForecast.projectedDiff >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {budgetForecast.projectedDiff >= 0
                      ? `Projected ${formatCurrency(budgetForecast.projectedDiff)} under budget`
                      : `Projected ${formatCurrency(Math.abs(budgetForecast.projectedDiff))} over budget`}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5. Month-over-Month Comparison & 7. Weekday vs Weekend */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="ledger-card" style={{ padding: 18 }}>
              <h2 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                Month-over-Month Comparison
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Selected ({activeMonthKey})</div>
                  <div className="tnum" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>{formatCurrency(momComparison.curTotal)}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>Avg {formatCurrency(momComparison.curAvg)}/day</div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Previous ({momComparison.prevKey})</div>
                  <div className="tnum" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>{formatCurrency(momComparison.prevTotal)}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>Avg {formatCurrency(momComparison.prevAvg)}/day</div>
                </div>
              </div>
              {momComparison.deltaPct !== null && (
                <div style={{ marginTop: 10, fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6, color: momComparison.deltaPct > 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {momComparison.deltaPct > 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
                  <span>{Math.abs(momComparison.deltaPct).toFixed(1)}% {momComparison.deltaPct > 0 ? 'higher' : 'lower'} than previous month</span>
                </div>
              )}
            </div>

            <div className="ledger-card" style={{ padding: 18 }}>
              <h2 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                Weekday vs Weekend Spending
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Weekday Avg</div>
                  <div className="tnum" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>{formatCurrency(weekdayVsWeekend.weekdayAvg)}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>Total {formatCurrency(weekdayVsWeekend.weekdayTotal)}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Weekend Avg</div>
                  <div className="tnum" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>{formatCurrency(weekdayVsWeekend.weekendAvg)}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>Total {formatCurrency(weekdayVsWeekend.weekendTotal)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Charts Grid (Trend & Category Breakdown) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="ledger-card" style={{ padding: 18, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Spending Trend</h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>Daily spend vs. cumulative total</p>
                </div>
                <Wallet size={17} color={accentColor} />
              </div>
              <div style={{ height: 260, width: '100%', position: 'relative' }}>
                <Chart type="bar" data={trendChartData} options={trendChartOptions} />
              </div>
            </div>

            <div className="ledger-card" style={{ padding: 18, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Category Breakdown</h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>Share of total spending</p>
                </div>
                <PieChart size={17} color={accentColor} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, alignItems: 'center' }}>
                <div style={{ height: 200, position: 'relative' }}>
                  <Doughnut data={doughnutData} options={doughnutOptions} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {categoryBreakdown.map((item) => (
                    <div key={item.category}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', fontWeight: 500 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                          {item.category}
                        </span>
                        <span className="tnum" style={{ color: 'var(--muted)' }}>{formatCurrency(item.amount)} ({item.percent.toFixed(0)}%)</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(100, item.percent)}%`, background: item.color, borderRadius: 999 }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 8. Recurring Suggestions & 9. Savings Simulator */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Recurring Expense Suggestions</h2>
                <Repeat size={16} color={secondaryAccent} />
              </div>
              {recurringSuggestions.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>No repeated expenses detected yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {recurringSuggestions.map((item) => {
                    const status = reviewedRecurring[item.key];
                    return (
                      <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{item.title}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{item.category} · {item.count}x · avg {formatCurrency(item.avgAmount)}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {status ? (
                            <span style={{ fontSize: 11.5, fontWeight: 600, color: status === 'accepted' ? 'var(--success)' : 'var(--muted)' }}>
                              {status === 'accepted' ? 'Confirmed' : 'Dismissed'}
                            </span>
                          ) : (
                            <>
                              <button type="button" className="btn-icon" aria-label="Confirm recurring" onClick={() => setReviewedRecurring((p) => ({ ...p, [item.key]: 'accepted' }))}><Check size={14} color="var(--success)" /></button>
                              <button type="button" className="btn-icon" aria-label="Dismiss recurring" onClick={() => setReviewedRecurring((p) => ({ ...p, [item.key]: 'dismissed' }))}><X size={14} color="var(--muted)" /></button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Savings Simulator</h2>
                <Sliders size={16} color={accentColor} />
              </div>
              <label style={{ display: 'block', fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>
                Hypothetical Monthly Budget: <strong className="tnum" style={{ color: 'var(--ink)' }}>{formatCurrency(simBudget)}</strong>
              </label>
              <input
                type="range"
                min={1000}
                max={Math.max(25000, monthlyBudget * 2 || 25000)}
                step={250}
                value={simBudget}
                onChange={(e) => setSimBudget(Number(e.target.value))}
                style={{ width: '100%', accentColor: accentColor, marginBottom: 12 }}
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ fontSize: 13, color: simulatedSavings >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                  {simulatedSavings >= 0
                    ? `Potential Savings: ${formatCurrency(simulatedSavings)}`
                    : `Projected Shortfall: ${formatCurrency(Math.abs(simulatedSavings))}`}
                </div>
                {simBudget !== monthlyBudget && (
                  <button type="button" className="btn btn-secondary btn-compact" onClick={() => setMonthlyBudget(simBudget)}>
                    Save as Budget
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 10. Smart Insights */}
          {smartInsights.length > 0 && (
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Sparkles size={16} color={accentColor} />
                <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Smart Insights</h2>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, color: 'var(--ink)' }}>
                {smartInsights.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 11. Payment Methods & Largest Transactions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Payment Methods</h2>
                <CreditCard size={17} color="var(--muted)" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {paymentBreakdown.map((pm) => (
                  <div key={pm.method} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>{pm.method}</div>
                    <div className="tnum" style={{ fontSize: 13.5, color: 'var(--muted)' }}>{formatCurrency(pm.amount)} · {pm.percent.toFixed(1)}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>Largest Transactions</h2>
                <ArrowUpRight size={17} color="var(--muted)" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topExpenses.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => openExpenseDetail?.(exp)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-control)',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line-subtle)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {exp.title || exp.category}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{exp.category} · {formatDate(exp.date)}</div>
                    </div>
                    <div className="tnum" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>{formatCurrency(exp.amount)}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
