import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { ContextRail } from '../components/shell/ContextRail';
import { getCategoryColor } from '../utils/categoryColors';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CalendarView = () => {
  const {
    expenses,
    todos,
    openAddExpenseModal,
    openExpenseDetail,
    openAddTaskModal,
    openEditTaskModal,
    toggleTodoCompleted,
    formatCurrency,
    preferences,
    customCategories,
    theme,
  } = useApp();

  const isMondayFirst = preferences?.firstDayOfWeek !== 'Sunday';
  const DAYS_OF_WEEK = isMondayFirst
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(getLocalDateStr());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const todayStr = getLocalDateStr();
  const pad = n => String(n).padStart(2, '0');

  let firstDayIndex = new Date(year, month, 1).getDay();
  if (isMondayFirst) {
    firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [
    ...Array(firstDayIndex).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  // Max daily spend in active month for circle scaling
  const monthPrefix = `${year}-${pad(month + 1)}`;
  const maxMonthDaySpend = useMemo(() => {
    const byDay = {};
    expenses.forEach(e => {
      if (e.date && e.date.startsWith(monthPrefix)) {
        byDay[e.date] = (byDay[e.date] || 0) + Number(e.amount || 0);
      }
    });
    return Math.max(...Object.values(byDay), 1);
  }, [expenses, monthPrefix]);

  const getDayData = (dateStr) => {
    const dayExp = expenses.filter(e => e.date === dateStr);
    const dayTodos = todos.filter(t => t.dueDate === dateStr);
    const totalSpent = dayExp.reduce((s, e) => s + Number(e.amount || 0), 0);
    return { expenses: dayExp, todos: dayTodos, totalSpent };
  };

  const selectedData = getDayData(selectedDateStr);

  // Mobile 7-day week strip around selectedDateStr
  const mobileWeekDays = useMemo(() => {
    const base = new Date(selectedDateStr + 'T00:00:00');
    const dayOfWeek = base.getDay();
    const diffToStart = isMondayFirst ? (dayOfWeek === 0 ? -6 : 1 - dayOfWeek) : -dayOfWeek;
    const start = new Date(base);
    start.setDate(base.getDate() + diffToStart);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        dateStr: getLocalDateStr(d),
        dayNum: d.getDate(),
        shortName: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      };
    });
  }, [selectedDateStr, isMondayFirst]);

  const shiftMonth = (delta) => {
    const nextMonthDate = new Date(year, month + delta, 1);
    setCurrentDate(nextMonthDate);
    const nextMonthPrefix = `${nextMonthDate.getFullYear()}-${pad(nextMonthDate.getMonth() + 1)}`;
    if (todayStr.startsWith(nextMonthPrefix)) {
      setSelectedDateStr(todayStr);
    } else {
      setSelectedDateStr(`${nextMonthPrefix}-01`);
    }
  };

  const shiftWeek = (deltaDays) => {
    const d = new Date(selectedDateStr + 'T00:00:00');
    d.setDate(d.getDate() + deltaDays);
    const nextStr = getLocalDateStr(d);
    setSelectedDateStr(nextStr);
    setCurrentDate(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const formatSelectedTitle = (dateStr) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <>
      <div className="ledger-primary-col" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* ── Page Header ── */}
        <div
          className="margin-rule-bottom"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="label-caps" style={{ marginBottom: 4 }}>
              Monthly ledger &amp; deadlines
            </div>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(1.5rem, 2.4vw, 1.875rem)',
                fontWeight: 500,
                letterSpacing: '-0.02em',
                color: 'var(--ink)',
                lineHeight: 1.2,
                margin: 0,
              }}
            >
              {MONTH_NAMES[month]} {year}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="btn-icon"
              aria-label="Previous month"
              style={{ border: '1px solid var(--line)', background: 'var(--surface)' }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                const t = new Date();
                setCurrentDate(t);
                setSelectedDateStr(getLocalDateStr(t));
              }}
              className="btn btn-secondary btn-compact"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="btn-icon"
              aria-label="Next month"
              style={{ border: '1px solid var(--line)', background: 'var(--surface)' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Tablet Collapsible Day Inspector */}
        <ContextRail title={`Selected day · ${formatSelectedTitle(selectedDateStr)}`} collapsibleOnly>
            <DayAgendaPanel
              selectedDateStr={selectedDateStr}
              todayStr={todayStr}
              selectedData={selectedData}
              formatSelectedTitle={formatSelectedTitle}
              formatCurrency={formatCurrency}
              openExpenseDetail={openExpenseDetail}
              openAddExpenseModal={openAddExpenseModal}
              openAddTaskModal={openAddTaskModal}
              openEditTaskModal={openEditTaskModal}
              toggleTodoCompleted={toggleTodoCompleted}
              theme={theme}
              customCategories={customCategories}
            />
          </ContextRail>

        {/* ── Desktop & Tablet Month Grid (>= 640px) ── */}
        <div className="hidden sm:block ledger-card" style={{ padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', marginBottom: 8 }}>
            {DAYS_OF_WEEK.map(d => (
              <div key={d} className="label-caps" style={{ padding: '4px 0' }}>{d}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} style={{ minHeight: 84 }} />;
              }

              const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
              const data = getDayData(dateStr);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDateStr;

              // Scaled spend circle size (8px..22px)
              const circleSize = data.totalSpent > 0
                ? Math.round(8 + (data.totalSpent / maxMonthDaySpend) * 14)
                : 0;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(dateStr)}
                  aria-label={`${formatSelectedTitle(dateStr)}${data.totalSpent > 0 ? `, spent ${formatCurrency(data.totalSpent)}` : ''}`}
                  aria-pressed={isSelected}
                  style={{
                    minHeight: 84,
                    padding: 8,
                    borderRadius: 'var(--radius-control)',
                    border: isSelected ? '2px solid var(--accent)' : '1px solid var(--line)',
                    background: isSelected ? 'var(--accent-soft)' : 'var(--bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'stretch',
                    cursor: 'pointer',
                    textAlign: 'left',
                    minWidth: 0,
                    overflow: 'hidden',
                  }}
                >
                  {/* Top row: Day number + scaled spend circle */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span
                      className="tnum"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: isToday ? 'var(--ink)' : 'transparent',
                        color: isToday ? 'var(--bg)' : 'var(--ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12.5,
                        fontWeight: isToday || isSelected ? 700 : 500,
                      }}
                    >
                      {day}
                    </span>

                    {circleSize > 0 && (
                      <span
                        title={formatCurrency(data.totalSpent)}
                        style={{
                          width: circleSize,
                          height: circleSize,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          opacity: 0.85,
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>

                  {/* Bottom: Spend label + Deadline tags */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                    {data.totalSpent > 0 && (
                      <span className="tnum" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--muted)' }}>
                        {formatCurrency(data.totalSpent)}
                      </span>
                    )}
                    {data.todos.slice(0, 2).map(t => (
                      <span
                        key={t.id}
                        style={{
                          fontSize: 10.5,
                          fontWeight: 500,
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: 'var(--surface)',
                          border: '1px solid var(--line)',
                          color: t.completed ? 'var(--muted)' : 'var(--ink)',
                          textDecoration: t.completed ? 'line-through' : 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {t.title}
                      </span>
                    ))}
                    {data.todos.length > 2 && (
                      <span style={{ fontSize: 10, color: 'var(--muted)' }}>
                        +{data.todos.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Mobile Week Strip + Agenda (< 640px) ── */}
        <div className="flex sm:hidden flex-col gap-3">
          <div className="ledger-card" style={{ padding: '12px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <button type="button" onClick={() => shiftWeek(-7)} className="btn-icon" aria-label="Previous week">
                <ChevronLeft size={16} />
              </button>
              <span className="label-caps" style={{ color: 'var(--ink)' }}>Week view</span>
              <button type="button" onClick={() => shiftWeek(7)} className="btn-icon" aria-label="Next week">
                <ChevronRight size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {mobileWeekDays.map(d => {
                const data = getDayData(d.dateStr);
                const isSelected = d.dateStr === selectedDateStr;
                const isToday = d.dateStr === todayStr;
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDateStr(d.dateStr)}
                    aria-pressed={isSelected}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      padding: '8px 2px',
                      minHeight: 58,
                      borderRadius: 'var(--radius-control)',
                      border: isSelected ? '2px solid var(--accent)' : '1px solid var(--line)',
                      background: isSelected ? 'var(--accent-soft)' : 'var(--bg)',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: 10.5, color: 'var(--muted)', fontWeight: 500 }}>{d.shortName}</span>
                    <span
                      className="tnum"
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: isToday ? 'var(--accent)' : 'var(--ink)',
                      }}
                    >
                      {d.dayNum}
                    </span>
                    <div style={{ display: 'flex', gap: 3, height: 5 }}>
                      {data.totalSpent > 0 && <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent)' }} />}
                      {data.todos.length > 0 && <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--success)' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <DayAgendaPanel
            selectedDateStr={selectedDateStr}
            todayStr={todayStr}
            selectedData={selectedData}
            formatSelectedTitle={formatSelectedTitle}
            formatCurrency={formatCurrency}
            openExpenseDetail={openExpenseDetail}
            openAddExpenseModal={openAddExpenseModal}
            openAddTaskModal={openAddTaskModal}
            openEditTaskModal={openEditTaskModal}
            toggleTodoCompleted={toggleTodoCompleted}
            theme={theme}
            customCategories={customCategories}
          />
        </div>
      </div>

      {/* Desktop Right Context Rail: Day Agenda */}
      <ContextRail title="Selected day" desktopOnly>
        <DayAgendaPanel
          selectedDateStr={selectedDateStr}
          todayStr={todayStr}
          selectedData={selectedData}
          formatSelectedTitle={formatSelectedTitle}
          formatCurrency={formatCurrency}
          openExpenseDetail={openExpenseDetail}
          openAddExpenseModal={openAddExpenseModal}
          openAddTaskModal={openAddTaskModal}
          openEditTaskModal={openEditTaskModal}
          toggleTodoCompleted={toggleTodoCompleted}
          theme={theme}
          customCategories={customCategories}
        />
      </ContextRail>
    </>
  );
};

const DayAgendaPanel = ({
  selectedDateStr,
  todayStr,
  selectedData,
  formatSelectedTitle,
  formatCurrency,
  openExpenseDetail,
  openAddExpenseModal,
  openAddTaskModal,
  openEditTaskModal,
  toggleTodoCompleted,
  theme,
  customCategories,
}) => (
  <div className="ledger-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
    <div>
      <div className="label-caps" style={{ marginBottom: 4 }}>
        {selectedDateStr === todayStr ? 'Today' : selectedDateStr}
      </div>
      <div className="font-display" style={{ fontSize: 17, fontWeight: 500, color: 'var(--ink)' }}>
        {formatSelectedTitle(selectedDateStr)}
      </div>
    </div>

    {/* Day Spending */}
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <span className="label-caps">Spending</span>
        <span className="font-display tnum" style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
          {formatCurrency(selectedData.totalSpent)}
        </span>
      </div>

      {selectedData.expenses.length === 0 ? (
        <div className="font-display" style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--muted)' }}>
          No entries recorded.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {selectedData.expenses.map(exp => (
            <button
              key={exp.id}
              type="button"
              onClick={() => openExpenseDetail(exp)}
              className="row-hover"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '7px 6px',
                margin: '0 -6px',
                border: 'none',
                borderRadius: 8,
                background: 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: getCategoryColor(exp.category, theme, customCategories), flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {exp.title}
                </span>
              </span>
              <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                {formatCurrency(exp.amount)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>

    {/* Due Tasks */}
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
      <div className="label-caps" style={{ marginBottom: 8 }}>
        Deadlines ({selectedData.todos.length})
      </div>
      {selectedData.todos.length === 0 ? (
        <div className="font-display" style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--muted)' }}>
          No deadlines due.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {selectedData.todos.map(todo => (
            <div key={todo.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                onClick={() => toggleTodoCompleted(todo.id)}
                aria-label={`Toggle "${todo.title}"`}
                className="task-check-hit"
              >
                <span className={`task-check-box${todo.completed ? ' checked' : ''}`}>
                  {todo.completed && <Check size={12} strokeWidth={2.5} />}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openEditTaskModal(todo)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 36,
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

    {/* Quick Day Actions */}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
      <button type="button" onClick={() => openAddExpenseModal(selectedDateStr)} className="btn btn-secondary btn-compact">
        <Plus size={13} />
        <span>Expense</span>
      </button>
      <button type="button" onClick={() => openAddTaskModal(selectedDateStr)} className="btn btn-secondary btn-compact">
        <Plus size={13} />
        <span>Task</span>
      </button>
    </div>
  </div>
);
