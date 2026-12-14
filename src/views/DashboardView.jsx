import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Tooltip,
  Legend,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { Plus, ArrowRight, Check, Zap, FileText } from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import {
  computeBudgetRunway,
  generateMarginInsight,
  getFrequentQuickAdds,
} from '../utils/runwayUtils';
import { ContextRail } from '../components/shell/ContextRail';
import { EmptyState } from '../components/EmptyState';
import { useCountUp } from '../hooks/useCountUp';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Tooltip,
  Legend
);

export const DashboardView = () => {
  const {
    getGreeting,
    expenses,
    todos,
    monthlyBudget,
    todayExpensesTotal,
    taskCompletionPercent,
    openAddExpenseModal,
    openExpenseDetail,
    openAddTaskModal,
    openEditTaskModal,
    setIsBudgetModalOpen,
    setIsReportModalOpen,
    setActivePage,
    addExpense,
    toggleTodoCompleted,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
    runway,
  } = useApp();

  const isDark = theme === 'dark';
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentMonthKey = todayStr.substring(0, 7);
  const currentDayOfMonth = now.getDate();

  const dateFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  // Month selector options (current month + any month with recorded expenses)
  const monthOptions = useMemo(() => {
    const keys = new Set([currentMonthKey]);
    expenses.forEach(e => {
      if (e.date && /^\d{4}-\d{2}/.test(e.date)) {
        keys.add(e.date.substring(0, 7));
      }
    });
    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map(key => {
        const [y, m] = key.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
        return { key, label };
      });
  }, [expenses, currentMonthKey]);

  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const activeMonthKey = monthOptions.some(m => m.key === selectedMonthKey) ? selectedMonthKey : currentMonthKey;

  const [selYear, selMonthNum] = activeMonthKey.split('-').map(Number);
  const isCurrentMonth = activeMonthKey === currentMonthKey;
  const daysInMonth = new Date(selYear, selMonthNum, 0).getDate();
  const activeDayLimit = isCurrentMonth ? currentDayOfMonth : daysInMonth;

  const selDateObj = new Date(selYear, selMonthNum - 1, 1);
  const monthName = selDateObj.toLocaleDateString('en-IN', { month: 'long' });
  const monthShort = selDateObj.toLocaleDateString('en-IN', { month: 'short' });

  const monthRunway = useMemo(
    () => (isCurrentMonth ? runway : computeBudgetRunway({ expenses, monthlyBudget, monthPrefix: activeMonthKey })),
    [isCurrentMonth, runway, expenses, monthlyBudget, activeMonthKey]
  );

  const animatedRunwayDays = useCountUp(monthRunway.runwayDays, 220);
  const animatedTodaySpend = useCountUp(todayExpensesTotal, 200);

  const monthTotal = monthRunway.monthSpent;
  const dailyAvg = Math.round(monthRunway.currentDailyPace);
  const budgetUsedPct = monthlyBudget > 0 ? Math.min(Math.round((monthTotal / monthlyBudget) * 100), 999) : null;
  const safePacePerDay = monthlyBudget > 0 ? Math.round(monthlyBudget / daysInMonth) : dailyAvg;

  const pendingTodos = useMemo(() => todos.filter(t => !t.completed), [todos]);
  const totalTasks = todos.length;
  const doneTasks = totalTasks - pendingTodos.length;
  const todayTransactions = useMemo(() => expenses.filter(e => e.date === todayStr), [expenses, todayStr]);

  // Next deadline
  const nextTask = useMemo(() => {
    const sorted = [...pendingTodos]
      .filter(t => t.dueDate && t.dueDate >= todayStr)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return sorted[0];
  }, [pendingTodos, todayStr]);

  const formatRelativeDays = (dateStr) => {
    if (!dateStr) return '';
    const diff = Math.ceil((new Date(dateStr + 'T00:00:00') - new Date(todayStr + 'T00:00:00')) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Due today';
    if (diff === 1) return 'Due tomorrow';
    return `In ${diff} days`;
  };

  // Daily bar series + peak day + zero-spend days
  const { dailySeries, highestDay, zeroDays } = useMemo(() => {
    let highest = { day: 1, amount: 0 };
    const zeroList = [];
    const series = Array.from({ length: activeDayLimit }, (_, i) => {
      const day = i + 1;
      const key = `${activeMonthKey}-${String(day).padStart(2, '0')}`;
      const amt = expenses
        .filter(e => e.date === key)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      if (amt > highest.amount) highest = { day, amount: amt };
      if (amt === 0) zeroList.push(day);
      return { day, amount: amt, isToday: isCurrentMonth && day === currentDayOfMonth };
    });
    return { dailySeries: series, highestDay: highest, zeroDays: zeroList };
  }, [expenses, activeDayLimit, activeMonthKey, isCurrentMonth, currentDayOfMonth]);

  // Chart.js Theme Tokens (high contrast in both Paper & Ink themes)
  const paletteInk = isDark ? '#F1EBDD' : '#1D1B16';
  const paletteMuted = isDark ? '#B2AB9B' : '#595347';
  const paletteLine = isDark ? '#38342B' : '#D5C9B2';
  const paletteAccent = isDark ? '#E8A24A' : '#9E3F0C';
  const paletteBarMuted = isDark ? '#4A453A' : '#CFC5B1';

  const chartData = useMemo(() => ({
    labels: dailySeries.map(d => String(d.day)),
    datasets: [
      {
        type: 'bar',
        label: 'Daily spend',
        data: dailySeries.map(d => d.amount),
        backgroundColor: dailySeries.map(d => (d.isToday ? paletteAccent : paletteBarMuted)),
        borderRadius: 4,
        borderSkipped: false,
        maxBarThickness: 18,
      },
      ...(monthlyBudget > 0
        ? [
            {
              type: 'line',
              label: `Safe pace (${formatCurrency(safePacePerDay)}/day)`,
              data: dailySeries.map(() => safePacePerDay),
              borderColor: paletteAccent,
              borderWidth: 1.5,
              borderDash: [5, 4],
              pointRadius: 0,
              fill: false,
            },
          ]
        : []),
    ],
  }), [dailySeries, monthlyBudget, safePacePerDay, paletteAccent, paletteBarMuted, formatCurrency]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#25221B' : '#FBF8F1',
        titleColor: paletteInk,
        bodyColor: paletteInk,
        borderColor: paletteLine,
        borderWidth: 1,
        padding: 10,
        callbacks: {
          title: items => `Day ${items[0]?.label} ${monthShort}`,
          label: ctx => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: paletteLine },
        ticks: {
          color: paletteMuted,
          font: { size: 11 },
          autoSkip: true,
          maxTicksLimit: 8,
          maxRotation: 0,
        },
      },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: paletteLine },
        ticks: {
          color: paletteMuted,
          font: { size: 11 },
          maxTicksLimit: 5,
          callback: val => formatCurrency(val),
        },
      },
    },
  }), [isDark, paletteInk, paletteLine, paletteMuted, monthShort, formatCurrency]);

  // Stacked Category Breakdown for active month
  const categoryBreakdown = useMemo(() => {
    const map = {};
    monthRunway.monthExpenses.forEach(exp => {
      const cat = exp.category || 'Other';
      map[cat] = (map[cat] || 0) + Number(exp.amount || 0);
    });
    return Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        pct: monthTotal > 0 ? Math.round((amount / monthTotal) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthRunway.monthExpenses, monthTotal]);

  const topCat = categoryBreakdown[0];
  const projectedEndTotal = dailyAvg * daysInMonth;
  const projectedDiff = monthlyBudget > 0 ? monthlyBudget - projectedEndTotal : 0;

  // Recent transactions (up to 4 from active month, falling back to overall recent)
  const recentSource = monthRunway.monthExpenses.length > 0 ? monthRunway.monthExpenses : expenses;
  const recentTransactions = useMemo(
    () =>
      [...recentSource]
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        .slice(0, 4),
    [recentSource]
  );

  // Quick-add templates from frequent past expenses
  const quickAdds = useMemo(() => getFrequentQuickAdds(expenses, 4), [expenses]);

  // Priority tasks for context rail
  const railTasks = useMemo(
    () =>
      [...pendingTodos]
        .sort((a, b) => {
          const order = { High: 1, Medium: 2, Low: 3 };
          return (order[a.priority] || 4) - (order[b.priority] || 4);
        })
        .slice(0, 4),
    [pendingTodos]
  );

  // Unified Margin + Analytical Insights (non-repetitive)
  const marginLeadInsight = useMemo(
    () =>
      isCurrentMonth
        ? generateMarginInsight({
            runway: monthRunway,
            expenses,
            todos,
            formatCurrency,
          })
        : monthTotal === 0
          ? `No entries recorded for ${monthName} ${selYear}.`
          : `Closed ${monthName} ${selYear} at ${formatCurrency(monthTotal)} across ${monthRunway.monthExpenses.length} entries.`,
    [isCurrentMonth, monthRunway, expenses, todos, formatCurrency, monthTotal, monthName, selYear]
  );

  const formatTimeLabel = (exp) => {
    if (exp.createdAt) {
      const d = new Date(exp.createdAt);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
      }
    }
    return exp.date === todayStr ? 'Today' : formatDate(exp.date);
  };

  return (
    <>
      <div className="ledger-primary-col" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ── Unified Greeting & Month Controls Header ── */}
        <div className="margin-rule-bottom overview-header">
          <div style={{ minWidth: 0 }}>
            <div className="label-caps" style={{ marginBottom: 4 }}>
              {isCurrentMonth ? dateFormatted : `1–${activeDayLimit} ${monthName} ${selYear}`}
            </div>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                fontWeight: 500,
                letterSpacing: '-0.025em',
                color: 'var(--ink)',
                lineHeight: 1.15,
                margin: 0,
              }}
            >
              {getGreeting()}.
            </h1>
          </div>

          <div className="overview-header-actions">
            <select
              className="ledger-input overview-month-select"
              value={activeMonthKey}
              onChange={e => setSelectedMonthKey(e.target.value)}
              aria-label="Select month for overview and analytics"
              style={{ minHeight: 38, cursor: 'pointer' }}
            >
              {monthOptions.map(opt => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="btn btn-secondary btn-compact"
            >
              <FileText size={14} />
              <span>Report</span>
            </button>

            <button
              type="button"
              onClick={() => openAddTaskModal()}
              className="btn btn-secondary btn-compact hidden sm:inline-flex"
            >
              <Plus size={14} />
              <span>Add task</span>
            </button>
          </div>
        </div>

        {/* ── Mobile Quick Pulse (< 640px): Today's Spend + Next Deadline ── */}
        <div className="grid sm:hidden grid-cols-2 gap-3">
          <div className="ledger-card" style={{ padding: 14 }}>
            <div className="label-caps" style={{ marginBottom: 4 }}>Today&apos;s spend</div>
            <div className="font-display tnum" style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
              {formatCurrency(animatedTodaySpend)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              {todayTransactions.length} {todayTransactions.length === 1 ? 'entry' : 'entries'} today
            </div>
          </div>

          <div className="ledger-card" style={{ padding: 14, minWidth: 0 }}>
            <div className="label-caps" style={{ marginBottom: 4 }}>Next deadline</div>
            {nextTask ? (
              <button
                type="button"
                onClick={() => openEditTaskModal(nextTask)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  width: '100%',
                  minWidth: 0,
                }}
              >
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {nextTask.title}
                </div>
                <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 500, marginTop: 4 }}>
                  {formatRelativeDays(nextTask.dueDate)}
                </div>
              </button>
            ) : (
              <div className="font-display" style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--muted)' }}>
                All clear.
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Context Rail for Tablet (640-1279px) */}
        <ContextRail title="Notebook summary & quick actions" collapsibleOnly>
          <ContextRailContent
            todayExpensesTotal={animatedTodaySpend}
            todayCount={todayTransactions.length}
            nextTask={nextTask}
            formatRelativeDays={formatRelativeDays}
            quickAdds={quickAdds}
            railTasks={railTasks}
            addExpense={addExpense}
            todayStr={todayStr}
            toggleTodoCompleted={toggleTodoCompleted}
            openEditTaskModal={openEditTaskModal}
            setActivePage={setActivePage}
            formatCurrency={formatCurrency}
            theme={theme}
            customCategories={customCategories}
          />
        </ContextRail>

        {/* ── 1. UNIFIED BUDGET RUNWAY & MONTHLY SUMMARY ── */}
        <section className="ledger-card" aria-label="Budget summary and monthly statistics">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="label-caps">
              {isCurrentMonth ? 'Budget Runway & Monthly Summary' : `${monthName} ${selYear} Summary`}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {monthlyBudget > 0 && isCurrentMonth && (
                <span className="tnum" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  {monthRunway.daysRemainingInMonth} {monthRunway.daysRemainingInMonth === 1 ? 'day' : 'days'} left
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsBudgetModalOpen(true)}
                className="btn btn-secondary btn-compact"
              >
                {monthlyBudget > 0 ? 'Adjust budget' : 'Set budget'}
              </button>
            </div>
          </div>

          {monthlyBudget <= 0 ? (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-control)',
                border: '1px dashed var(--line)',
                background: 'var(--bg)',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span className="font-display" style={{ fontSize: 14, fontStyle: 'italic', color: 'var(--muted)' }}>
                Set a monthly allowance to unlock daily runway and safe spending pace.
              </span>
              <button
                type="button"
                onClick={() => setIsBudgetModalOpen(true)}
                className="btn btn-primary btn-compact"
              >
                Set monthly budget
              </button>
            </div>
          ) : (
            <>
              {/* Hero Runway Readout */}
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <span
                    className="font-display tnum"
                    style={{
                      fontSize: 'clamp(2rem, 4vw, 2.75rem)',
                      fontWeight: 600,
                      letterSpacing: '-0.03em',
                      color: monthRunway.remainingBudget < 0 ? 'var(--danger)' : 'var(--ink)',
                      lineHeight: 1,
                    }}
                  >
                    {isCurrentMonth
                      ? (monthRunway.remainingBudget <= 0 ? '0 days' : `${animatedRunwayDays} days`)
                      : `${budgetUsedPct ?? 0}%`}
                  </span>
                  <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>
                    {isCurrentMonth
                      ? (monthRunway.remainingBudget < 0
                          ? 'over monthly budget'
                          : monthRunway.runwayDays >= monthRunway.daysRemainingInMonth
                            ? 'funded through month end'
                            : 'funded at current pace')
                      : (monthRunway.remainingBudget < 0
                          ? `over ${formatCurrency(monthlyBudget)} ceiling`
                          : `of ${formatCurrency(monthlyBudget)} ceiling used`)}
                  </span>
                </div>
                {isCurrentMonth && budgetUsedPct !== null && (
                  <span
                    className="tnum"
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: budgetUsedPct > 100 ? 'var(--danger)' : 'var(--accent)',
                    }}
                  >
                    {budgetUsedPct}% of {formatCurrency(monthlyBudget)} used
                  </span>
                )}
              </div>

              {/* 31-Segment (Days in Month) Runway Bar */}
              <div style={{ marginBottom: 18 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${monthRunway.segments.length}, minmax(0, 1fr))`,
                    gap: 2,
                    height: 14,
                    alignItems: 'stretch',
                  }}
                  role="img"
                  aria-label={`${monthRunway.segments.filter(s => s.status === 'spent').length} elapsed days, ${monthRunway.segments.filter(s => s.status === 'funded').length} funded days, ${monthRunway.segments.filter(s => s.status === 'unfunded').length} unfunded days`}
                >
                  {monthRunway.segments.map((seg, i) => {
                    const isSpent = seg.status === 'spent';
                    const isFunded = seg.status === 'funded';
                    return (
                      <div
                        key={seg.day}
                        className="runway-segment-anim"
                        title={`Day ${seg.day}: ${seg.amount > 0 ? formatCurrency(seg.amount) : seg.status}`}
                        style={{
                          animationDelay: `${Math.min(i * 6, 180)}ms`,
                          borderRadius: 4,
                          background: isSpent
                            ? 'var(--ink)'
                            : isFunded
                              ? 'var(--accent)'
                              : 'transparent',
                          border: isSpent || isFunded ? 'none' : '1px dashed var(--line)',
                          outline: seg.isToday ? '2px solid var(--accent)' : 'none',
                          outlineOffset: 1,
                        }}
                      />
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 10, fontSize: 11.5, color: 'var(--muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--ink)', display: 'inline-block' }} />
                    {isCurrentMonth ? 'Elapsed days' : 'Month days'}
                  </span>
                  {isCurrentMonth && (
                    <>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent)', display: 'inline-block' }} />
                        Funded runway
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, border: '1px dashed var(--line)', display: 'inline-block' }} />
                        Unfunded days
                      </span>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Unified 4-Metric Monthly Statistics Strip */}
          <div className="overview-kpi-grid" style={{ paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <div>
              <div className="label-caps" style={{ marginBottom: 4 }}>Month spent</div>
              <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
                {formatCurrency(monthTotal)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                {monthRunway.monthExpenses.length} {monthRunway.monthExpenses.length === 1 ? 'entry' : 'entries'}
              </div>
            </div>

            <div>
              <div className="label-caps" style={{ marginBottom: 4 }}>
                {monthlyBudget > 0 && monthRunway.remainingBudget < 0 ? 'Over budget' : 'Remaining'}
              </div>
              <div
                className="font-display tnum"
                style={{
                  fontSize: '1.375rem',
                  fontWeight: 600,
                  color: monthlyBudget > 0 && monthRunway.remainingBudget < 0 ? 'var(--danger)' : 'var(--success)',
                  lineHeight: 1.15,
                }}
              >
                {monthlyBudget > 0 ? formatCurrency(Math.abs(monthRunway.remainingBudget)) : '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                {monthlyBudget > 0
                  ? `Safe ${formatCurrency(Math.round(monthRunway.safeDailySpend))}/day`
                  : 'No ceiling set'}
              </div>
            </div>

            <div>
              <div className="label-caps" style={{ marginBottom: 4 }}>Daily pace</div>
              <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
                {formatCurrency(dailyAvg)}
                <span style={{ fontSize: 12, fontFamily: 'var(--font-ui)', color: 'var(--muted)', fontWeight: 400 }}>/day</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                {highestDay.amount > 0 ? `Peak ${formatCurrency(highestDay.amount)} (${highestDay.day} ${monthShort})` : 'No spending yet'}
              </div>
            </div>

            <div>
              <div className="label-caps" style={{ marginBottom: 4 }}>Tasks done</div>
              <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
                {doneTasks} / {totalTasks}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                {taskCompletionPercent}% completion
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. SPENDING TRENDS (Chart.js Daily Spend vs Safe Pace) ── */}
        <section className="ledger-card" aria-label="Daily spending trends chart">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <span className="label-caps">Daily Spending Trends</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12, color: 'var(--muted)' }}>
              {isCurrentMonth && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: 'var(--accent)', display: 'inline-block' }} />
                  <span>Today</span>
                </span>
              )}
              {monthlyBudget > 0 && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 16, borderTop: '2px dashed var(--accent)', display: 'inline-block' }} />
                  <span>Safe pace {formatCurrency(safePacePerDay)}/day</span>
                </span>
              )}
            </div>
          </div>

          <div className="overview-chart-box">
            <Chart type="bar" data={chartData} options={chartOptions} />
          </div>
        </section>

        {/* ── 3. CATEGORY BREAKDOWN ── */}
        <section className="ledger-card" aria-label="Category breakdown">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 }}>
            <span className="label-caps">Category Breakdown</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              {categoryBreakdown.length} active
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="font-display" style={{ fontSize: 14, fontStyle: 'italic', color: 'var(--muted)', padding: '8px 0' }}>
              No expenses recorded in {monthName} {selYear}.
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  width: '100%',
                  height: 14,
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: '1px solid var(--line)',
                  marginBottom: 16,
                }}
                role="img"
                aria-label="Category spending distribution bar"
              >
                {categoryBreakdown.map(item => (
                  <div
                    key={item.name}
                    title={`${item.name}: ${formatCurrency(item.amount)} (${item.pct}%)`}
                    style={{
                      width: `${Math.max(item.pct, 2)}%`,
                      background: getCategoryColor(item.name, theme, customCategories),
                      borderRight: '1px solid var(--surface)',
                    }}
                  />
                ))}
              </div>

              <div className="overview-category-grid">
                {categoryBreakdown.map(item => (
                  <div
                    key={item.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 11px',
                      borderRadius: 10,
                      background: 'var(--bg)',
                      border: '1px solid var(--line-subtle)',
                      minWidth: 0,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500, color: 'var(--ink)', minWidth: 0 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', background: getCategoryColor(item.name, theme, customCategories), flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                    </span>
                    <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                      {formatCurrency(item.amount)} <span style={{ color: 'var(--muted)', fontWeight: 400 }}>{item.pct}%</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* ── 4. RECENT TRANSACTIONS ── */}
        <section className="ledger-card" aria-label="Recent transactions">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 10 }}>
            <span className="label-caps">
              {monthRunway.monthExpenses.length > 0 ? `Recent Entries · ${monthShort}` : 'Recent Entries'}
            </span>
            <button
              type="button"
              onClick={() => setActivePage('expenses')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: 'transparent',
                border: 'none',
                color: 'var(--accent)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                padding: '6px 8px',
                minHeight: 36,
              }}
            >
              <span>All expenses</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              description="Your notebook page is still blank today."
              actionLabel="Record first expense"
              onAction={() => openAddExpenseModal()}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {recentTransactions.map((exp, idx) => {
                const catColor = getCategoryColor(exp.category, theme, customCategories);
                return (
                  <button
                    key={exp.id || idx}
                    type="button"
                    onClick={() => openExpenseDetail(exp)}
                    className="row-hover"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      width: '100%',
                      minHeight: 54,
                      padding: '10px 8px',
                      border: 'none',
                      borderBottom: idx < recentTransactions.length - 1 ? '1px solid var(--line-subtle)' : 'none',
                      borderRadius: 10,
                      background: 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: catColor,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {exp.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {exp.category || 'Other'} · {exp.paymentMethod || 'UPI'}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="font-display tnum" style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                        {formatCurrency(exp.amount)}
                      </div>
                      <div className="tnum" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {exp.date === todayStr ? `Today · ${formatTimeLabel(exp)}` : formatDate(exp.date)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ── 5. FINANCIAL INSIGHTS (Unified Margin + Daily Observations) ── */}
        <section
          className="ledger-card"
          aria-label="Financial insights"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="label-caps">Financial Insights</div>

          <div className="margin-rule-left">
            <p
              className="font-display"
              style={{
                fontSize: '1rem',
                fontStyle: 'italic',
                fontWeight: 500,
                color: 'var(--ink)',
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              “{marginLeadInsight}”
            </p>
          </div>

          {monthTotal > 0 && monthlyBudget > 0 && (
            <div className="margin-rule-left">
              <p className="font-display" style={{ fontSize: 14.5, fontStyle: 'italic', color: 'var(--ink)', lineHeight: 1.5, margin: 0 }}>
                {projectedDiff >= 0
                  ? `At ${formatCurrency(dailyAvg)}/day, ${monthName} projects to ${formatCurrency(projectedEndTotal)} — leaving ${formatCurrency(projectedDiff)} under your limit.`
                  : `At ${formatCurrency(dailyAvg)}/day, ${monthName} is pacing ${formatCurrency(Math.abs(projectedDiff))} above your monthly ceiling.`}
              </p>
            </div>
          )}

          {topCat && (
            <div className="margin-rule-left">
              <p className="font-display" style={{ fontSize: 14.5, fontStyle: 'italic', color: 'var(--ink)', lineHeight: 1.5, margin: 0 }}>
                {topCat.name} leads your ledger at {topCat.pct}% ({formatCurrency(topCat.amount)}). Trimming a quarter returns {formatCurrency(Math.round(topCat.amount * 0.25))}.
              </p>
            </div>
          )}

          <div className="margin-rule-left">
            <p className="font-display" style={{ fontSize: 14.5, fontStyle: 'italic', color: 'var(--ink)', lineHeight: 1.5, margin: 0 }}>
              {zeroDays.length > 0
                ? `${zeroDays.length} zero-spend ${zeroDays.length === 1 ? 'day' : 'days'} recorded (${zeroDays.slice(0, 4).join(', ')} ${monthShort}).`
                : `You recorded entries on every elapsed day of ${monthName}.`}
            </p>
          </div>
        </section>

        {/* Mobile Quick Repeat + Pending Tasks (< 640px) */}
        <div className="flex sm:hidden flex-col gap-3">
          <MobileActionCards
            quickAdds={quickAdds}
            railTasks={railTasks}
            addExpense={addExpense}
            todayStr={todayStr}
            toggleTodoCompleted={toggleTodoCompleted}
            openEditTaskModal={openEditTaskModal}
            setActivePage={setActivePage}
            formatCurrency={formatCurrency}
            theme={theme}
            customCategories={customCategories}
          />
        </div>
      </div>

      {/* Desktop Right Context Rail (>= 1280px) */}
      <ContextRail title="Notebook summary" desktopOnly>
        <ContextRailContent
          todayExpensesTotal={animatedTodaySpend}
          todayCount={todayTransactions.length}
          nextTask={nextTask}
          formatRelativeDays={formatRelativeDays}
          quickAdds={quickAdds}
          railTasks={railTasks}
          addExpense={addExpense}
          todayStr={todayStr}
          toggleTodoCompleted={toggleTodoCompleted}
          openEditTaskModal={openEditTaskModal}
          setActivePage={setActivePage}
          formatCurrency={formatCurrency}
          theme={theme}
          customCategories={customCategories}
        />
      </ContextRail>
    </>
  );
};

const MobileActionCards = ({
  quickAdds,
  railTasks,
  addExpense,
  todayStr,
  toggleTodoCompleted,
  openEditTaskModal,
  setActivePage,
  formatCurrency,
  theme,
  customCategories,
}) => (
  <>
    {quickAdds.length > 0 && (
      <div className="ledger-card" style={{ padding: 16 }}>
        <div className="label-caps" style={{ marginBottom: 10 }}>Quick repeat</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {quickAdds.map((tpl, idx) => {
            const dot = getCategoryColor(tpl.category, theme, customCategories);
            return (
              <button
                key={`${tpl.title}-${idx}`}
                type="button"
                onClick={() =>
                  addExpense({
                    title: tpl.title,
                    amount: tpl.amount,
                    category: tpl.category,
                    paymentMethod: tpl.paymentMethod,
                    date: todayStr,
                  })
                }
                className="ledger-chip"
                style={{ minHeight: 38, padding: '0 10px', fontSize: 12 }}
                title={`Log ${tpl.title} (${formatCurrency(tpl.amount)})`}
              >
                <Zap size={11} color={dot} />
                <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>{tpl.title}</span>
                <span className="tnum" style={{ color: 'var(--muted)' }}>{formatCurrency(tpl.amount)}</span>
              </button>
            );
          })}
        </div>
      </div>
    )}

    <div className="ledger-card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span className="label-caps">Pending tasks</span>
        <button
          type="button"
          onClick={() => setActivePage('todos')}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--accent)',
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            padding: '4px 6px',
            minHeight: 36,
          }}
        >
          View all
        </button>
      </div>

      {railTasks.length === 0 ? (
        <div className="font-display" style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--muted)' }}>
          Nothing pending right now.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {railTasks.map(todo => (
            <div
              key={todo.id}
              className="row-hover"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '2px 0',
                borderRadius: 8,
              }}
            >
              <button
                type="button"
                onClick={() => toggleTodoCompleted(todo.id)}
                aria-label={`Mark "${todo.title}" completed`}
                className="task-check-hit"
              >
                <span className={`task-check-box${todo.completed ? ' checked' : ''}`}>
                  {todo.completed && <Check size={12} strokeWidth={2.6} />}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openEditTaskModal(todo)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 40,
                  background: 'transparent',
                  border: 'none',
                  padding: '4px 0',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontSize: 13.5,
                  color: todo.completed ? 'var(--muted)' : 'var(--ink)',
                  textDecoration: todo.completed ? 'line-through' : 'none',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {todo.title}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  </>
);

const ContextRailContent = ({
  todayExpensesTotal,
  todayCount,
  nextTask,
  formatRelativeDays,
  quickAdds,
  railTasks,
  addExpense,
  todayStr,
  toggleTodoCompleted,
  openEditTaskModal,
  setActivePage,
  formatCurrency,
  theme,
  customCategories,
}) => (
  <>
    {/* Today's Spend */}
    <div className="ledger-card" style={{ padding: 16 }}>
      <div className="label-caps" style={{ marginBottom: 6 }}>Today&apos;s spend</div>
      <div className="font-display tnum" style={{ fontSize: 26, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
        {formatCurrency(todayExpensesTotal)}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
        {todayCount} {todayCount === 1 ? 'entry' : 'entries'} today
      </div>
    </div>

    {/* Next Deadline */}
    <div className="ledger-card" style={{ padding: 16 }}>
      <div className="label-caps" style={{ marginBottom: 6 }}>Next deadline</div>
      {nextTask ? (
        <button
          type="button"
          onClick={() => openEditTaskModal(nextTask)}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            textAlign: 'left',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {nextTask.title}
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 500, marginTop: 4 }}>
            {formatRelativeDays(nextTask.dueDate)} · {nextTask.priority} priority
          </div>
        </button>
      ) : (
        <div className="font-display" style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--muted)' }}>
          All deadlines clear.
        </div>
      )}
    </div>

    <MobileActionCards
      quickAdds={quickAdds}
      railTasks={railTasks}
      addExpense={addExpense}
      todayStr={todayStr}
      toggleTodoCompleted={toggleTodoCompleted}
      openEditTaskModal={openEditTaskModal}
      setActivePage={setActivePage}
      formatCurrency={formatCurrency}
      theme={theme}
      customCategories={customCategories}
    />
  </>
);
