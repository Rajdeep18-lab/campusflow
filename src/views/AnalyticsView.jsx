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
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { computeBudgetRunway, generateMarginInsight } from '../utils/runwayUtils';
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

  const filteredExpenses = useMemo(() => {
    if (rangeMode === 'all') return expenses;
    if (rangeMode === 'month') {
      return expenses.filter((e) => e.date?.startsWith(activeMonthKey));
    }
    const days = rangeMode === '7d' ? 7 : 30;
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffStr = getLocalDateStr(cutoff);
    return expenses.filter((e) => e.date && e.date >= cutoffStr && e.date <= todayStr);
  }, [expenses, rangeMode, activeMonthKey, todayStr]);

  const totalSpent = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filteredExpenses]
  );

  // Daily breakdown for chart & stats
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

  // Top 5 expenses in range
  const topExpenses = useMemo(
    () =>
      [...filteredExpenses]
        .sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
        .slice(0, 5),
    [filteredExpenses]
  );

  // Runway / Margin insight for selected month
  const monthRunway = useMemo(() => {
    return computeBudgetRunway(expenses, monthlyBudget, now);
  }, [expenses, monthlyBudget]);

  const marginInsight = useMemo(() => {
    return generateMarginInsight(expenses, monthlyBudget, now);
  }, [expenses, monthlyBudget]);

  // Chart colors from theme
  const inkColor = isDark ? '#F3F4F6' : '#1D1B16';
  const mutedColor = isDark ? '#A1AAB8' : '#595347';
  const gridColor = isDark ? 'rgba(43, 52, 68, 0.65)' : 'rgba(213, 201, 178, 0.55)';
  const accentColor = isDark ? '#F2B84B' : '#9E3F0C';
  const barBg = isDark ? 'rgba(242, 184, 75, 0.78)' : 'rgba(158, 63, 12, 0.78)';

  // Trend chart data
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
          borderColor: isDark ? '#7FC8A0' : '#2F6B4F',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 2,
          tension: 0.3,
          yAxisID: 'y1',
        },
      ],
    };
  }, [dailyStats, barBg, isDark]);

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
          labels: {
            color: mutedColor,
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            font: { size: 12 },
          },
        },
        tooltip: {
          backgroundColor: isDark ? '#1D2430' : '#FBF8F1',
          titleColor: inkColor,
          bodyColor: inkColor,
          borderColor: isDark ? '#2B3444' : '#D5C9B2',
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: mutedColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        },
        y: {
          position: 'left',
          grid: { color: gridColor },
          ticks: {
            color: mutedColor,
            callback: (val) => formatCurrency(val),
          },
        },
        y1: {
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: {
            color: isDark ? '#7FC8A0' : '#2F6B4F',
            callback: (val) => formatCurrency(val),
          },
        },
      },
    }),
    [mutedColor, gridColor, inkColor, isDark, formatCurrency]
  );

  const doughnutData = useMemo(
    () => ({
      labels: categoryBreakdown.map((c) => c.category),
      datasets: [
        {
          data: categoryBreakdown.map((c) => c.amount),
          backgroundColor: categoryBreakdown.map((c) => c.color),
          borderColor: isDark ? '#171C26' : '#FBF8F1',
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
          backgroundColor: isDark ? '#1D2430' : '#FBF8F1',
          titleColor: inkColor,
          bodyColor: inkColor,
          borderColor: isDark ? '#2B3444' : '#D5C9B2',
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: '1.625rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--ink)',
            }}
          >
            Financial Analytics
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--muted)' }}>
            Detailed spending trends, category distribution, and budget insights
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setIsReportModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <FileText size={15} />
            <span>Export Report</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => openAddExpenseModal()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="ledger-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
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
                  transition: 'all 150ms ease',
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
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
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
          {/* Summary KPI Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 14,
            }}
          >
            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>
                Total Spent ({filteredExpenses.length} txns)
              </div>
              <div className="font-display tnum" style={{ fontSize: '1.625rem', fontWeight: 600, color: 'var(--ink)' }}>
                {formatCurrency(totalSpent)}
              </div>
              {budgetUtilPct !== null && (
                <div style={{ fontSize: 12, color: budgetUtilPct > 100 ? 'var(--danger)' : 'var(--success)', marginTop: 4 }}>
                  {budgetUtilPct}% of {formatCurrency(monthlyBudget)} budget
                </div>
              )}
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>
                Daily Average (Active Days)
              </div>
              <div className="font-display tnum" style={{ fontSize: '1.625rem', fontWeight: 600, color: 'var(--ink)' }}>
                {formatCurrency(dailyStats.avgPerActiveDay)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                Across {dailyStats.sortedDates.length} active day{dailyStats.sortedDates.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>
                Highest Spend Day
              </div>
              <div className="font-display tnum" style={{ fontSize: '1.625rem', fontWeight: 600, color: 'var(--ink)' }}>
                {formatCurrency(dailyStats.highestAmount)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                {dailyStats.highestDay ? formatDate(dailyStats.highestDay) : '—'}
              </div>
            </div>

            <div className="ledger-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 6 }}>
                Top Category
              </div>
              <div className="font-display" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)' }}>
                {categoryBreakdown[0]?.category || '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                {categoryBreakdown[0]
                  ? `${formatCurrency(categoryBreakdown[0].amount)} (${categoryBreakdown[0].percent.toFixed(1)}%)`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Insight Banner */}
          {marginInsight && (
            <div
              className="ledger-card"
              style={{
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: 'var(--surface-2)',
              }}
            >
              {monthRunway?.isOverBudget ? (
                <TrendingDown size={18} color="var(--danger)" style={{ flexShrink: 0 }} />
              ) : (
                <TrendingUp size={18} color="var(--success)" style={{ flexShrink: 0 }} />
              )}
              <div style={{ fontSize: 13.5, color: 'var(--ink)', lineHeight: 1.45 }}>
                {marginInsight}
              </div>
            </div>
          )}

          {/* Charts Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 16,
            }}
          >
            {/* Daily Trend Chart */}
            <div className="ledger-card" style={{ padding: 18, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                    Spending Trend
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                    Daily spend vs. cumulative total
                  </p>
                </div>
                <Wallet size={17} color={accentColor} />
              </div>
              <div style={{ height: 260, width: '100%', position: 'relative' }}>
                <Chart type="bar" data={trendChartData} options={trendChartOptions} />
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="ledger-card" style={{ padding: 18, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                    Category Breakdown
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                    Share of total spending
                  </p>
                </div>
                <PieChart size={17} color={accentColor} />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                <div style={{ height: 200, position: 'relative' }}>
                  <Doughnut data={doughnutData} options={doughnutOptions} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {categoryBreakdown.map((item) => (
                    <div key={item.category}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                          marginBottom: 4,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', fontWeight: 500 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: item.color,
                              flexShrink: 0,
                            }}
                          />
                          {item.category}
                        </span>
                        <span className="tnum" style={{ color: 'var(--muted)' }}>
                          {formatCurrency(item.amount)} ({item.percent.toFixed(0)}%)
                        </span>
                      </div>
                      <div
                        style={{
                          height: 6,
                          borderRadius: 999,
                          background: 'var(--surface-2)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.min(100, item.percent)}%`,
                            background: item.color,
                            borderRadius: 999,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Payment Methods & Top Expenses */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {/* Payment Methods */}
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                  Payment Methods
                </h2>
                <CreditCard size={17} color="var(--muted)" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {paymentBreakdown.map((pm) => (
                  <div key={pm.method} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>{pm.method}</div>
                    <div className="tnum" style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                      {formatCurrency(pm.amount)} · {pm.percent.toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Expenses */}
            <div className="ledger-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                  Largest Expenses
                </h2>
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
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: 'var(--ink)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {exp.title || exp.category}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {exp.category} · {formatDate(exp.date)}
                      </div>
                    </div>
                    <div className="tnum" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                      {formatCurrency(exp.amount)}
                    </div>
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
