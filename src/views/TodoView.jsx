import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  List,
  Columns3,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { ContextRail } from '../components/shell/ContextRail';
import { EmptyState } from '../components/EmptyState';

export const TodoView = () => {
  const {
    todos,
    addTodo,
    openAddTaskModal,
    openEditTaskModal,
    toggleTodoCompleted,
    deleteTodo,
  } = useApp();

  const today = new Date();
  const todayStr = getLocalDateStr(today);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndStr = getLocalDateStr(weekEnd);

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'board'
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Inline quick-add state
  const [inlineTitle, setInlineTitle] = useState('');
  const [inlinePriority, setInlinePriority] = useState('Medium');
  const [inlineDate, setInlineDate] = useState(todayStr);

  const pendingList = todos.filter(t => !t.completed);
  const doneCount = todos.filter(t => t.completed).length;
  const totalCount = todos.length;
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const highCount = pendingList.filter(t => t.priority === 'High').length;
  const mediumCount = pendingList.filter(t => t.priority === 'Medium').length;
  const lowCount = pendingList.filter(t => t.priority === 'Low').length;

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return todos.filter(t => {
      if (q && !(t.title || '').toLowerCase().includes(q) && !(t.tag || '').toLowerCase().includes(q)) {
        return false;
      }
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [todos, searchTerm, priorityFilter]);

  // Group into Overdue, Today, This week, Later, Completed
  const grouped = useMemo(() => {
    const groups = {
      overdue: [],
      today: [],
      thisWeek: [],
      later: [],
      completed: [],
    };
    filtered.forEach(t => {
      if (t.completed) {
        groups.completed.push(t);
      } else if (t.dueDate && t.dueDate < todayStr) {
        groups.overdue.push(t);
      } else if (t.dueDate === todayStr) {
        groups.today.push(t);
      } else if (t.dueDate && t.dueDate <= weekEndStr) {
        groups.thisWeek.push(t);
      } else {
        groups.later.push(t);
      }
    });
    return groups;
  }, [filtered, todayStr, weekEndStr]);

  const handleInlineAdd = (e) => {
    e.preventDefault();
    if (!inlineTitle.trim()) return;
    const ok = addTodo({
      title: inlineTitle.trim(),
      priority: inlinePriority,
      dueDate: inlineDate || todayStr,
    });
    if (ok) {
      setInlineTitle('');
    }
  };

  const getPriorityTone = (p) => {
    if (p === 'High') return 'var(--danger)';
    if (p === 'Medium') return 'var(--warning)';
    return 'var(--success)';
  };

  const formatDateLabel = (dateStr) => {
    if (!dateStr) return 'No date';
    if (dateStr === todayStr) return 'Today';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const renderTaskRow = (todo, isLast = false, compact = false) => {
    const pColor = getPriorityTone(todo.priority);
    return (
      <div
        key={todo.id}
        className="row-hover"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: compact ? '10px 10px' : '11px 12px',
          borderBottom: isLast ? 'none' : '1px solid var(--line-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
          {/* Accessible 44px-mobile Checkbox */}
          <button
            type="button"
            onClick={() => toggleTodoCompleted(todo.id)}
            aria-label={todo.completed ? `Mark "${todo.title}" pending` : `Mark "${todo.title}" done`}
            className="task-check-hit"
          >
            <span className={`task-check-box${todo.completed ? ' checked' : ''}`}>
              {todo.completed && <Check size={13} strokeWidth={2.6} />}
            </span>
          </button>

          {/* Clickable Title & Meta */}
          <button
            type="button"
            onClick={() => openEditTaskModal(todo)}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              padding: 0,
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                fontSize: 14,
                fontWeight: 500,
                color: todo.completed ? 'var(--muted)' : 'var(--ink)',
                textDecoration: todo.completed ? 'line-through' : 'none',
                transition: 'color 180ms ease',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {todo.title}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--muted)' }}>
              <span className="tnum">{formatDateLabel(todo.dueDate)}</span>
              {!todo.completed && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: pColor, fontWeight: 600 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: pColor }} />
                  {todo.priority}
                </span>
              )}
              {todo.tag && (
                <span style={{ padding: '1px 7px', borderRadius: 9999, background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--muted)' }}>
                  {todo.tag}
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Actions */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => openEditTaskModal(todo)}
            className="btn-icon"
            aria-label={`Edit ${todo.title}`}
            title="Edit task"
          >
            <Pencil size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => deleteTodo(todo.id)}
            className="btn-icon"
            aria-label={`Delete ${todo.title}`}
            title="Delete task"
            onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--muted)'}
          >
            <Trash2 size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    );
  };

  const SECTIONS = [
    { key: 'overdue',   title: 'Overdue',   items: grouped.overdue,   accent: 'var(--danger)' },
    { key: 'today',     title: 'Today',     items: grouped.today,     accent: 'var(--accent)' },
    { key: 'thisWeek',  title: 'This week', items: grouped.thisWeek,  accent: 'var(--ink)' },
    { key: 'later',     title: 'Later',     items: grouped.later,     accent: 'var(--muted)' },
    { key: 'completed', title: 'Completed', items: grouped.completed, accent: 'var(--success)' },
  ];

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
              {pendingList.length} pending · {doneCount} completed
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
              Tasks &amp; Deadlines
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* List / Board Toggle */}
            <div
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                gap: 2,
              }}
              role="group"
              aria-label="Task view mode"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  minHeight: 32,
                  padding: '0 10px',
                  borderRadius: 9,
                  border: 'none',
                  background: viewMode === 'list' ? 'var(--accent-soft)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--accent)' : 'var(--muted)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <List size={14} />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('board')}
                aria-pressed={viewMode === 'board'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  minHeight: 32,
                  padding: '0 10px',
                  borderRadius: 9,
                  border: 'none',
                  background: viewMode === 'board' ? 'var(--accent-soft)' : 'transparent',
                  color: viewMode === 'board' ? 'var(--accent)' : 'var(--muted)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Columns3 size={14} />
                <span>Board</span>
              </button>
            </div>

            <button type="button" onClick={() => openAddTaskModal()} className="btn btn-primary btn-compact">
              <Plus size={15} />
              <span>Add task</span>
            </button>
          </div>
        </div>

        {/* ── Inline Add Bar ── */}
        <form
          onSubmit={handleInlineAdd}
          className="ledger-card todo-inline-form"
          style={{ padding: '12px 14px' }}
        >
          <input
            type="text"
            value={inlineTitle}
            onChange={e => setInlineTitle(e.target.value)}
            placeholder="Inline add: type a deadline or study goal..."
            aria-label="Quick inline task input"
            className="ledger-input todo-inline-title"
            style={{ minHeight: 40 }}
          />
          <div className="todo-inline-controls">
            <select
              value={inlinePriority}
              onChange={e => setInlinePriority(e.target.value)}
              aria-label="New task priority"
              className="ledger-input"
              style={{ width: 'auto', minHeight: 40, cursor: 'pointer' }}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <input
              type="date"
              value={inlineDate}
              onChange={e => setInlineDate(e.target.value)}
              aria-label="New task due date"
              className="ledger-input"
              style={{ width: 'auto', minHeight: 40 }}
            />
            <button type="submit" disabled={!inlineTitle.trim()} className="btn btn-primary">
              <Plus size={14} />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* ── Search & Priority Filters ── */}
          <div className="expense-filter-row">
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <Search size={15} color="var(--muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Filter tasks or tags..."
              aria-label="Search tasks"
              className="ledger-input"
              style={{ paddingLeft: 36, minHeight: 38 }}
            />
          </div>

          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="ledger-input expense-sort-select"
            style={{ minHeight: 38, cursor: 'pointer' }}
          >
            <option value="all">Priority: Any</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* ── Task Content: List or Board ── */}
        {filtered.length === 0 ? (
          <div className="ledger-card">
            <EmptyState
              title="No tasks in this view"
              description="Add an assignment, lab deadline, or personal goal above."
              actionLabel="Add task"
              onAction={() => openAddTaskModal()}
            />
          </div>
        ) : viewMode === 'list' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {SECTIONS.filter(sec => sec.items.length > 0).map(sec => (
              <section key={sec.key} aria-label={`${sec.title} tasks`}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px 6px' }}>
                  <span className="label-caps" style={{ color: sec.accent }}>{sec.title}</span>
                  <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>{sec.items.length}</span>
                </div>
                <div className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
                  {sec.items.map((t, idx) => renderTaskRow(t, idx === sec.items.length - 1, false))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 14,
              alignItems: 'flex-start',
            }}
          >
            {SECTIONS.map(sec => (
              <section key={sec.key} className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--line)',
                    background: 'var(--bg)',
                  }}
                >
                  <span className="label-caps" style={{ color: sec.accent }}>{sec.title}</span>
                  <span className="tnum" style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{sec.items.length}</span>
                </div>
                {sec.items.length === 0 ? (
                  <div className="font-display" style={{ padding: '20px 14px', fontSize: 13, fontStyle: 'italic', color: 'var(--muted)' }}>
                    Empty column
                  </div>
                ) : (
                  <div>
                    {sec.items.map((t, idx) => renderTaskRow(t, idx === sec.items.length - 1, true))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Right Context Rail: Task Completion Summary */}
      <ContextRail title="Task progress">
        <div className="ledger-card" style={{ padding: 16 }}>
          <div className="label-caps" style={{ marginBottom: 6 }}>Completion</div>
          <div className="font-display tnum" style={{ fontSize: 26, fontWeight: 600, color: 'var(--ink)' }}>
            {doneCount} <span style={{ fontSize: 14, fontFamily: 'var(--font-ui)', color: 'var(--muted)', fontWeight: 400 }}>of {totalCount} done</span>
          </div>
          <div style={{ width: '100%', height: 6, borderRadius: 9999, background: 'var(--surface-2)', marginTop: 12, overflow: 'hidden' }}>
            <div style={{ width: `${completionPct}%`, height: '100%', background: 'var(--success)', transition: 'width 220ms ease' }} />
          </div>
        </div>

        <div className="ledger-card" style={{ padding: 16 }}>
          <div className="label-caps" style={{ marginBottom: 10 }}>Pending by priority</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'High',   count: highCount,   color: 'var(--danger)' },
              { label: 'Medium', count: mediumCount, color: 'var(--warning)' },
              { label: 'Low',    count: lowCount,    color: 'var(--success)' },
            ].map(p => (
              <div key={p.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ink)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
                  <span>{p.label}</span>
                </span>
                <span className="tnum" style={{ fontWeight: 600 }}>{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      </ContextRail>
    </>
  );
};
