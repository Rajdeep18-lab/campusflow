import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  ArrowRight,
  Plus,
  Sun,
  Moon,
  SlidersHorizontal,
  Compass,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

const PAGES = [
  { id: 'dashboard', label: 'Go to Overview', keywords: 'dashboard home overview runway' },
  { id: 'expenses', label: 'Go to Expenses', keywords: 'expenses transactions ledger spending' },
  { id: 'todos', label: 'Go to Tasks', keywords: 'tasks todo deadlines checklist' },
  { id: 'calendar', label: 'Go to Calendar', keywords: 'calendar month schedule' },
  { id: 'analytics', label: 'Go to Analytics', keywords: 'analytics charts report insights' },
  { id: 'profile', label: 'Go to Profile', keywords: 'profile account avatar password' },
  { id: 'settings', label: 'Go to Settings', keywords: 'settings theme currency backup' },
];

export const GlobalSearchModal = () => {
  const {
    isGlobalSearchOpen,
    setIsGlobalSearchOpen,
    expenses,
    todos,
    setActivePage,
    openExpenseDetail,
    openAddExpenseModal,
    openAddTaskModal,
    openEditTaskModal,
    setIsBudgetModalOpen,
    toggleTheme,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  const [query, setQuery] = useState('');
  const modalRef = useRef(null);
  const inputRef = useRef(null);

  const handleClose = () => {
    setIsGlobalSearchOpen(false);
    setQuery('');
  };

  useDialogA11y({
    isOpen: isGlobalSearchOpen,
    onClose: handleClose,
    containerRef: modalRef,
    initialFocusRef: inputRef,
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setIsGlobalSearchOpen]);

  const q = query.trim().toLowerCase();

  const commands = useMemo(() => {
    const list = [
      {
        id: 'cmd-add-expense',
        label: 'Add expense',
        hint: 'Command entry',
        icon: Plus,
        keywords: 'add expense new spend log',
        run: () => openAddExpenseModal(),
      },
      {
        id: 'cmd-add-task',
        label: 'Add task',
        hint: 'New deadline',
        icon: Plus,
        keywords: 'add task new todo deadline',
        run: () => openAddTaskModal(),
      },
      {
        id: 'cmd-set-budget',
        label: 'Set monthly budget',
        hint: 'Budget runway',
        icon: SlidersHorizontal,
        keywords: 'budget limit runway',
        run: () => setIsBudgetModalOpen(true),
      },
      {
        id: 'cmd-toggle-theme',
        label: theme === 'dark' ? 'Switch to Paper (Light) theme' : 'Switch to Ink (Dark) theme',
        hint: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        keywords: 'theme light dark paper ink mode',
        run: () => toggleTheme(),
      },
    ];
    if (!q) return list;
    return list.filter(
      (c) => c.label.toLowerCase().includes(q) || c.keywords.includes(q)
    );
  }, [q, theme, openAddExpenseModal, openAddTaskModal, setIsBudgetModalOpen, toggleTheme]);

  const matchingPages = useMemo(() => {
    if (!q) return PAGES;
    return PAGES.filter(
      (p) => p.label.toLowerCase().includes(q) || p.keywords.includes(q)
    );
  }, [q]);

  const matchingExpenses = useMemo(() => {
    if (!q) return [];
    return expenses
      .filter(
        (e) =>
          (e.title || '').toLowerCase().includes(q) ||
          (e.category || '').toLowerCase().includes(q) ||
          (e.paymentMethod || '').toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q) ||
          String(e.amount ?? '').includes(q)
      )
      .slice(0, 6);
  }, [q, expenses]);

  const matchingTodos = useMemo(() => {
    if (!q) return [];
    return todos
      .filter(
        (t) =>
          (t.title || '').toLowerCase().includes(q) ||
          (t.priority || '').toLowerCase().includes(q) ||
          (t.tag || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [q, todos]);

  if (!isGlobalSearchOpen) return null;

  const hasAny =
    commands.length > 0 ||
    matchingPages.length > 0 ||
    matchingExpenses.length > 0 ||
    matchingTodos.length > 0;

  return (
    <Portal>
      <div
        className="overlay-backdrop palette-layer"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal wide"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          {/* Search Input Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 16px',
              borderBottom: '1px solid var(--line)',
            }}
          >
            <Search size={16} color="var(--muted)" style={{ flexShrink: 0 }} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search expenses, tasks, pages, or type a command..."
              style={{
                flex: 1,
                border: 'none',
                background: 'transparent',
                color: 'var(--ink)',
                fontSize: 14,
                fontFamily: 'var(--font-ui)',
                outline: 'none',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn-icon"
                aria-label="Clear search"
                style={{ width: 28, height: 28, minWidth: 28, minHeight: 28 }}
              >
                <X size={14} />
              </button>
            )}
            <kbd
              style={{
                fontSize: 11,
                padding: '2px 6px',
                borderRadius: 6,
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--line)',
                color: 'var(--muted)',
              }}
            >
              ESC
            </kbd>
          </div>

          {/* Results */}
          <div style={{ maxHeight: 420, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {!hasAny && (
              <div className="font-display" style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--muted)', fontSize: 15 }}>
                Nothing in the ledger matches "{query}".
              </div>
            )}

            {matchingExpenses.length > 0 && (
              <div>
                <div className="label-caps" style={{ padding: '0 6px 6px' }}>
                  Expenses ({matchingExpenses.length})
                </div>
                <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                  {matchingExpenses.map((exp) => {
                    const color = getCategoryColor(exp.category, theme, customCategories);
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          handleClose();
                          openExpenseDetail(exp);
                        }}
                        className="ledger-row-btn"
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                          <span style={{ minWidth: 0 }}>
                            <span style={{ display: 'block', fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {exp.title}
                            </span>
                            <span style={{ display: 'block', fontSize: 11, color: 'var(--muted)' }}>
                              {exp.category} · <span className="tnum">{formatDate(exp.date)}</span>
                            </span>
                          </span>
                        </span>
                        <span className="tnum" style={{ fontSize: 13, fontWeight: 600 }}>
                          {formatCurrency(exp.amount)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {matchingTodos.length > 0 && (
              <div>
                <div className="label-caps" style={{ padding: '0 6px 6px' }}>
                  Tasks ({matchingTodos.length})
                </div>
                <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                  {matchingTodos.map((todo) => (
                    <button
                      key={todo.id}
                      type="button"
                      onClick={() => {
                        handleClose();
                        setActivePage('todos');
                        openEditTaskModal(todo);
                      }}
                      className="ledger-row-btn"
                    >
                      <span style={{ minWidth: 0 }}>
                        <span
                          style={{
                            display: 'block',
                            fontSize: 13,
                            fontWeight: 500,
                            textDecoration: todo.completed ? 'line-through' : 'none',
                            color: todo.completed ? 'var(--muted)' : 'var(--ink)',
                          }}
                        >
                          {todo.title}
                        </span>
                        <span style={{ display: 'block', fontSize: 11, color: 'var(--muted)' }}>
                          {todo.priority} · {todo.dueDate}
                        </span>
                      </span>
                      <ArrowRight size={14} color="var(--muted)" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {commands.length > 0 && (
              <div>
                <div className="label-caps" style={{ padding: '0 6px 6px' }}>Commands</div>
                <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                  {commands.map((cmd) => {
                    const Icon = cmd.icon;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        onClick={() => {
                          handleClose();
                          cmd.run();
                        }}
                        className="ledger-row-btn"
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Icon size={15} style={{ color: 'var(--accent)' }} />
                          <span style={{ fontSize: 13, fontWeight: 500 }}>{cmd.label}</span>
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{cmd.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {matchingPages.length > 0 && (
              <div>
                <div className="label-caps" style={{ padding: '0 6px 6px' }}>Pages</div>
                <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                  {matchingPages.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        handleClose();
                        setActivePage(p.id);
                      }}
                      className="ledger-row-btn"
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Compass size={15} style={{ color: 'var(--muted)' }} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{p.label}</span>
                      </span>
                      <ArrowRight size={14} color="var(--muted)" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
