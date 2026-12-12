import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  List,
  Columns3,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';

export const TodoView = () => {
  const {
    todos,
    addTodo,
    openAddTaskModal,
    openEditTaskModal,
    toggleTodoCompleted,
    deleteTodo,
    formatDate,
    theme,
  } = useApp();

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const weekEndDate = new Date(now);
  weekEndDate.setDate(weekEndDate.getDate() + 7);
  const weekEndStr = getLocalDateStr(weekEndDate);

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'board'
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Inline quick-add state
  const [inlineTitle, setInlineTitle] = useState('');
  const [inlinePriority, setInlinePriority] = useState('Medium');
  const [inlineDate, setInlineDate] = useState(todayStr);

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

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return todos.filter((t) => {
      if (q) {
        const matchTitle = (t.title || '').toLowerCase().includes(q);
        const matchTag = (t.tag || '').toLowerCase().includes(q);
        if (!matchTitle && !matchTag) return false;
      }
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [todos, searchTerm, priorityFilter]);

  const groups = useMemo(() => {
    const bucket = {
      overdue: [],
      today: [],
      week: [],
      later: [],
      completed: [],
    };
    filtered.forEach((t) => {
      if (t.completed) {
        bucket.completed.push(t);
      } else if (t.dueDate && t.dueDate < todayStr) {
        bucket.overdue.push(t);
      } else if (t.dueDate === todayStr) {
        bucket.today.push(t);
      } else if (t.dueDate && t.dueDate <= weekEndStr) {
        bucket.week.push(t);
      } else {
        bucket.later.push(t);
      }
    });
    return bucket;
  }, [filtered, todayStr, weekEndStr]);

  const pendingCount = todos.filter((t) => !t.completed).length;
  const doneCount = todos.filter((t) => t.completed).length;
  const totalCount = todos.length;
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const getPriorityDot = (p) => {
    if (p === 'High') return 'var(--danger)';
    if (p === 'Medium') return 'var(--warning)';
    return 'var(--success)';
  };

  const renderTaskRow = (todo) => (
    <div
      key={todo.id}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '12px 14px',
        borderBottom: '1px solid var(--line-subtle)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => toggleTodoCompleted(todo.id)}
          aria-label={`Mark "${todo.title}" ${todo.completed ? 'pending' : 'completed'}`}
          style={{
            width: 18,
            height: 18,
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
            color: 'var(--ink)',
          }}
        >
          <span
            className="task-title-strike"
            style={{
              display: 'block',
              fontSize: 14,
              fontWeight: 500,
              color: todo.completed ? 'var(--muted)' : 'var(--ink)',
              textDecoration: todo.completed ? 'line-through' : 'none',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {todo.title}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, fontSize: 12, color: 'var(--muted)', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: getPriorityDot(todo.priority) }} />
              {todo.priority}
            </span>
            <span className="tnum">· {todo.dueDate === todayStr ? 'Today' : formatDate(todo.dueDate)}</span>
            {todo.tag && (
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: 6,
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  fontSize: 11,
                }}
              >
                {todo.tag}
              </span>
            )}
          </span>
        </button>
      </div>

      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => openEditTaskModal(todo)}
          className="btn-icon"
          aria-label={`Edit ${todo.title}`}
          title="Edit task"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          onClick={() => deleteTodo(todo.id)}
          className="btn-icon"
          aria-label={`Delete ${todo.title}`}
          title="Delete task"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );

  const SECTIONS = [
    { key: 'overdue', title: 'Overdue', list: groups.overdue, accent: 'var(--danger)' },
    { key: 'today', title: 'Today', list: groups.today, accent: 'var(--accent)' },
    { key: 'week', title: 'This week', list: groups.week, accent: 'var(--ink)' },
    { key: 'later', title: 'Later', list: groups.later, accent: 'var(--muted)' },
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>
            {pendingCount} pending · {doneCount} done ({completionPct}%)
          </div>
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
            Tasks &amp; Deadlines
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* List / Board Toggle */}
          <div
            role="group"
            aria-label="Task view mode"
            style={{
              display: 'inline-flex',
              padding: 3,
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--line)',
              gap: 2,
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`chip${viewMode === 'list' ? ' active' : ''}`}
              style={{ border: 'none', minHeight: 32 }}
            >
              <List size={14} />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`chip${viewMode === 'board' ? ' active' : ''}`}
              style={{ border: 'none', minHeight: 32 }}
            >
              <Columns3 size={14} />
              <span>Board</span>
            </button>
          </div>

          <button type="button" onClick={() => openAddTaskModal()} className="btn btn-primary">
            <Plus size={14} strokeWidth={2.2} />
            <span>Add task</span>
          </button>
        </div>
      </div>

      {/* Inline Quick Add Bar */}
      <form
        onSubmit={handleInlineAdd}
        className="ledger-card"
        style={{
          padding: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <input
          type="text"
          value={inlineTitle}
          onChange={(e) => setInlineTitle(e.target.value)}
          placeholder="Add a task inline (e.g. Submit OS lab record)..."
          className="ledger-input"
          aria-label="Quick add task title"
          style={{ flex: '1 1 220px' }}
        />
        <select
          value={inlinePriority}
          onChange={(e) => setInlinePriority(e.target.value)}
          className="ledger-input"
          aria-label="New task priority"
          style={{ width: 'auto', minWidth: 110, cursor: 'pointer' }}
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <input
          type="date"
          value={inlineDate}
          onChange={(e) => setInlineDate(e.target.value)}
          className="ledger-input"
          aria-label="New task due date"
          style={{ width: 'auto' }}
        />
        <button type="submit" disabled={!inlineTitle.trim()} className="btn btn-primary">
          <Plus size={14} />
          <span>Add</span>
        </button>
      </form>

      {/* Filter Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <Search
            size={15}
            color="var(--muted)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tasks or subject tags..."
            className="ledger-input"
            style={{ paddingLeft: 36, paddingRight: searchTerm ? 36 : 12 }}
            aria-label="Search tasks"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="btn-icon"
              aria-label="Clear task search"
              style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 30, height: 30, minWidth: 30, minHeight: 30 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="ledger-input"
          aria-label="Filter tasks by priority"
          style={{ width: 'auto', minWidth: 150, cursor: 'pointer' }}
        >
          <option value="all">Priority: All</option>
          <option value="High">Priority: High</option>
          <option value="Medium">Priority: Medium</option>
          <option value="Low">Priority: Low</option>
        </select>
      </div>

      {/* Main Content: Empty / List / Board */}
      {filtered.length === 0 ? (
        <EmptyState
          sentence={
            todos.length === 0
              ? 'No deadlines on your docket yet — add your next assignment or reminder.'
              : 'No tasks match your current filter.'
          }
          actionLabel={todos.length === 0 ? 'Add task' : 'Clear filters'}
          onAction={() => {
            if (todos.length === 0) openAddTaskModal();
            else {
              setSearchTerm('');
              setPriorityFilter('all');
            }
          }}
          theme={theme}
        />
      ) : viewMode === 'list' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {SECTIONS.map((sec) =>
            sec.list.length > 0 ? (
              <section key={sec.key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
                  <span className="label-caps" style={{ color: sec.accent }}>
                    {sec.title}
                  </span>
                  <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {sec.list.length}
                  </span>
                </div>
                <div className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
                  {sec.list.map(renderTaskRow)}
                </div>
              </section>
            ) : null
          )}

          {groups.completed.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
                <span className="label-caps">Completed</span>
                <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {groups.completed.length}
                </span>
              </div>
              <div className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
                {groups.completed.map(renderTaskRow)}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Board View */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
          {SECTIONS.map((sec) => (
            <div key={sec.key} className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderBottom: '1px solid var(--line)',
                  backgroundColor: 'var(--surface-2)',
                }}
              >
                <span className="label-caps" style={{ color: sec.accent }}>{sec.title}</span>
                <span className="tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>{sec.list.length}</span>
              </div>
              {sec.list.length === 0 ? (
                <div style={{ padding: 16, fontSize: 12, color: 'var(--muted)' }}>
                  Nothing in {sec.title.toLowerCase()}.
                </div>
              ) : (
                <div>{sec.list.map(renderTaskRow)}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
