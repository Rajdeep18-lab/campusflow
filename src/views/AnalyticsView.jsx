import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  AlertCircle,
  Check,
  FileText,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';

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

  // Build selectable month list (current month + any month present in expenses)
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
  const [selectedBarDay, setSelectedBarDay] = useState(null);
  const activeMonthKey = monthOptions.some(m => m.key === selectedMonthKey) ? selectedMonthKey : currentMonthKey;

  const [selYear, selMonthNum] = activeMonthKey.split('-').map(Number);
  const isCurrentMonth = activeMonthKey === currentMonthKey;
  const daysInMonth = new Date(selYear, selMonthNum, 0).getDate();
  const activeDayLimit = isCurrentMonth ? currentDayOfMonth : daysInMonth;
  const daysRemaining = isCurrentMonth ? Math.max(daysInMonth - activeDayLimit, 0) : 0;

  const selDateObj = new Date(selYear, selMonthNum - 1, 1);
  const monthName = selDateObj.toLocaleDateString('en-IN', { month: 'long' });
  const monthShort = selDateObj.toLocaleDateString('en-IN', { month: 'short' });
  const monthLabel = `1–${activeDayLimit} ${monthName} ${selYear}`;
  const monthPrefix = activeMonthKey;

  // Month transactions
  const monthExpenses = useMemo(() => {
    return expenses.filter(e => e.date && e.date.startsWith(monthPrefix));
  }, [expenses, monthPrefix]);

  const monthTotal = useMemo(() => {
    return monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  }, [monthExpenses]);

  const dailyAvg = activeDayLimit > 0 ? Math.round(monthTotal / activeDayLimit) : 0;
  const selectedRemainingBudget = monthlyBudget > 0 ? monthlyBudget - monthTotal : 0;
  const selectedBudgetUsagePercent = monthlyBudget > 0 ? Math.min(Math.round((monthTotal / monthlyBudget) * 100), 100) : 0;

  // Daily bars data
  const { dailyBars, maxDayVal, highestDay } = useMemo(() => {
    let max = 0;
    let highest = { day: 1, amount: 0 };
    const bars = Array.from({ length: activeDayLimit }, (_, i) => {
      const dayNum = i + 1;
      const dateKey = `${monthPrefix}-${String(dayNum).padStart(2, '0')}`;
      const dayItems = expenses.filter(e => e.date === dateKey);
      const amount = dayItems.reduce((s, e) => s + Number(e.amount || 0), 0);

      if (amount > max) max = amount;
      if (amount > highest.amount) highest = { day: dayNum, amount };

      return { day: dayNum, amount, count: dayItems.length, isToday: isCurrentMonth && dayNum === currentDayOfMonth };
    });

    return {
      dailyBars: bars,
      maxDayVal: Math.max(max, 400),
      highestDay: highest,
    };
  }, [expenses, activeDayLimit, monthPrefix, isCurrentMonth, currentDayOfMonth]);

  // Zero-spending days
  const zeroSpendDays = useMemo(() => {
    return dailyBars.filter(d => d.amount === 0).map(d => d.day);
  }, [dailyBars]);

  // Tasks counts
  const totalTasks = todos.length;
  const doneTasks = todos.filter(t => t.completed).length;

  // Category breakdown (sorted)
  const categoryRanking = useMemo(() => {
    const map = {};
    monthExpenses.forEach(exp => {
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

  // Projected end of month spending
  const projectedTotal = dailyAvg * daysInMonth;
  const projectedDifference = monthlyBudget > 0 ? monthlyBudget - projectedTotal : 0;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{
            fontSize: '1.375rem',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
            lineHeight: 1.25,
            margin: 0,
          }}>
            Analytics
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 4, margin: 0 }}>
            {monthLabel}
          </p>
        </div>

        {/* Action Controls: Month selector & Download Report Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="form-input"
            value={activeMonthKey}
            onChange={(e) => {
              setSelectedMonthKey(e.target.value);
              setSelectedBarDay(null);
            }}
            aria-label="Select month for analytics"
            style={{
              height: 34,
              padding: '0 10px',
              fontSize: '0.8125rem',
              width: 'auto',
              cursor: 'pointer',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
              color: 'var(--text-primary)',
            }}
          >
            {monthOptions.map(opt => (
              <option key={opt.key} value={opt.key}>{opt.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="btn btn-primary"
            style={{
              height: 34,
              padding: '0 14px',
              fontSize: '0.8125rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <FileText size={14} />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {/* ── Summary Strip (4 cells) ── */}
      <div className="summary-strip">
        {/* Cell 1: Total spent */}
        <div className="summary-cell">
          <div className="summary-label">Total spent</div>
          <div className="summary-number num">
            {formatCurrency(monthTotal)}
          </div>
          <div className="summary-hint">
            {monthExpenses.length} transactions
          </div>
        </div>

        {/* Cell 2: Daily average */}
        <div className="summary-cell">
          <div className="summary-label">Daily average</div>
          <div className="summary-number num">
            {formatCurrency(dailyAvg)}
          </div>
          <div className="summary-hint">
            {highestDay.amount > 0 ? `Highest day: ${formatCurrency(highestDay.amount)} on ${highestDay.day} ${monthShort}` : 'No expenses yet'}
          </div>
        </div>

        {/* Cell 3: Budget used */}
        <div className="summary-cell">
          <div className="summary-label">Budget used</div>
          <div className="summary-number num">
            {monthlyBudget > 0 ? `${selectedBudgetUsagePercent}%` : '—'}
          </div>
          {monthlyBudget > 0 && (
            <div style={{
              width: '100%',
              height: 4,
              borderRadius: 2,
              background: 'var(--border)',
              margin: '6px 0 2px',
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                borderRadius: 2,
                width: `${Math.min(selectedBudgetUsagePercent, 100)}%`,
                background: 'var(--accent)',
              }} />
            </div>
          )}
          <div className="summary-hint">
            {monthlyBudget > 0 ? `${formatCurrency(selectedRemainingBudget)} remaining` : 'Set in Settings'}
          </div>
        </div>

        {/* Cell 4: Tasks completed */}
        <div className="summary-cell">
          <div className="summary-label">Tasks completed</div>
          <div className="summary-number num">
            {doneTasks} of {totalTasks}
          </div>
          {totalTasks > 0 && (
            <div style={{
              width: '100%',
              height: 4,
              borderRadius: 2,
              background: 'var(--border)',
              margin: '6px 0 2px',
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                borderRadius: 2,
                width: `${taskCompletionPercent}%`,
                background: 'var(--accent)',
              }} />
            </div>
          )}
          <div className="summary-hint">
            {taskCompletionPercent}% completion rate
          </div>
        </div>
      </div>

      {/* ── Main 2-Column Layout ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
        gap: 20,
        alignItems: 'flex-start',
        width: '100%',
      }}>
        {/* ── LEFT COLUMN ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Card: Daily spending */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Daily spending</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {(() => {
                  const selectedBar = selectedBarDay ? dailyBars.find(b => b.day === selectedBarDay) : null;
                  if (selectedBar) {
                    return `${selectedBar.day} ${monthShort}: ${formatCurrency(selectedBar.amount)} (${selectedBar.count} tx)`;
                  }
                  return `Dashed line is the ${formatCurrency(dailyAvg)} average`;
                })()}
              </span>
            </div>

            {/* Daily Bars with Y-Axis & Dashed Line */}
            <div style={{ position: 'relative', height: 160, display: 'flex', gap: 10, paddingTop: 10 }}>
              {/* Y-axis markers */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                fontSize: '0.6875rem',
                color: 'var(--text-muted)',
                width: 44,
                textAlign: 'right',
                paddingBottom: 20,
              }} className="num">
                <span>{formatCurrency(maxDayVal)}</span>
                <span>{formatCurrency(Math.round(maxDayVal / 2))}</span>
                <span>0</span>
              </div>

              {/* Chart canvas */}
              <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column' }}>
                {/* Horizontal dashed average line */}
                {dailyAvg > 0 && maxDayVal > 0 && (
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: `calc(20px + ${(dailyAvg / maxDayVal) * 110}px)`,
                    borderBottom: '1px dashed var(--text-muted)',
                    zIndex: 1,
                    pointerEvents: 'none',
                    opacity: 0.6,
                  }} />
                )}

                {/* Bars */}
                <div style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 3,
                  paddingBottom: 4,
                  borderBottom: '1px solid var(--border)',
                }}>
                  {dailyBars.map(bar => {
                    const heightPercent = maxDayVal > 0 ? (bar.amount / maxDayVal) * 100 : 0;
                    const isSelectedBar = selectedBarDay === bar.day;
                    return (
                      <div
                        key={bar.day}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedBarDay(prev => prev === bar.day ? null : bar.day)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedBarDay(prev => prev === bar.day ? null : bar.day);
                          }
                        }}
                        title={`Day ${bar.day}: ${formatCurrency(bar.amount)}`}
                        aria-label={`Day ${bar.day} ${monthShort}: ${formatCurrency(bar.amount)}`}
                        style={{
                          flex: 1,
                          height: '100%',
                          display: 'flex',
                          alignItems: 'flex-end',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{
                          width: '100%',
                          height: `${Math.max(heightPercent, bar.amount > 0 ? 4 : 0)}%`,
                          background: isSelectedBar
                            ? 'var(--warning)'
                            : bar.isToday
                              ? 'var(--accent)'
                              : bar.amount > 0
                                ? (isDark ? '#2E4C3B' : '#88AC97')
                                : 'transparent',
                          borderRadius: '2px 2px 0 0',
                          minHeight: bar.amount > 0 ? 3 : 0,
                          transition: 'height 0.2s, background 0.15s',
                        }} />
                      </div>
                    );
                  })}
                </div>

                {/* X-axis date labels */}
                <div style={{
                  height: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.6875rem',
                  color: 'var(--text-muted)',
                  marginTop: 4,
                }}>
                  <span>1</span>
                  {activeDayLimit >= 5 && <span>5</span>}
                  {activeDayLimit >= 10 && <span>10</span>}
                  {activeDayLimit >= 15 && <span>15</span>}
                  {activeDayLimit >= 20 && <span>20</span>}
                  {activeDayLimit >= 25 && <span>25</span>}
                  <span>{activeDayLimit}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card: By category */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">By category</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {categoryRanking.length} active categories
              </span>
            </div>

            {categoryRanking.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                No expenses logged for this month.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {categoryRanking.map(item => {
                  const color = getCategoryColor(item.name, isDark ? 'dark' : 'light', customCategories);
                  return (
                    <div key={item.name}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        marginBottom: 6,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            width: 8,
                            height: 8,
                            borderRadius: 2,
                            background: color,
                            flexShrink: 0,
                          }} />
                          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                            {item.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                            {item.pct}%
                          </span>
                          <span className="num" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {formatCurrency(item.amount)}
                          </span>
                        </div>
                      </div>
                      <div style={{
                        width: '100%',
                        height: 6,
                        borderRadius: 3,
                        background: 'var(--border)',
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%',
                          borderRadius: 3,
                          width: `${item.pct}%`,
                          background: color,
                          transition: 'width 0.3s ease',
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Card: Budget status */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Budget</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {daysRemaining} days left in {monthName}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }} className="num">
                {monthlyBudget > 0 ? `${selectedBudgetUsagePercent}%` : 'No budget set'}
              </div>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }} className="num">
                {monthlyBudget > 0 ? `${formatCurrency(selectedRemainingBudget)} left` : 'Set a spending limit'}
              </span>
            </div>

            {/* 8px progress bar */}
            <div style={{
              width: '100%',
              height: 8,
              borderRadius: 4,
              background: 'var(--border)',
              marginTop: 14,
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                borderRadius: 4,
                width: `${Math.min(selectedBudgetUsagePercent, 100)}%`,
                background: selectedBudgetUsagePercent > 90 ? 'var(--danger)' : 'var(--accent)',
                transition: 'width 0.4s ease',
              }} />
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
              marginTop: 8,
            }}>
              <span className="num">{formatCurrency(monthTotal)} spent</span>
              <span className="num">{monthlyBudget > 0 ? formatCurrency(monthlyBudget) : '—'}</span>
            </div>
          </div>

          {/* Card: Savings insights */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Savings insights</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Insight 1: Run rate */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <TrendingUp size={16} strokeWidth={1.75} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {monthlyBudget > 0 ? (
                    projectedDifference >= 0 ? (
                      <>At {formatCurrency(dailyAvg)} a day you are on track to finish {monthName} around {formatCurrency(projectedTotal)}, roughly <strong style={{ fontWeight: 600 }}>{formatCurrency(projectedDifference)} under budget</strong>.</>
                    ) : (
                      <>At current spending of {formatCurrency(dailyAvg)}/day, you may exceed your budget by {formatCurrency(Math.abs(projectedDifference))}.</>
                    )
                  ) : (
                    <>You spend an average of {formatCurrency(dailyAvg)} each day this month.</>
                  )}
                </div>
              </div>

              {/* Insight 2: Category distribution */}
              {topCategory && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <AlertCircle size={16} strokeWidth={1.75} style={{ color: 'var(--text-secondary)', flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                    {topCategory.name} is {topCategory.pct}% of your spending. Cutting it by a quarter would save about <strong style={{ fontWeight: 600 }}>{formatCurrency(Math.round(topCategory.amount * 0.25))}</strong> so far this month.
                  </div>
                </div>
              )}

              {/* Insight 3: Zero-spending days */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <Check size={16} strokeWidth={1.75} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {zeroSpendDays.length > 0 ? (
                    <>You have had {zeroSpendDays.length} day{zeroSpendDays.length > 1 ? 's' : ''} with no spending ({zeroSpendDays.slice(0, 3).join(', ')} {monthShort}).</>
                  ) : (
                    <>You have recorded expenses on every active day so far this month.</>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
