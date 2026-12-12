import React, { useMemo, useState } from 'react';
import { Plus, ArrowRight, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { getFrequentExpenseTemplates } from '../utils/expenseParser';
import { useCountUp } from '../hooks/useCountUp';
import { EmptyState } from '../components/EmptyState';

const getTimestampMs = (val) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? 0 : ms;
};

export const DashboardView = () => {
  const {
    getGreeting,
    expenses,
    todos,
    monthlyBudget,
    todayExpensesTotal,
    remainingBudget,
    openAddExpenseModal,
    openExpenseDetail,
    openAddTaskModal,
    openEditTaskModal,
    setIsBudgetModalOpen,
    setActivePage,
    toggleTodoCompleted,
    addExpense,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  const [isContextOpen, setIsContextOpen] = useState(true);

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysLeftIncludingToday = Math.max(daysInMonth - currentDay + 1, 1);
  const daysLeftAfterToday = Math.max(daysInMonth - currentDay, 0);
  const monthName = now.toLocaleDateString('en-IN', { month: 'long' });
  const dateFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date && e.date.startsWith(monthPrefix)),
    [expenses, monthPrefix]
  );
  const monthSpent = useMemo(
    () => monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [monthExpenses]
  );
  const todayCount = useMemo(
    () => expenses.filter((e) => e.date === todayStr).length,
    [expenses, todayStr]
  );

  const dailyPace = currentDay > 0 ? Math.round(monthSpent / currentDay) : 0;
  const safeDailySpend =
    monthlyBudget > 0 && remainingBudget > 0
      ? Math.round(remainingBudget / daysLeftIncludingToday)
      : 0;

  // Runway calculation: how many days remaining budget lasts at current daily pace
  const runwayDays = useMemo(() => {
    if (monthlyBudget <= 0) return 0;
    if (remainingBudget <= 0) return 0;
    if (dailyPace <= 0) return daysLeftIncludingToday;
    return Math.floor(remainingBudget / dailyPace);
  }, [monthlyBudget, remainingBudget, dailyPace, daysLeftIncludingToday]);

  const animatedRunway = useCountUp(runwayDays, 240);
  const animatedToday = useCountUp(todayExpensesTotal, 220);
  const animatedRemaining = useCountUp(Math.max(remainingBudget, 0), 240);
  const animatedPace = useCountUp(dailyPace, 220);
  const animatedSafe = useCountUp(safeDailySpend, 220);

  // Recent 3 transactions
  const recentTransactions = useMemo(() => {
    return [...expenses]
      .sort(
        (a, b) =>
          (b.date || '').localeCompare(a.date || '') ||
          getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt)
      )
      .slice(0, 3);
  }, [expenses]);

  // Pending tasks & next deadline
  const pendingTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const sortedUpcoming = useMemo(
    () =>
      [...pendingTodos]
        .filter((t) => t.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [pendingTodos]
  );
  const nextTask = sortedUpcoming[0] || null;
  const quickTemplates = useMemo(() => getFrequentExpenseTemplates(expenses, 4), [expenses]);

  // "In the margin" real-data insight sentence
  const marginInsight = useMemo(() => {
    if (expenses.length === 0) {
      return 'Log your first campus purchase to begin tracking your daily pace against the month.';
    }
    if (monthlyBudget <= 0) {
      return `You have spent ${formatCurrency(monthSpent)} across ${monthExpenses.length} entries in ${monthName}. Set a monthly budget to unlock runway tracking.`;
    }
    if (remainingBudget < 0) {
      return `You are ${formatCurrency(Math.abs(remainingBudget))} past your ${monthName} budget with ${daysLeftAfterToday} days left on the calendar.`;
    }
    const catTotals = {};
    monthExpenses.forEach((e) => {
      const cat = e.category || 'Other';
      catTotals[cat] = (catTotals[cat] || 0) + Number(e.amount || 0);
    });
    const topCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
    const topPct = topCat && monthSpent > 0 ? Math.round((topCat[1] / monthSpent) * 100) : 0;

    if (dailyPace <= safeDailySpend) {
      return `At ${formatCurrency(dailyPace)} a day you are pacing safely under your ${formatCurrency(safeDailySpend)} daily margin${topCat ? `, with ${topCat[0]} at ${topPct}% of spend` : ''}.`;
    }
    return `Current pace (${formatCurrency(dailyPace)}/day) runs ahead of your ${formatCurrency(safeDailySpend)} safe daily spend${topCat ? ` — ${topCat[0]} leads at ${topPct}%` : ''}.`;
  }, [expenses.length, monthlyBudget, remainingBudget, monthSpent, monthExpenses, monthName, daysLeftAfterToday, dailyPace, safeDailySpend, formatCurrency]);

  const formatRelativeTaskDate = (dateStr) => {
    if (!dateStr) return '';
    const diff = Math.ceil(
      (new Date(`${dateStr}T00:00:00`) - new Date(`${todayStr}T00:00:00`)) / (1000 * 60 * 60 * 24)
    );
    if (diff < 0) return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Due today';
    if (diff === 1) return 'Tomorrow';
    return `In ${diff} days`;
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Greeting Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 6 }}>
            {dateFormatted}
          </div>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(1.625rem, 2.5vw, 2rem)',
              fontWeight: 600,
              letterSpacing: '-0.025em',
              lineHeight: 1.18,
              color: 'var(--ink)',
            }}
          >
            {getGreeting()}.
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => openAddTaskModal()}
            className="btn btn-secondary"
          >
            <Plus size={14} strokeWidth={2} />
            <span>Add task</span>
          </button>
          <button
            type="button"
            onClick={() => openAddExpenseModal()}
            className="btn btn-primary"
          >
            <Plus size={14} strokeWidth={2.2} />
            <span>Add expense</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Ledger + Context Rail */}
      <div className="ledger-two-col">
        {/* Left Main Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Hero: BUDGET RUNWAY Card */}
          <section className="ledger-card" aria-labelledby="runway-heading">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <span id="runway-heading" className="label-caps">
                Budget Runway · {monthName}
              </span>
              <button
                type="button"
                onClick={() => setIsBudgetModalOpen(true)}
                className="btn btn-ghost"
                style={{ minHeight: 30, padding: '0 8px', fontSize: 12, color: 'var(--accent)' }}
              >
                {monthlyBudget > 0 ? 'Adjust budget' : 'Set monthly budget'}
              </button>
            </div>

            {monthlyBudget > 0 ? (
              <>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span
                      className="font-display tnum"
                      style={{
                        fontSize: 'clamp(2.25rem, 4vw, 3rem)',
                        fontWeight: 600,
                        letterSpacing: '-0.03em',
                        lineHeight: 1,
                        color: remainingBudget <= 0 ? 'var(--danger)' : 'var(--ink)',
                      }}
                    >
                      {animatedRunway} {animatedRunway === 1 ? 'day' : 'days'}
                    </span>
                    <span style={{ fontSize: 14, color: 'var(--muted)' }}>
                      of runway left
                    </span>
                  </div>

                  <span className="tnum" style={{ fontSize: 13, color: 'var(--muted)' }}>
                    {daysLeftIncludingToday} {daysLeftIncludingToday === 1 ? 'day' : 'days'} remaining in {monthName}
                  </span>
                </div>

                {/* 31-Segment (Calendar Month) Runway Bar */}
                <div
                  role="img"
                  aria-label={`Month runway: ${currentDay} spent days, ${runwayDays} funded days`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))`,
                    gap: 4,
                    marginBottom: 18,
                  }}
                >
                  {Array.from({ length: daysInMonth }, (_, idx) => {
                    const dayNum = idx + 1;
                    const isSpentDay = dayNum <= currentDay;
                    const fundedUntilDay = Math.min(daysInMonth, currentDay + runwayDays);
                    const isFundedDay = !isSpentDay && dayNum <= fundedUntilDay;

                    return (
                      <div
                        key={dayNum}
                        className="runway-segment"
                        title={`Day ${dayNum} — ${isSpentDay ? 'Elapsed' : isFundedDay ? 'Funded' : 'Unfunded'}`}
                        style={{
                          height: 16,
                          borderRadius: 4,
                          backgroundColor: isSpentDay
                            ? 'var(--ink)'
                            : isFundedDay
                              ? 'var(--accent)'
                              : 'transparent',
                          border: isSpentDay || isFundedDay
                            ? '1px solid transparent'
                            : '1px dashed var(--line)',
                          transitionDelay: `${Math.min(idx * 10, 220)}ms`,
                        }}
                      />
                    );
                  })}
                </div>

                {/* Legend */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 18, fontSize: 11, color: 'var(--muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: 'var(--ink)' }} />
                    Spent days ({currentDay})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: 'var(--accent)' }} />
                    Funded ({Math.max(Math.min(daysInMonth, currentDay + runwayDays) - currentDay, 0)})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, border: '1px dashed var(--muted)' }} />
                    Unfunded
                  </span>
                </div>

                {/* Three Inline Metrics */}
                <div
                  className="margin-hairline"
                  style={{
                    paddingTop: 16,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: 16,
                  }}
                >
                  <div>
                    <div className="label-caps" style={{ marginBottom: 4 }}>Current daily pace</div>
                    <div className="font-display tnum" style={{ fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
                      {formatCurrency(animatedPace)}
                    </div>
                  </div>
                  <div>
                    <div className="label-caps" style={{ marginBottom: 4 }}>Safe daily spend</div>
                    <div className="font-display tnum" style={{ fontSize: 22, fontWeight: 600, color: 'var(--success)' }}>
                      {formatCurrency(animatedSafe)}
                    </div>
                  </div>
                  <div>
                    <div className="label-caps" style={{ marginBottom: 4 }}>Remaining of {formatCurrency(monthlyBudget)}</div>
                    <div
                      className="font-display tnum"
                      style={{
                        fontSize: 22,
                        fontWeight: 600,
                        color: remainingBudget < 0 ? 'var(--danger)' : 'var(--ink)',
                      }}
                    >
                      {remainingBudget < 0
                        ? `−${formatCurrency(Math.abs(remainingBudget))}`
                        : formatCurrency(animatedRemaining)}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
                <div className="font-display" style={{ fontSize: 24, fontWeight: 500, color: 'var(--ink)' }}>
                  No monthly limit set for {monthName}.
                </div>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', maxWidth: 480 }}>
                  Set a target budget to calculate your remaining runway days and safe daily spend.
                </p>
                <button type="button" onClick={() => setIsBudgetModalOpen(true)} className="btn btn-primary">
                  Set monthly budget
                </button>
              </div>
            )}
          </section>

          {/* Recent Transactions (3) */}
          <section className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <span className="label-caps">Recent Entries</span>
              <button
                type="button"
                onClick={() => setActivePage('expenses')}
                className="btn btn-ghost"
                style={{ minHeight: 28, padding: '0 8px', fontSize: 12, color: 'var(--accent)' }}
              >
                <span>View ledger</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div style={{ padding: 20 }}>
                <EmptyState
                  sentence="Your ledger is blank — record today's first expense."
                  actionLabel="Add expense"
                  onAction={() => openAddExpenseModal()}
                  theme={theme}
                />
              </div>
            ) : (
              <div>
                {recentTransactions.map((exp) => {
                  const catColor = getCategoryColor(exp.category, theme, customCategories);
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => openExpenseDetail(exp)}
                      className="ledger-row-btn"
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            backgroundColor: catColor,
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ minWidth: 0 }}>
                          <span
                            style={{
                              display: 'block',
                              fontSize: 14,
                              fontWeight: 500,
                              color: 'var(--ink)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {exp.title}
                          </span>
                          <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                            {exp.category} · {exp.paymentMethod || 'UPI'} ·{' '}
                            <span className="tnum">{exp.date === todayStr ? 'Today' : formatDate(exp.date)}</span>
                          </span>
                        </span>
                      </span>
                      <span className="font-display tnum" style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                        {formatCurrency(exp.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* In The Margin Insight */}
          <section className="ledger-card">
            <div className="label-caps" style={{ marginBottom: 8 }}>
              In the margin
            </div>
            <p
              className="font-display margin-rule-left"
              style={{
                margin: 0,
                fontSize: 17,
                fontStyle: 'italic',
                fontWeight: 500,
                lineHeight: 1.5,
                color: 'var(--ink)',
              }}
            >
              {marginInsight}
            </p>
          </section>
        </div>

        {/* Right Context Rail (300px on >=1280px, collapsible under 1280px) */}
        <aside className="ledger-context-rail" aria-label="Today's context">
          {/* Collapsible toggle on < 1280px */}
          <div className="xl:hidden">
            <button
              type="button"
              onClick={() => setIsContextOpen((prev) => !prev)}
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'space-between' }}
              aria-expanded={isContextOpen}
            >
              <span className="label-caps" style={{ color: 'var(--ink)' }}>
                Margin Context · Today &amp; Deadlines
              </span>
              {isContextOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          <div style={{ display: isContextOpen ? 'flex' : 'none', flexDirection: 'column', gap: 16 }} className="xl:!flex">
            {/* Today's Spend */}
            <div className="ledger-card">
              <div className="label-caps" style={{ marginBottom: 6 }}>Today&apos;s Spend</div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                <span className="font-display tnum" style={{ fontSize: 28, fontWeight: 600, color: 'var(--ink)' }}>
                  {formatCurrency(animatedToday)}
                </span>
                <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {todayCount} {todayCount === 1 ? 'entry' : 'entries'}
                </span>
              </div>
            </div>

            {/* Next Deadline */}
            <div className="ledger-card">
              <div className="label-caps" style={{ marginBottom: 8 }}>Next Deadline</div>
              {nextTask ? (
                <button
                  type="button"
                  onClick={() => openEditTaskModal(nextTask)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'var(--ink)',
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                    {nextTask.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 500 }}>
                    {formatRelativeTaskDate(nextTask.dueDate)} · {nextTask.priority}
                  </div>
                </button>
              ) : (
                <div className="font-display" style={{ fontSize: 14, color: 'var(--muted)' }}>
                  No pending deadlines on your docket.
                </div>
              )}
            </div>

            {/* Quick-Add Chips from Frequent Past Expenses */}
            {quickTemplates.length > 0 && (
              <div className="ledger-card">
                <div className="label-caps" style={{ marginBottom: 10 }}>Quick Repeat</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {quickTemplates.map((tpl) => (
                    <button
                      key={`${tpl.title}-${tpl.category}`}
                      type="button"
                      onClick={() =>
                        addExpense({
                          title: tpl.title,
                          amount: tpl.amount,
                          category: tpl.category,
                          paymentMethod: tpl.paymentMethod,
                          date: todayStr,
                          notes: tpl.notes,
                        })
                      }
                      className="chip"
                      title={`Log ${tpl.title} (${formatCurrency(tpl.amount)})`}
                    >
                      <Sparkles size={12} color="var(--accent)" />
                      <span>{tpl.title}</span>
                      <span className="tnum" style={{ color: 'var(--muted)' }}>
                        {formatCurrency(tpl.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Tasks */}
            <div className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  borderBottom: '1px solid var(--line)',
                }}
              >
                <span className="label-caps">Pending Tasks ({pendingTodos.length})</span>
                <button
                  type="button"
                  onClick={() => setActivePage('todos')}
                  className="btn btn-ghost"
                  style={{ minHeight: 28, padding: '0 6px', fontSize: 12, color: 'var(--accent)' }}
                >
                  All
                </button>
              </div>

              {pendingTodos.length === 0 ? (
                <div className="font-display" style={{ padding: '18px 16px', fontSize: 14, color: 'var(--muted)' }}>
                  All tasks checked off.
                </div>
              ) : (
                <div>
                  {pendingTodos.slice(0, 4).map((todo) => (
                    <div
                      key={todo.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 16px',
                        borderBottom: '1px solid var(--line-subtle)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={todo.completed}
                        onChange={() => toggleTodoCompleted(todo.id)}
                        aria-label={`Mark "${todo.title}" completed`}
                        style={{
                          width: 17,
                          height: 17,
                          accentColor: 'var(--accent)',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => openEditTaskModal(todo)}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          fontSize: 13,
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
          </div>
        </aside>
      </div>
    </div>
  );
};
