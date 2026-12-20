import React, { useMemo } from 'react';
import {
  Plus,
  ArrowRight,
  Check,
  Zap,
  AlertTriangle,
  Clock,
  CalendarDays,
  CheckCircle2,
  Receipt,
  Wallet,
  Bell,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { getFrequentQuickAdds } from '../utils/runwayUtils';
import { ContextRail } from '../components/shell/ContextRail';
import { EmptyState } from '../components/EmptyState';
import { useCountUp } from '../hooks/useCountUp';

const PRIORITY_STYLES = {
  high:   { bg: 'var(--danger-soft)', color: 'var(--danger)', label: 'High' },
  medium: { bg: 'var(--accent-soft)', color: 'var(--accent)', label: 'Medium' },
  low:    { bg: 'var(--surface-2)',   color: 'var(--muted)',  label: 'Low' },
};

const getRelativeDueLabel = (dueDateStr, todayStr) => {
  if (!dueDateStr) return null;
  const due = new Date(dueDateStr + 'T00:00:00');
  const today = new Date(todayStr + 'T00:00:00');
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text: `Overdue by ${Math.abs(diffDays)}d`, overdue: true };
  if (diffDays === 0) return { text: 'Due today', overdue: false, urgent: true };
  if (diffDays === 1) return { text: 'Tomorrow', overdue: false, urgent: true };
  return { text: `In ${diffDays}d`, overdue: false };
};

export const DashboardView = () => {
  const {
    getGreeting,
    expenses,
    todos,
    monthlyBudget,
    todayExpensesTotal,
    openAddExpenseModal,
    openExpenseDetail,
    openAddTaskModal,
    openEditTaskModal,
    setIsBudgetModalOpen,
    setActivePage,
    addExpense,
    toggleTodoCompleted,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
    runway,
  } = useApp();

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const dateFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const animatedRunwayDays = useCountUp(runway.runwayDays, 220);

  // Tasks breakdown
  const pendingTodos = useMemo(() => todos.filter(t => !t.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter(t => t.completed), [todos]);

  // Today's tasks (due today, or created today without dueDate)
  const todaysTasks = useMemo(() => {
    return todos
      .filter(t => t.dueDate === todayStr || (!t.dueDate && !t.completed))
      .sort((a, b) => Number(a.completed) - Number(b.completed))
      .slice(0, 6);
  }, [todos, todayStr]);

  // Upcoming deadlines (overdue + next upcoming pending tasks with dueDate)
  const upcomingDeadlines = useMemo(() => {
    const rank = { high: 0, medium: 1, low: 2 };
    return pendingTodos
      .filter(t => Boolean(t.dueDate))
      .sort((a, b) => {
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
      })
      .slice(0, 5);
  }, [pendingTodos]);

  const overdueCount = useMemo(
    () => pendingTodos.filter(t => t.dueDate && t.dueDate < todayStr).length,
    [pendingTodos, todayStr]
  );

  const dueTodayCount = useMemo(
    () => pendingTodos.filter(t => t.dueDate === todayStr).length,
    [pendingTodos, todayStr]
  );

  // Recent 5 expenses
  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => {
        const dCmp = (b.date || '').localeCompare(a.date || '');
        if (dCmp !== 0) return dCmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      })
      .slice(0, 5);
  }, [expenses]);

  // Quick repeat templates
  const quickRepeats = useMemo(() => getFrequentQuickAdds(expenses, 3), [expenses]);

  // Smart notifications (only relevant alerts)
  const smartAlerts = useMemo(() => {
    const alerts = [];
    if (overdueCount > 0) {
      alerts.push({
        id: 'overdue',
        tone: 'danger',
        text: `You have ${overdueCount} overdue task${overdueCount > 1 ? 's' : ''} needing attention.`,
        actionLabel: 'View Tasks',
        onAction: () => setActivePage('todos'),
      });
    }
    if (dueTodayCount > 0) {
      alerts.push({
        id: 'due-today',
        tone: 'accent',
        text: `${dueTodayCount} task${dueTodayCount > 1 ? 's are' : ' is'} due today.`,
        actionLabel: 'Review',
        onAction: () => setActivePage('todos'),
      });
    }
    if (monthlyBudget > 0) {
      if (runway.remainingBudget < 0) {
        alerts.push({
          id: 'over-budget',
          tone: 'danger',
          text: `Monthly budget exceeded by ${formatCurrency(Math.abs(runway.remainingBudget))}.`,
          actionLabel: 'Adjust',
          onAction: () => setIsBudgetModalOpen(true),
        });
      } else if (runway.remainingBudget <= monthlyBudget * 0.2) {
        alerts.push({
          id: 'low-budget',
          tone: 'accent',
          text: `Budget running low: ${formatCurrency(runway.remainingBudget)} left for ${runway.daysRemainingInMonth} days.`,
          actionLabel: 'Budget',
          onAction: () => setIsBudgetModalOpen(true),
        });
      }
    }
    return alerts;
  }, [overdueCount, dueTodayCount, monthlyBudget, runway, formatCurrency, setActivePage, setIsBudgetModalOpen]);

  const contextMessage = useMemo(() => {
    if (pendingTodos.length === 0 && todayExpensesTotal === 0) {
      return 'All caught up for today — no pending tasks or expenses logged yet.';
    }
    const taskPart = pendingTodos.length > 0
      ? `${pendingTodos.length} pending task${pendingTodos.length === 1 ? '' : 's'}`
      : 'all tasks complete';
    const spendPart = `spent ${formatCurrency(todayExpensesTotal)} today`;
    return `You have ${taskPart} and ${spendPart}.`;
  }, [pendingTodos.length, todayExpensesTotal, formatCurrency]);

  const budgetPct = monthlyBudget > 0
    ? Math.min(100, Math.round((runway.monthSpent / monthlyBudget) * 100))
    : 0;

  return (
    <>
      <div className="ledger-primary-col" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ── 1. WELCOME HEADER ── */}
        <div className="margin-rule-bottom overview-header">
          <div style={{ minWidth: 0 }}>
            <div className="label-caps" style={{ marginBottom: 4 }}>
              {dateFormatted}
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
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--muted)' }}>
              {contextMessage}
            </p>
          </div>

          <div className="overview-header-actions">
            <button
              type="button"
              onClick={() => openAddTaskModal()}
              className="btn btn-secondary btn-compact"
            >
              <Plus size={14} />
              <span>Add Task</span>
            </button>
            <button
              type="button"
              onClick={() => openAddExpenseModal()}
              className="btn btn-primary btn-compact"
            >
              <Plus size={14} />
              <span>Add Expense</span>
            </button>
          </div>
        </div>

        {/* ── 2. SMART NOTIFICATIONS ── */}
        {smartAlerts.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {smartAlerts.map(alert => (
              <div
                key={alert.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-control)',
                  background: alert.tone === 'danger' ? 'var(--danger-soft)' : 'var(--accent-soft)',
                  border: `1px solid ${alert.tone === 'danger' ? 'var(--danger-border)' : 'var(--line)'}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  {alert.tone === 'danger' ? (
                    <AlertTriangle size={16} color="var(--danger)" style={{ flexShrink: 0 }} />
                  ) : (
                    <Bell size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
                  )}
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                    {alert.text}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={alert.onAction}
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: alert.tone === 'danger' ? 'var(--danger)' : 'var(--accent)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {alert.actionLabel}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ── 3. TODAY'S SNAPSHOT ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
          }}
        >
          <div className="ledger-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-caps">Today&apos;s Spend</span>
              <Receipt size={14} color="var(--muted)" />
            </div>
            <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)' }}>
              {formatCurrency(todayExpensesTotal)}
            </div>
          </div>

          <div className="ledger-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-caps">Pending Tasks</span>
              <Clock size={14} color="var(--muted)" />
            </div>
            <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--ink)' }}>
              {pendingTodos.length}
            </div>
          </div>

          <div className="ledger-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-caps">Completed</span>
              <CheckCircle2 size={14} color="var(--success)" />
            </div>
            <div className="font-display tnum" style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--success)' }}>
              {completedTodos.length}
            </div>
          </div>

          <div className="ledger-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="label-caps">Deadlines</span>
              <CalendarDays size={14} color={overdueCount > 0 ? 'var(--danger)' : 'var(--muted)'} />
            </div>
            <div
              className="font-display tnum"
              style={{ fontSize: '1.375rem', fontWeight: 600, color: overdueCount > 0 ? 'var(--danger)' : 'var(--ink)' }}
            >
              {upcomingDeadlines.length}
            </div>
          </div>
        </div>

        {/* ── 4. BUDGET RUNWAY ── */}
        <section className="ledger-card" aria-label="Budget runway">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Wallet size={16} color="var(--accent)" />
              <span className="label-caps">Budget Runway</span>
            </div>
            <button
              type="button"
              onClick={() => setIsBudgetModalOpen(true)}
              className="btn btn-secondary btn-compact"
            >
              {monthlyBudget > 0 ? 'Edit Budget' : 'Set Budget'}
            </button>
          </div>

          {monthlyBudget <= 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
              Set a monthly budget to track your remaining allowance, safe daily spending pace, and runway days.
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <div>
                  <span className="font-display tnum" style={{ fontSize: '1.75rem', fontWeight: 600, color: runway.remainingBudget < 0 ? 'var(--danger)' : 'var(--ink)' }}>
                    {runway.remainingBudget <= 0 ? '0 days' : `${animatedRunwayDays} days`}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--muted)', marginLeft: 8 }}>
                    runway · {runway.daysRemainingInMonth} days left in month
                  </span>
                </div>
                <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                  {budgetPct}% used
                </span>
              </div>

              <div
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: 'var(--surface-2)',
                  overflow: 'hidden',
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${budgetPct}%`,
                    background: runway.remainingBudget < 0 ? 'var(--danger)' : 'var(--accent)',
                    borderRadius: 999,
                    transition: 'width 250ms ease',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 12,
                }}
              >
                <div>
                  <div className="label-caps">Monthly Budget</div>
                  <div className="tnum" style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>
                    {formatCurrency(monthlyBudget)}
                  </div>
                </div>
                <div>
                  <div className="label-caps">Spent</div>
                  <div className="tnum" style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>
                    {formatCurrency(runway.monthSpent)}
                  </div>
                </div>
                <div>
                  <div className="label-caps">{runway.remainingBudget < 0 ? 'Over Budget' : 'Remaining'}</div>
                  <div className="tnum" style={{ fontSize: 14.5, fontWeight: 600, color: runway.remainingBudget < 0 ? 'var(--danger)' : 'var(--success)', marginTop: 2 }}>
                    {formatCurrency(Math.abs(runway.remainingBudget))}
                  </div>
                </div>
                <div>
                  <div className="label-caps">Safe Daily Pace</div>
                  <div className="tnum" style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>
                    {formatCurrency(Math.round(runway.safeDailySpend))}/day
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {/* ── 5. TODAY'S TASKS & UPCOMING DEADLINES ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {/* Today's Tasks */}
          <section className="ledger-card" aria-label="Today's tasks">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
              <span className="label-caps">Today&apos;s Tasks</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => openAddTaskModal()}
                  className="btn btn-secondary btn-compact"
                >
                  <Plus size={13} />
                  <span>Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('todos')}
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span>View All</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {todaysTasks.length === 0 ? (
              <p style={{ margin: '8px 0', fontSize: 13.5, color: 'var(--muted)' }}>
                No tasks scheduled for today.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {todaysTasks.map(todo => {
                  const pStyle = PRIORITY_STYLES[todo.priority] || PRIORITY_STYLES.medium;
                  return (
                    <div
                      key={todo.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-control)',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--line-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <button
                          type="button"
                          onClick={() => toggleTodoCompleted(todo.id)}
                          aria-label={todo.completed ? `Mark "${todo.title}" incomplete` : `Mark "${todo.title}" complete`}
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 5,
                            border: `1.5px solid ${todo.completed ? 'var(--success)' : 'var(--line)'}`,
                            background: todo.completed ? 'var(--success)' : 'transparent',
                            color: 'var(--on-success)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          {todo.completed && <Check size={12} strokeWidth={2.5} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTaskModal(todo)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13.5,
                              fontWeight: 500,
                              color: todo.completed ? 'var(--muted)' : 'var(--ink)',
                              textDecoration: todo.completed ? 'line-through' : 'none',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {todo.title}
                          </div>
                          {todo.dueTime && (
                            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                              {todo.dueTime}
                            </div>
                          )}
                        </button>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          background: pStyle.bg,
                          color: pStyle.color,
                          flexShrink: 0,
                        }}
                      >
                        {pStyle.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Upcoming Deadlines */}
          <section className="ledger-card" aria-label="Upcoming deadlines">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span className="label-caps">Upcoming Deadlines</span>
              <button
                type="button"
                onClick={() => setActivePage('calendar')}
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--accent)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>Calendar</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p style={{ margin: '8px 0', fontSize: 13.5, color: 'var(--muted)' }}>
                No upcoming deadlines.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {upcomingDeadlines.map(todo => {
                  const rel = getRelativeDueLabel(todo.dueDate, todayStr);
                  const pStyle = PRIORITY_STYLES[todo.priority] || PRIORITY_STYLES.medium;
                  return (
                    <button
                      key={todo.id}
                      type="button"
                      onClick={() => openEditTaskModal(todo)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-control)',
                        background: rel?.overdue ? 'var(--danger-soft)' : 'var(--surface-2)',
                        border: `1px solid ${rel?.overdue ? 'var(--danger-border)' : 'var(--line-subtle)'}`,
                        cursor: 'pointer',
                        textAlign: 'left',
                        width: '100%',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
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
                          {todo.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: rel?.overdue ? 'var(--danger)' : 'var(--muted)', marginTop: 2 }}>
                          {formatDate(todo.dueDate)} · {rel?.text}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          background: pStyle.bg,
                          color: pStyle.color,
                          flexShrink: 0,
                        }}
                      >
                        {pStyle.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* ── 6. RECENT EXPENSES ── */}
        <section className="ledger-card" aria-label="Recent expenses">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 10 }}>
            <span className="label-caps">Recent Expenses</span>
            <button
              type="button"
              onClick={() => setActivePage('expenses')}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--accent)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span>View All Expenses</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No expenses yet"
              description="Log your first expense to start tracking your daily spending."
              actionLabel="Add Expense"
              onAction={() => openAddExpenseModal()}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentExpenses.map(exp => {
                const catColor = getCategoryColor(exp.category, theme, customCategories);
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => openExpenseDetail(exp)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-control)',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line-subtle)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: '50%',
                          background: catColor,
                          flexShrink: 0,
                        }}
                      />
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
                          {exp.category || 'Other'} · {formatDate(exp.date)}
                          {exp.paymentMethod ? ` · ${exp.paymentMethod}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="tnum" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                      {formatCurrency(exp.amount)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ── 7. QUICK REPEAT (Mobile) ── */}
        {quickRepeats.length > 0 && (
          <section className="ledger-card sm:hidden" aria-label="Quick repeat expenses">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Zap size={14} color="var(--accent)" />
              <span className="label-caps">Quick Repeat</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {quickRepeats.map(tpl => (
                <button
                  key={`${tpl.title}-${tpl.category}`}
                  type="button"
                  onClick={() =>
                    addExpense({
                      title: tpl.title,
                      amount: tpl.amount,
                      category: tpl.category,
                      paymentMethod: tpl.paymentMethod || 'UPI',
                      date: todayStr,
                    })
                  }
                  className="btn btn-secondary btn-compact"
                >
                  <span>{tpl.title}</span>
                  <span className="tnum" style={{ color: 'var(--muted)' }}>
                    {formatCurrency(tpl.amount)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Desktop Context Rail */}
      <ContextRail
        quickRepeats={quickRepeats}
        railTasks={upcomingDeadlines}
        onQuickRepeat={(tpl) =>
          addExpense({
            title: tpl.title,
            amount: tpl.amount,
            category: tpl.category,
            paymentMethod: tpl.paymentMethod || 'UPI',
            date: todayStr,
          })
        }
        onToggleTask={toggleTodoCompleted}
        onEditTask={openEditTaskModal}
        onAddTask={() => openAddTaskModal()}
        onViewAllTasks={() => setActivePage('todos')}
        formatCurrency={formatCurrency}
        customCategories={customCategories}
        theme={theme}
      />
    </>
  );
};
