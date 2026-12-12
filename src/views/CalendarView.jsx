import React, { useState, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from '../components/Portal';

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
  const [isMobileDaySheetOpen, setIsMobileDaySheetOpen] = useState(false);

  const sheetRef = useRef(null);
  const closeSheetRef = useRef(null);

  useDialogA11y({
    isOpen: isMobileDaySheetOpen,
    onClose: () => setIsMobileDaySheetOpen(false),
    containerRef: sheetRef,
    initialFocusRef: closeSheetRef,
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const todayStr = getLocalDateStr();
  const pad = (n) => String(n).padStart(2, '0');

  let firstDayIndex = new Date(year, month, 1).getDay();
  if (isMondayFirst) {
    firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [
    ...Array(firstDayIndex).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  // Index expenses and todos by date + find max daily spend in this month for proportional circles
  const { dayMap, maxMonthDailySpend } = useMemo(() => {
    const map = new Map();
    const prefix = `${year}-${pad(month + 1)}`;

    expenses.forEach((e) => {
      if (!e.date) return;
      if (!map.has(e.date)) map.set(e.date, { expenses: [], todos: [], totalSpent: 0 });
      const entry = map.get(e.date);
      entry.expenses.push(e);
      entry.totalSpent += Number(e.amount || 0);
    });

    todos.forEach((t) => {
      if (!t.dueDate) return;
      if (!map.has(t.dueDate)) map.set(t.dueDate, { expenses: [], todos: [], totalSpent: 0 });
      map.get(t.dueDate).todos.push(t);
    });

    let maxSpend = 0;
    map.forEach((val, key) => {
      if (key.startsWith(prefix) && val.totalSpent > maxSpend) {
        maxSpend = val.totalSpent;
      }
    });

    return { dayMap: map, maxMonthDailySpend: maxSpend };
  }, [expenses, todos, year, month]);

  const getDayData = (dateStr) =>
    dayMap.get(dateStr) || { expenses: [], todos: [], totalSpent: 0 };

  const selectedData = getDayData(selectedDateStr);

  // Mobile Week Strip around selectedDateStr
  const mobileWeekDays = useMemo(() => {
    const base = new Date(`${selectedDateStr}T00:00:00`);
    const dayOfWeek = base.getDay();
    const offsetToStart = isMondayFirst ? (dayOfWeek === 0 ? -6 : 1 - dayOfWeek) : -dayOfWeek;
    const start = new Date(base);
    start.setDate(base.getDate() + offsetToStart);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const dateStr = getLocalDateStr(d);
      return {
        dateStr,
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        data: getDayData(dateStr),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDateStr, isMondayFirst, dayMap]);

  const formatSelectedTitle = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const getCircleDiameter = (spent) => {
    if (spent <= 0 || maxMonthDailySpend <= 0) return 0;
    const ratio = Math.sqrt(spent / maxMonthDailySpend);
    return Math.round(8 + ratio * 16); // 8px..24px
  };

  const renderDayDetailsContent = (onAfterAction) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div className="label-caps">{selectedDateStr === todayStr ? 'Today' : selectedDateStr}</div>
        <div className="font-display" style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>
          {formatSelectedTitle(selectedDateStr)}
        </div>
      </div>

      {/* Spending */}
      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
          <span className="label-caps">Spending</span>
          <span className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
            {formatCurrency(selectedData.totalSpent)}
          </span>
        </div>

        {selectedData.expenses.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>
            No expenses recorded for this date.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
            {selectedData.expenses.map((exp) => {
              const color = getCategoryColor(exp.category, theme, customCategories);
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    onAfterAction?.();
                    openExpenseDetail(exp);
                  }}
                  className="ledger-row-btn"
                  style={{ padding: '10px 12px' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {exp.title}
                    </span>
                  </span>
                  <span className="tnum" style={{ fontSize: 13, fontWeight: 600, flexShrink: 0 }}>
                    {formatCurrency(exp.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tasks Due */}
      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
        <div className="label-caps" style={{ marginBottom: 10 }}>
          Deadlines ({selectedData.todos.length})
        </div>

        {selectedData.todos.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>
            No deadlines due on this date.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {selectedData.todos.map((todo) => (
              <div
                key={todo.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--bg)',
                }}
              >
                <input
                  type="checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodoCompleted(todo.id)}
                  aria-label={`Mark "${todo.title}" completed`}
                  style={{ width: 16, height: 16, accentColor: 'var(--accent)', cursor: 'pointer', flexShrink: 0 }}
                />
                <button
                  type="button"
                  onClick={() => {
                    onAfterAction?.();
                    openEditTaskModal(todo);
                  }}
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
                  }}
                >
                  {todo.title}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Actions */}
      <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
        <button
          type="button"
          onClick={() => {
            onAfterAction?.();
            openAddExpenseModal(selectedDateStr);
          }}
          className="btn btn-primary"
          style={{ flex: 1 }}
        >
          <Plus size={14} />
          <span>Add expense</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onAfterAction?.();
            openAddTaskModal(selectedDateStr);
          }}
          className="btn btn-secondary"
          style={{ flex: 1 }}
        >
          <Plus size={14} />
          <span>Add task</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>Month &amp; Agenda</div>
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
            {MONTH_NAMES[month]} {year}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'var(--muted)', marginRight: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: 'var(--accent)' }} />
              Spend scale
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: 'var(--success)' }} />
              Deadline
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="btn-icon"
            aria-label="Previous month"
            style={{ border: '1px solid var(--line)', backgroundColor: 'var(--surface)' }}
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
            className="btn btn-secondary"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="btn-icon"
            aria-label="Next month"
            style={{ border: '1px solid var(--line)', backgroundColor: 'var(--surface)' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Mobile Week Strip + Agenda (<640px) */}
      <div className="sm:hidden" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          className="ledger-card"
          style={{
            padding: 10,
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 4,
          }}
        >
          {mobileWeekDays.map((wd) => {
            const isSelected = wd.dateStr === selectedDateStr;
            const isToday = wd.dateStr === todayStr;
            const circleSize = getCircleDiameter(wd.data.totalSpent);

            return (
              <button
                key={wd.dateStr}
                type="button"
                onClick={() => setSelectedDateStr(wd.dateStr)}
                aria-pressed={isSelected}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 2px',
                  borderRadius: 'var(--radius-control)',
                  border: `1px solid ${isSelected ? 'var(--accent)' : 'transparent'}`,
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  minHeight: 68,
                }}
              >
                <span style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase' }}>
                  {wd.weekday}
                </span>
                <span
                  className="tnum"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    backgroundColor: isToday ? 'var(--accent)' : 'transparent',
                    color: isToday ? 'var(--on-accent)' : 'var(--ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {wd.dayNum}
                </span>
                <span style={{ height: 14, display: 'flex', alignItems: 'center', gap: 3 }}>
                  {circleSize > 0 && (
                    <span
                      style={{
                        width: Math.min(circleSize, 12),
                        height: Math.min(circleSize, 12),
                        borderRadius: '50%',
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  )}
                  {wd.data.todos.length > 0 && (
                    <span style={{ width: 6, height: 6, borderRadius: 2, backgroundColor: 'var(--success)' }} />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Agenda Card on Mobile */}
        <div className="ledger-card">
          {renderDayDetailsContent()}
        </div>
      </div>

      {/* Desktop & Tablet Month Grid + Day Details Rail (>=640px) */}
      <div className="hidden sm:grid ledger-two-col">
        <div className="ledger-card" style={{ padding: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', marginBottom: 8 }}>
            {DAYS_OF_WEEK.map((d) => (
              <div key={d} className="label-caps" style={{ padding: '4px 0' }}>
                {d}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} style={{ minHeight: 88 }} aria-hidden="true" />;
              }

              const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
              const data = getDayData(dateStr);
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDateStr;
              const circleDiameter = getCircleDiameter(data.totalSpent);

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(dateStr)}
                  aria-label={`${day} ${MONTH_NAMES[month]} ${year}: ${formatCurrency(data.totalSpent)} spent, ${data.todos.length} deadlines`}
                  aria-pressed={isSelected}
                  style={{
                    minHeight: 88,
                    padding: 8,
                    borderRadius: 'var(--radius-control)',
                    border: isSelected ? '2px solid var(--accent)' : '1px solid var(--line)',
                    backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'stretch',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: 'var(--ink)',
                    minWidth: 0,
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span
                      className="tnum"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        backgroundColor: isToday ? 'var(--accent)' : 'transparent',
                        color: isToday ? 'var(--on-accent)' : 'var(--ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {day}
                    </span>

                    {/* Spend-scaled circle */}
                    {circleDiameter > 0 && (
                      <span
                        title={`${formatCurrency(data.totalSpent)} spent`}
                        style={{
                          width: circleDiameter,
                          height: circleDiameter,
                          borderRadius: '50%',
                          backgroundColor: 'var(--accent)',
                          opacity: 0.85,
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>

                  {/* Deadline tags + spend label */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                    {data.todos.slice(0, 2).map((t) => (
                      <span
                        key={t.id}
                        style={{
                          display: 'block',
                          fontSize: 10,
                          fontWeight: 500,
                          padding: '2px 5px',
                          borderRadius: 4,
                          backgroundColor: 'var(--surface)',
                          borderLeft: '2px solid var(--success)',
                          color: 'var(--ink)',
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
                    {data.totalSpent > 0 && (
                      <span className="tnum" style={{ fontSize: 10, color: 'var(--muted)' }}>
                        {formatCurrency(data.totalSpent)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Context Rail: Day Details */}
        <aside className="ledger-context-rail">
          <div className="ledger-card">
            {renderDayDetailsContent()}
          </div>
        </aside>
      </div>

      {/* Mobile Day Bottom Sheet (if triggered) */}
      {isMobileDaySheetOpen && (
        <Portal>
          <div
            className="overlay-backdrop"
            onClick={() => setIsMobileDaySheetOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Day details"
          >
            <div
              ref={sheetRef}
              tabIndex={-1}
              className="ledger-modal"
              style={{ padding: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-grab-handle" />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  ref={closeSheetRef}
                  type="button"
                  onClick={() => setIsMobileDaySheetOpen(false)}
                  className="btn-icon"
                  aria-label="Close day details"
                >
                  <X size={18} />
                </button>
              </div>
              {renderDayDetailsContent(() => setIsMobileDaySheetOpen(false))}
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};
