import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Plus,
  CheckSquare,
  SlidersHorizontal,
  Sun,
  Moon,
  LayoutDashboard,
  Receipt,
  CalendarDays,
  User,
  Settings,
  FileText,
  ArrowRight,
  CornerDownLeft,
  Bell,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryColor } from '../utils/categoryColors';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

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
    setIsReportModalOpen,
    setIsNotificationCenterOpen,
    isPWAInstalled,
    openInstallExperience,
    toggleTheme,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  const handleClose = () => {
    setIsGlobalSearchOpen(false);
    setQuery('');
    setSelectedIndex(0);
  };

  useFocusTrap(dialogRef, isGlobalSearchOpen, handleClose);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [setIsGlobalSearchOpen]);

  useEffect(() => {
    if (isGlobalSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isGlobalSearchOpen]);

  const commands = useMemo(() => [
    { id: 'cmd-add-exp',    label: 'Add expense',          hint: 'Log a rupee entry',       icon: Plus,            run: () => openAddExpenseModal() },
    { id: 'cmd-add-task',   label: 'Add task',             hint: 'Create assignment/todo',  icon: CheckSquare,     run: () => openAddTaskModal() },
    { id: 'cmd-budget',     label: 'Set monthly budget',   hint: 'Adjust runway limit',     icon: SlidersHorizontal, run: () => setIsBudgetModalOpen(true) },
    { id: 'cmd-notifs',     label: 'Open notifications',   hint: 'Deadlines & alerts',      icon: Bell,            run: () => setIsNotificationCenterOpen(true) },
    ...(!isPWAInstalled
      ? [{ id: 'cmd-install', label: 'Install CampusFlow app', hint: 'Offline standalone app', icon: Download, run: () => openInstallExperience() }]
      : []),
    { id: 'cmd-theme',      label: theme === 'dark' ? 'Switch to Paper (Light) theme' : 'Switch to Ink (Dark) theme', hint: 'Appearance', icon: theme === 'dark' ? Sun : Moon, run: () => toggleTheme() },
    { id: 'cmd-pdf',        label: 'Download PDF report',  hint: 'Monthly statement',       icon: FileText,        run: () => setIsReportModalOpen(true) },
  ], [theme, isPWAInstalled, openAddExpenseModal, openAddTaskModal, setIsBudgetModalOpen, setIsNotificationCenterOpen, openInstallExperience, toggleTheme, setIsReportModalOpen]);

  const pages = useMemo(() => [
    { id: 'pg-dashboard', label: 'Go to Overview & Analytics', keywords: 'overview dashboard analytics charts trends', icon: LayoutDashboard, page: 'dashboard' },
    { id: 'pg-expenses',  label: 'Go to Expenses',             keywords: 'expenses ledger transactions',            icon: Receipt,         page: 'expenses' },
    { id: 'pg-tasks',     label: 'Go to Tasks',                keywords: 'tasks todos deadlines',                   icon: CheckSquare,     page: 'todos' },
    { id: 'pg-calendar',  label: 'Go to Calendar',             keywords: 'calendar schedule dates',                 icon: CalendarDays,    page: 'calendar' },
    { id: 'pg-profile',   label: 'Go to Profile',              keywords: 'profile account password',                icon: User,            page: 'profile' },
    { id: 'pg-settings',  label: 'Go to Settings',             keywords: 'settings theme backup export',            icon: Settings,        page: 'settings' },
  ], []);

  const q = query.trim().toLowerCase();

  const matchingCommands = useMemo(() => {
    if (!q) return commands.slice(0, 4);
    return commands.filter(c => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q));
  }, [commands, q]);

  const matchingPages = useMemo(() => {
    if (!q) return pages.slice(0, 4);
    return pages.filter(p => p.label.toLowerCase().includes(q) || (p.keywords || '').includes(q));
  }, [pages, q]);

  const matchingExpenses = useMemo(() => {
    if (!q) return [];
    return expenses
      .filter(e =>
        (e.title || '').toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q) ||
        (e.notes || '').toLowerCase().includes(q) ||
        String(e.amount || '').includes(q)
      )
      .slice(0, 6);
  }, [expenses, q]);

  const matchingTodos = useMemo(() => {
    if (!q) return [];
    return todos
      .filter(t =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.priority || '').toLowerCase().includes(q) ||
        (t.tag || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [todos, q]);

  const flatItems = useMemo(() => {
    const list = [];
    matchingCommands.forEach(c => list.push({ type: 'command', item: c }));
    matchingPages.forEach(p => list.push({ type: 'page', item: p }));
    matchingExpenses.forEach(e => list.push({ type: 'expense', item: e }));
    matchingTodos.forEach(t => list.push({ type: 'todo', item: t }));
    return list;
  }, [matchingCommands, matchingPages, matchingExpenses, matchingTodos]);

  const safeIndex = Math.min(selectedIndex, Math.max(flatItems.length - 1, 0));

  const executeEntry = (entry) => {
    if (!entry) return;
    handleClose();
    if (entry.type === 'command') {
      entry.item.run();
    } else if (entry.type === 'page') {
      setActivePage(entry.item.page);
    } else if (entry.type === 'expense') {
      openExpenseDetail(entry.item);
    } else if (entry.type === 'todo') {
      setActivePage('todos');
      openEditTaskModal(entry.item);
    }
  };

  if (!isGlobalSearchOpen) return null;

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) setSelectedIndex((safeIndex + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) setSelectedIndex((safeIndex - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter' && flatItems[safeIndex]) {
      e.preventDefault();
      executeEntry(flatItems[safeIndex]);
    }
  };

  let runningIdx = 0;

  return (
    <Portal>
      <div
        className="portal-backdrop palette-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette and Search"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Command Input Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 16px',
              borderBottom: '1px solid var(--line)',
            }}
          >
            <Search size={17} color="var(--muted)" style={{ flexShrink: 0 }} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search expenses, tasks, pages, or type a command..."
              aria-label="Search expenses, tasks, pages, or commands"
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 14,
                color: 'var(--ink)',
                fontFamily: 'var(--font-ui)',
                minWidth: 0,
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); setSelectedIndex(0); inputRef.current?.focus(); }}
                className="btn-icon"
                aria-label="Clear search"
                style={{ width: 28, height: 28, minWidth: 28, minHeight: 28 }}
              >
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="btn-icon"
              aria-label="Close command palette"
            >
              <X size={16} />
            </button>
          </div>

          {/* Results List */}
          <div style={{ maxHeight: 'min(400px, 55vh)', overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {flatItems.length === 0 ? (
              <div style={{ padding: '32px 12px', textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: 16, fontStyle: 'italic', color: 'var(--muted)' }}>
                  Nothing matches "{query}" in the ledger.
                </div>
              </div>
            ) : (
              <>
                {matchingCommands.length > 0 && (
                  <div>
                    <div className="label-caps" style={{ padding: '0 6px 6px' }}>Commands</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {matchingCommands.map(cmd => {
                        const idx = runningIdx++;
                        const isActive = idx === safeIndex;
                        const Icon = cmd.icon;
                        return (
                          <button
                            key={cmd.id}
                            type="button"
                            onClick={() => executeEntry({ type: 'command', item: cmd })}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              width: '100%',
                              minHeight: 42,
                              padding: '8px 10px',
                              borderRadius: 'var(--radius-control)',
                              border: 'none',
                              background: isActive ? 'var(--accent-soft)' : 'transparent',
                              color: isActive ? 'var(--accent)' : 'var(--ink)',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <Icon size={15} strokeWidth={1.85} />
                              <span style={{ fontSize: 13.5, fontWeight: 500 }}>{cmd.label}</span>
                            </span>
                            <span style={{ fontSize: 11.5, color: isActive ? 'var(--accent)' : 'var(--muted)' }}>{cmd.hint}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {matchingPages.length > 0 && (
                  <div>
                    <div className="label-caps" style={{ padding: '0 6px 6px' }}>Pages</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {matchingPages.map(pg => {
                        const idx = runningIdx++;
                        const isActive = idx === safeIndex;
                        const Icon = pg.icon;
                        return (
                          <button
                            key={pg.id}
                            type="button"
                            onClick={() => executeEntry({ type: 'page', item: pg })}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              width: '100%',
                              minHeight: 40,
                              padding: '7px 10px',
                              borderRadius: 'var(--radius-control)',
                              border: 'none',
                              background: isActive ? 'var(--accent-soft)' : 'transparent',
                              color: isActive ? 'var(--accent)' : 'var(--ink)',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <Icon size={15} strokeWidth={1.8} />
                              <span style={{ fontSize: 13.5, fontWeight: 500 }}>{pg.label}</span>
                            </span>
                            <ArrowRight size={13} color="var(--muted)" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {matchingExpenses.length > 0 && (
                  <div>
                    <div className="label-caps" style={{ padding: '0 6px 6px' }}>Expenses ({matchingExpenses.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {matchingExpenses.map(exp => {
                        const idx = runningIdx++;
                        const isActive = idx === safeIndex;
                        const color = getCategoryColor(exp.category, theme, customCategories);
                        return (
                          <button
                            key={exp.id}
                            type="button"
                            onClick={() => executeEntry({ type: 'expense', item: exp })}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              width: '100%',
                              minHeight: 44,
                              padding: '8px 10px',
                              borderRadius: 'var(--radius-control)',
                              border: 'none',
                              background: isActive ? 'var(--accent-soft)' : 'transparent',
                              color: 'var(--ink)',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <span style={{ width: 9, height: 9, borderRadius: '50%', background: color, flexShrink: 0 }} />
                              <span style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {exp.title}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                                  {exp.category} · {exp.paymentMethod || 'UPI'} · {formatDate(exp.date)}
                                </div>
                              </span>
                            </span>
                            <span className="tnum" style={{ fontSize: 13.5, fontWeight: 600, flexShrink: 0 }}>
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
                    <div className="label-caps" style={{ padding: '0 6px 6px' }}>Tasks ({matchingTodos.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {matchingTodos.map(todo => {
                        const idx = runningIdx++;
                        const isActive = idx === safeIndex;
                        return (
                          <button
                            key={todo.id}
                            type="button"
                            onClick={() => executeEntry({ type: 'todo', item: todo })}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              width: '100%',
                              minHeight: 42,
                              padding: '8px 10px',
                              borderRadius: 'var(--radius-control)',
                              border: 'none',
                              background: isActive ? 'var(--accent-soft)' : 'transparent',
                              color: 'var(--ink)',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 13.5, fontWeight: 500, textDecoration: todo.completed ? 'line-through' : 'none', color: todo.completed ? 'var(--muted)' : 'var(--ink)' }}>
                                {todo.title}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                                {todo.priority} · {todo.dueDate}
                              </div>
                            </span>
                            <ArrowRight size={13} color="var(--muted)" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Hints */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 16px',
              borderTop: '1px solid var(--line)',
              background: 'var(--bg)',
              fontSize: 11.5,
              color: 'var(--muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CornerDownLeft size={12} />
              Enter to run · Up/Down to move
            </span>
            <span>ESC to close</span>
          </div>
        </div>
      </div>
    </Portal>
  );
};
