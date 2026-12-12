import React, { useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement,
  Tooltip,
  Legend
);

export const AnalyticsView = () => {
  const {
    expenses,
    todos,
    monthlyBudget,
    taskCompletionPercent,
    formatCurrency,
    setIsReportModalOpen,
    customCategories,
    theme,
  } = useApp();

  const isDark = theme === 'dark';
  const todayStr = getLocalDateStr();
  const currentMonthKey = todayStr.substring(0, 7);
  const currentDayOfMonth = new Date().getDate();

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

  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const activeMonthKey = monthOptions.some((m) => m.key === selectedMonthKey)
    ? selectedMonthKey
    : currentMonthKey;

  const [selYear, selMonthNum] = activeMonthKey.split('-').map(Number);
  const isCurrentMonth = activeMonthKey === currentMonthKey;
  const daysInMonth = new Date(selYear, selMonthNum, 0).getDate();
  const activeDayLimit = isCurrentMonth ? currentDayOfMonth : daysInMonth;

  const selDateObj = new Date(selYear, selMonthNum - 1, 1);
  const monthName = selDateObj.toLocaleDateString('en-IN', { month: 'long' });
  const monthShort = selDateObj.toLocaleDateString('en-IN', { month: 'short' });

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date && e.date.startsWith(activeMonthKey)),
    [expenses, activeMonthKey]
  );

  const monthTotal = useMemo(
    () => monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [monthExpenses]
  );

  const dailyAvg = activeDayLimit > 0 ? Math.round(monthTotal / activeDayLimit) : 0;
  const safePaceTarget =
    monthlyBudget > 0 ? Math.round(monthlyBudget / daysInMonth) : dailyAvg;
  const budgetUsedPct =
    monthlyBudget > 0 ? Math.round((monthTotal / monthlyBudget) * 100) : null;

  const totalTasks = todos.length;
  const doneTasks = todos.filter((t) => t.completed).length;

  // Daily series for Chart.js
  const { dailySeries, highestDay, zeroSpendDays } = useMemo(() => {
    let highest = { day: 1, amount: 0 };
    const zeroDays = [];
    const series = Array.from({ length: activeDayLimit }, (_, i) => {
      const dayNum = i + 1;
      const dateKey = `${activeMonthKey}-${String(dayNum).padStart(2, '0')}`;
      const amount = expenses
        .filter((e) => e.date === dateKey)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      if (amount > highest.amount) highest = { day: dayNum, amount };
      if (amount === 0) zeroDays.push(dayNum);
      return { day: dayNum, amount, isToday: isCurrentMonth && dayNum === currentDayOfMonth };
    });
    return { dailySeries: series, highestDay: highest, zeroSpendDays: zeroDays };
  }, [expenses, activeDayLimit, activeMonthKey, isCurrentMonth, currentDayOfMonth]);

  // Category ranking
  const categoryRanking = useMemo(() => {
    const map = {};
    monthExpenses.forEach((exp) => {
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
  }, [monthExpenses, monthTotal]);

  const topCategory = categoryRanking[0];
  const projectedTotal = dailyAvg * daysInMonth;
  const projectedDelta = monthlyBudget > 0 ? monthlyBudget - projectedTotal : 0;

  // Theme tokens for Chart.js canvas
  const inkColor = isDark ? '#F1EBDD' : '#1D1B16';
  const mutedColor = isDark ? '#A59E8E' : '#645E51';
  const lineColor = isDark ? '#312E26' : '#E1D8C5';
  const accentColor = isDark ? '#E8A24A' : '#A8450F';
  const barMuted = isDark ? '#453F33' : '#CFC4AE';

  const chartData = useMemo(
    () => ({
      labels: dailySeries.map((d) => String(d.day)),
      datasets: [
        {
          type: 'line',
          label: monthlyBudget > 0 ? `Safe pace (${formatCurrency(safePaceTarget)}/day)` : `Daily avg (${formatCurrency(dailyAvg)}/day)`,
          data: dailySeries.map(() => safePaceTarget),
          borderColor: accentColor,
          borderWidth: 1.5,
          borderDash: [5, 4],
          pointRadius: 0,
          pointHoverRadius: 0,
          tension: 0,
          order: 0,
        },
        {
          type: 'bar',
          label: 'Daily spend',
          data: dailySeries.map((d) => d.amount),
          backgroundColor: dailySeries.map((d) => (d.isToday ? accentColor : barMuted)),
          hoverBackgroundColor: inkColor,
          borderRadius: 4,
          barPercentage: 0.72,
          order: 1,
        },
      ],
    }),
    [dailySeries, safePaceTarget, dailyAvg, monthlyBudget, accentColor, barMuted, inkColor, formatCurrency]
  );

  const chartOptions = useMemo(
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
            boxWidth: 12,
            font: { family: "'Inter Variable', Inter, sans-serif", size: 11 },
          },
        },
        tooltip: {
          backgroundColor: isDark ? '#1D1B16' : '#FBF8F1',
          titleColor: inkColor,
          bodyColor: inkColor,
          borderColor: lineColor,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => (items[0] ? `${items[0].label} ${monthShort} ${selYear}` : ''),
            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: lineColor },
          ticks: {
            color: mutedColor,
            font: { family: "'Inter Variable', Inter, sans-serif", size: 11 },
            maxTicksLimit: 10,
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: lineColor },
          border: { display: false },
          ticks: {
            color: mutedColor,
            font: { family: "'Inter Variable', Inter, sans-serif", size: 11 },
            callback: (val) => formatCurrency(val),
          },
        },
      },
    }),
    [isDark, inkColor, mutedColor, lineColor, monthShort, selYear, formatCurrency]
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>Ledger Analysis</div>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(1.5rem, 2.3vw, 1.875rem)',
              fontWeight: 600,
              letterSpacing: '-0.025em',
              color: 'var(--ink)',
            }}
          >
            {monthName} {selYear}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="ledger-input"
            value={activeMonthKey}
            onChange={(e) => setSelectedMonthKey(e.target.value)}
            aria-label="Select month for analytics"
            style={{ width: 'auto', minWidth: 170, cursor: 'pointer' }}
          >
            {monthOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>{opt.label}</option>
            ))}
          </select>

          <button type="button" onClick={() => setIsReportModalOpen(true)} className="btn btn-primary">
            <FileText size={14} />
            <span>Download report</span>
          </button>
        </div>
      </div>

      {/* Headline Figures as Large Inline Numbers (not boxed cards) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 20,
          paddingBottom: 20,
          borderBottom: '1px solid var(--line)',
        }}
      >
        <div>
          <div className="label-caps" style={{ marginBottom: 6 }}>Spent</div>
          <div className="font-display tnum" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.05 }}>
            {formatCurrency(monthTotal)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {monthExpenses.length} {monthExpenses.length === 1 ? 'entry' : 'entries'}
          </div>
        </div>

        <div>
          <div className="label-caps" style={{ marginBottom: 6 }}>Daily average</div>
          <div className="font-display tnum" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.05 }}>
            {formatCurrency(dailyAvg)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {highestDay.amount > 0 ? `Peak: ${formatCurrency(highestDay.amount)} on ${highestDay.day} ${monthShort}` : 'No spending logged'}
          </div>
        </div>

        <div>
          <div className="label-caps" style={{ marginBottom: 6 }}>Budget used</div>
          <div
            className="font-display tnum"
            style={{
              fontSize: 'clamp(1.75rem, 3vw, 2.25rem)',
              fontWeight: 600,
              color: budgetUsedPct !== null && budgetUsedPct > 100 ? 'var(--danger)' : 'var(--ink)',
              lineHeight: 1.05,
            }}
          >
            {budgetUsedPct !== null ? `${budgetUsedPct}%` : '—'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {monthlyBudget > 0 ? `of ${formatCurrency(monthlyBudget)} limit` : 'No budget set'}
          </div>
        </div>

        <div>
          <div className="label-caps" style={{ marginBottom: 6 }}>Tasks done</div>
          <div className="font-display tnum" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.05 }}>
            {doneTasks} of {totalTasks}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {taskCompletionPercent}% completion
          </div>
        </div>
      </div>

      {/* Main Chart + Insights Column */}
      <div className="ledger-two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Chart.js Daily Bars + Safe Pace Dashed Line */}
          <section className="ledger-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <span className="label-caps">Daily Spend vs Safe Pace</span>
              <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                1–{activeDayLimit} {monthShort}
              </span>
            </div>
            <div style={{ height: 240, width: '100%' }}>
              <Bar data={chartData} options={chartOptions} />
            </div>
          </section>

          {/* Stacked Category Bar + Legend */}
          <section className="ledger-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <span className="label-caps">Category Distribution</span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                {categoryRanking.length} {categoryRanking.length === 1 ? 'category' : 'categories'}
              </span>
            </div>

            {categoryRanking.length === 0 ? (
              <p className="font-display" style={{ margin: 0, fontSize: 15, color: 'var(--muted)' }}>
                No expenses recorded for {monthName}.
              </p>
            ) : (
              <>
                <div
                  role="img"
                  aria-label="Stacked category spend breakdown"
                  style={{
                    display: 'flex',
                    width: '100%',
                    height: 14,
                    borderRadius: 9999,
                    overflow: 'hidden',
                    backgroundColor: 'var(--surface-2)',
                    marginBottom: 18,
                    gap: 2,
                  }}
                >
                  {categoryRanking.map((item) => {
                    const color = getCategoryColor(item.name, theme, customCategories);
                    return (
                      <div
                        key={item.name}
                        title={`${item.name}: ${formatCurrency(item.amount)} (${item.pct}%)`}
                        style={{
                          width: `${Math.max(item.pct, 2)}%`,
                          height: '100%',
                          backgroundColor: color,
                        }}
                      />
                    );
                  })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                  {categoryRanking.map((item) => {
                    const color = getCategoryColor(item.name, theme, customCategories);
                    return (
                      <div
                        key={item.name}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-control)',
                          border: '1px solid var(--line-subtle)',
                          backgroundColor: 'var(--bg)',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </span>
                        </span>
                        <span className="tnum" style={{ color: 'var(--muted)', flexShrink: 0, marginLeft: 8 }}>
                          <strong style={{ color: 'var(--ink)' }}>{formatCurrency(item.amount)}</strong> · {item.pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>

        {/* Insights Column Written as Sentences */}
        <aside className="ledger-context-rail" aria-label="Ledger insights">
          <div className="ledger-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="label-caps">Ledger Notes</div>

            <p className="font-display margin-rule-left" style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--ink)' }}>
              {monthlyBudget > 0 ? (
                projectedDelta >= 0 ? (
                  <>
                    At {formatCurrency(dailyAvg)} per day, {monthName} projects to {formatCurrency(projectedTotal)} — leaving{' '}
                    <strong>{formatCurrency(projectedDelta)}</strong> inside your budget.
                  </>
                ) : (
                  <>
                    At {formatCurrency(dailyAvg)} per day, {monthName} projects {formatCurrency(Math.abs(projectedDelta))} above your budget limit.
                  </>
                )
              ) : (
                <>Your daily average this month is {formatCurrency(dailyAvg)} across {activeDayLimit} days.</>
              )}
            </p>

            {topCategory && (
              <p className="font-display margin-rule-left" style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--ink)' }}>
                {topCategory.name} accounts for {topCategory.pct}% of spending. Trimming it by a quarter frees roughly{' '}
                <strong>{formatCurrency(Math.round(topCategory.amount * 0.25))}</strong>.
              </p>
            )}

            <p className="font-display margin-rule-left" style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--ink)' }}>
              {zeroSpendDays.length > 0 ? (
                <>
                  You logged zero spending on {zeroSpendDays.length} {zeroSpendDays.length === 1 ? 'day' : 'days'} (
                  {zeroSpendDays.slice(0, 3).join(', ')} {monthShort}).
                </>
              ) : (
                <>Every active day in {monthName} has at least one recorded entry.</>
              )}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
