import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { CATEGORIES, getCategoryColor } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from '../components/Portal';
import { EmptyState } from '../components/EmptyState';

const getTimestampMs = (val) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? 0 : ms;
};

const formatRowTime = (timeStr, createdAt) => {
  let raw = typeof timeStr === 'string' && timeStr.trim() ? timeStr.trim() : '';
  if (!raw && createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      raw = `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
    }
  }
  if (!raw) return '';
  const parts = raw.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (!Number.isNaN(h) && !Number.isNaN(m)) {
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:${String(m).padStart(2, '0')} ${period}`;
    }
  }
  return raw;
};

export const ExpenseView = () => {
  const {
    expenses,
    monthlyBudget,
    remainingBudget,
    openAddExpenseModal,
    openEditExpenseModal,
    openExpenseDetail,
    setIsBudgetModalOpen,
    deleteExpense,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getLocalDateStr(yesterday);
  const currentMonthName = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest');
  const [isCatRailOpen, setIsCatRailOpen] = useState(true);
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  // Touch swipe tracking per row
  const swipeStartRef = useRef({ id: null, x: 0, y: 0 });
  const [swipeState, setSwipeState] = useState({ id: null, dx: 0 });

  const deleteModalRef = useRef(null);
  const cancelDeleteRef = useRef(null);

  useDialogA11y({
    isOpen: Boolean(expenseToDelete),
    onClose: () => setExpenseToDelete(null),
    containerRef: deleteModalRef,
    initialFocusRef: cancelDeleteRef,
  });

  const allCategoryChips = useMemo(() => {
    return [
      ...CATEGORIES,
      ...customCategories.map((c) => ({
        id: c.label,
        label: c.label,
        light: c.light,
        dark: c.dark,
      })),
    ];
  }, [customCategories]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return expenses
      .filter((exp) => {
        const matchesSearch =
          !q ||
          (exp.title || '').toLowerCase().includes(q) ||
          (exp.notes || '').toLowerCase().includes(q) ||
          (exp.category || '').toLowerCase().includes(q) ||
          (exp.paymentMethod || '').toLowerCase().includes(q) ||
          String(exp.amount ?? '').includes(q);
        const matchesCat =
          selectedCat === 'All' || (exp.category || '').toLowerCase() === selectedCat.toLowerCase();
        return matchesSearch && matchesCat;
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') {
          return (
            (b.date || '').localeCompare(a.date || '') ||
            getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt)
          );
        }
        if (sortOrder === 'oldest') {
          return (
            (a.date || '').localeCompare(b.date || '') ||
            getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt)
          );
        }
        if (sortOrder === 'highest') return Number(b.amount || 0) - Number(a.amount || 0);
        if (sortOrder === 'lowest') return Number(a.amount || 0) - Number(b.amount || 0);
        return 0;
      });
  }, [expenses, searchTerm, selectedCat, sortOrder]);

  // Day-grouped timeline with per-day totals
  const dayGroups = useMemo(() => {
    const map = new Map();
    for (const exp of filtered) {
      const key = exp.date || 'Undated';
      if (!map.has(key)) {
        map.set(key, { date: key, items: [], total: 0 });
      }
      const g = map.get(key);
      g.items.push(exp);
      g.total += Number(exp.amount || 0);
    }
    return Array.from(map.values());
  }, [filtered]);

  // Spend by category (for right context rail, reflects current filtered or month)
  const categoryBreakdown = useMemo(() => {
    const source = filtered;
    const total = source.reduce((s, e) => s + Number(e.amount || 0), 0);
    const map = {};
    source.forEach((exp) => {
      const cat = exp.category || 'Other';
      map[cat] = (map[cat] || 0) + Number(exp.amount || 0);
    });
    return {
      total,
      items: Object.entries(map)
        .map(([name, amount]) => ({
          name,
          amount,
          pct: total > 0 ? Math.round((amount / total) * 100) : 0,
        }))
        .sort((a, b) => b.amount - a.amount),
    };
  }, [filtered]);

  const monthSpent = useMemo(
    () =>
      expenses
        .filter((e) => e.date && e.date.startsWith(currentMonthPrefix))
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses, currentMonthPrefix]
  );

  const formatDayHeading = (dateStr) => {
    if (dateStr === todayStr) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';
    if (!dateStr || dateStr === 'Undated') return 'Undated';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return formatDate(dateStr);
    return `${d.toLocaleDateString('en-IN', { weekday: 'short' })} · ${formatDate(dateStr)}`;
  };

  // Touch swipe handlers (mobile)
  const onTouchStartRow = (id, e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    swipeStartRef.current = { id, x: touch.clientX, y: touch.clientY };
    setSwipeState({ id, dx: 0 });
  };

  const onTouchMoveRow = (id, e) => {
    const touch = e.touches?.[0];
    if (!touch || swipeStartRef.current.id !== id) return;
    const dx = touch.clientX - swipeStartRef.current.x;
    const dy = touch.clientY - swipeStartRef.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dx) < 16) return;
    const clamped = Math.max(-96, Math.min(96, dx));
    setSwipeState({ id, dx: clamped });
  };

  const onTouchEndRow = (exp) => {
    if (swipeStartRef.current.id !== exp.id) return;
    const dx = swipeState.dx;
    if (dx <= -68) {
      setExpenseToDelete(exp);
    } else if (dx >= 68) {
      openEditExpenseModal(exp);
    }
    swipeStartRef.current = { id: null, x: 0, y: 0 };
    setSwipeState({ id: null, dx: 0 });
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>{currentMonthName}</div>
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
            Expense Ledger
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div>
            <div className="label-caps">Month Spent</div>
            <div className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
              {formatCurrency(monthSpent)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsBudgetModalOpen(true)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              textAlign: 'left',
              cursor: 'pointer',
            }}
            title="Edit monthly budget"
          >
            <div className="label-caps">Remaining</div>
            <div
              className="font-display tnum"
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: remainingBudget < 0 ? 'var(--danger)' : 'var(--accent)',
              }}
            >
              {monthlyBudget > 0 ? formatCurrency(remainingBudget) : 'Set budget'}
            </div>
          </button>
          <button type="button" onClick={() => openAddExpenseModal()} className="btn btn-primary">
            <Plus size={14} strokeWidth={2.2} />
            <span>Add expense</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
            <Search
              size={15}
              color="var(--muted)"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, category, method, note..."
              className="ledger-input"
              style={{ paddingLeft: 36, paddingRight: searchTerm ? 36 : 12 }}
              aria-label="Search expenses"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="btn-icon"
                aria-label="Clear expense search"
                style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 30, height: 30, minWidth: 30, minHeight: 30 }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Sort Select */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="ledger-input"
            aria-label="Sort expenses"
            style={{ width: 'auto', minWidth: 165, cursor: 'pointer' }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest amount</option>
            <option value="lowest">Lowest amount</option>
          </select>
        </div>

        {/* Horizontal Filter Chips with Fade Edge */}
        <div className="chip-strip-wrap">
          <div className="chip-strip" role="group" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => setSelectedCat('All')}
              className={`chip${selectedCat === 'All' ? ' active' : ''}`}
            >
              All ({expenses.length})
            </button>
            {allCategoryChips.map((cat) => {
              const isActive = selectedCat.toLowerCase() === cat.label.toLowerCase();
              const dotColor = getCategoryColor(cat.label, theme, customCategories);
              return (
                <button
                  key={cat.id || cat.label}
                  type="button"
                  onClick={() => setSelectedCat(cat.label)}
                  className={`chip${isActive ? ' active' : ''}`}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: dotColor,
                      flexShrink: 0,
                    }}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
          <div className="chip-strip-fade-right" aria-hidden="true" />
        </div>
      </div>

      {/* Main Timeline + Right Category Rail */}
      <div className="ledger-two-col">
        {/* Left: Day-Grouped Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          {dayGroups.length === 0 ? (
            <EmptyState
              sentence={
                expenses.length === 0
                  ? 'No expenses recorded yet — start your ledger with one entry.'
                  : 'No expenses match the current search or category filter.'
              }
              actionLabel={expenses.length === 0 ? 'Add expense' : 'Reset filters'}
              onAction={() => {
                if (expenses.length === 0) openAddExpenseModal();
                else {
                  setSearchTerm('');
                  setSelectedCat('All');
                }
              }}
              theme={theme}
            />
          ) : (
            dayGroups.map((group) => (
              <section key={group.date} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Day Header with Total */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '0 4px',
                  }}
                >
                  <span className="label-caps">{formatDayHeading(group.date)}</span>
                  <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                    {formatCurrency(group.total)}
                  </span>
                </div>

                {/* Day Card */}
                <div className="ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
                  {group.items.map((exp) => {
                    const catColor = getCategoryColor(exp.category, theme, customCategories);
                    const timeLabel = formatRowTime(exp.time, exp.createdAt);
                    const dx = swipeState.id === exp.id ? swipeState.dx : 0;

                    return (
                      <div
                        key={exp.id}
                        style={{
                          position: 'relative',
                          borderBottom: '1px solid var(--line-subtle)',
                          overflow: 'hidden',
                        }}
                      >
                        {/* Touch swipe reveal hint (only visible while swiping on touch devices) */}
                        {dx !== 0 && (
                          <div
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: dx > 0 ? 'flex-start' : 'flex-end',
                              padding: '0 18px',
                              backgroundColor: dx > 0 ? 'var(--accent-soft)' : 'var(--danger-soft)',
                              color: dx > 0 ? 'var(--accent)' : 'var(--danger)',
                              fontSize: 12,
                              fontWeight: 600,
                              pointerEvents: 'none',
                            }}
                          >
                            {dx > 0 ? 'Release to Edit' : 'Release to Delete'}
                          </div>
                        )}

                        <div
                          onTouchStart={(e) => onTouchStartRow(exp.id, e)}
                          onTouchMove={(e) => onTouchMoveRow(exp.id, e)}
                          onTouchEnd={() => onTouchEndRow(exp)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            backgroundColor: 'var(--surface)',
                            transform: dx !== 0 ? `translateX(${dx}px)` : undefined,
                            transition: dx === 0 ? 'transform 150ms var(--ease-out)' : 'none',
                          }}
                        >
                          {/* Full-width clickable row button */}
                          <button
                            type="button"
                            onClick={() => openExpenseDetail(exp)}
                            className="ledger-row-btn"
                            style={{
                              flex: 1,
                              minWidth: 0,
                              borderBottom: 'none',
                              padding: '13px 12px 13px 16px',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                              <span
                                style={{
                                  width: 10,
                                  height: 10,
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
                                <span
                                  style={{
                                    display: 'block',
                                    fontSize: 12,
                                    color: 'var(--muted)',
                                    marginTop: 2,
                                  }}
                                >
                                  {exp.category} · {exp.paymentMethod || 'UPI'}
                                  {timeLabel ? ` · ${timeLabel}` : ''}
                                </span>
                              </span>
                            </span>

                            <span
                              className="font-display tnum"
                              style={{
                                fontSize: 16,
                                fontWeight: 600,
                                color: 'var(--ink)',
                                flexShrink: 0,
                                marginLeft: 8,
                              }}
                            >
                              {formatCurrency(exp.amount)}
                            </span>
                          </button>

                          {/* Visible fallback action buttons (always visible & never clipped) */}
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 2,
                              paddingRight: 10,
                              flexShrink: 0,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => openEditExpenseModal(exp)}
                              className="btn-icon"
                              aria-label={`Edit ${exp.title}`}
                              title="Edit expense"
                            >
                              <Pencil size={15} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpenseToDelete(exp)}
                              className="btn-icon"
                              aria-label={`Delete ${exp.title}`}
                              title="Delete expense"
                              style={{ color: 'var(--muted)' }}
                            >
                              <Trash2 size={15} strokeWidth={1.8} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Right Rail: Spend by Category */}
        <aside className="ledger-context-rail" aria-label="Spend by category">
          <div className="xl:hidden">
            <button
              type="button"
              onClick={() => setIsCatRailOpen((p) => !p)}
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'space-between' }}
              aria-expanded={isCatRailOpen}
            >
              <span className="label-caps" style={{ color: 'var(--ink)' }}>
                Spend by Category
              </span>
              {isCatRailOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          <div
            className="ledger-card xl:!flex"
            style={{
              display: isCatRailOpen ? 'flex' : 'none',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="label-caps">Spend by Category</span>
              <span className="tnum" style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>
                {formatCurrency(categoryBreakdown.total)}
              </span>
            </div>

            {categoryBreakdown.items.length === 0 ? (
              <p className="font-display" style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
                No spending in this selection.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {categoryBreakdown.items.map((item) => {
                  const color = getCategoryColor(item.name, theme, customCategories);
                  const isFiltered = selectedCat.toLowerCase() === item.name.toLowerCase();
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setSelectedCat(isFiltered ? 'All' : item.name)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      title={isFiltered ? 'Clear category filter' : `Filter by ${item.name}`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', fontSize: 13 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: isFiltered ? 'var(--accent)' : 'var(--ink)', fontWeight: isFiltered ? 600 : 500 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
                          <span>{item.name}</span>
                        </span>
                        <span className="tnum" style={{ color: 'var(--muted)', fontSize: 12 }}>
                          <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{formatCurrency(item.amount)}</strong> · {item.pct}%
                        </span>
                      </div>
                      <div style={{ width: '100%', height: 5, borderRadius: 9999, backgroundColor: 'var(--surface-2)', overflow: 'hidden' }}>
                        <div style={{ width: `${item.pct}%`, height: '100%', backgroundColor: color, borderRadius: 9999 }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Portaled Delete Confirmation Modal */}
      {expenseToDelete && (
        <Portal>
          <div
            className="overlay-backdrop"
            onClick={() => setExpenseToDelete(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-expense-title"
          >
            <div
              ref={deleteModalRef}
              tabIndex={-1}
              className="ledger-modal compact"
              style={{ padding: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-grab-handle" />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} color="var(--danger)" />
                  <h2 id="confirm-delete-expense-title" className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                    Delete entry?
                  </h2>
                </div>
                <button type="button" onClick={() => setExpenseToDelete(null)} className="btn-icon" aria-label="Close">
                  <X size={16} />
                </button>
              </div>

              <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.55 }}>
                Remove <strong style={{ color: 'var(--ink)' }}>{expenseToDelete.title}</strong> (
                <span className="tnum">{formatCurrency(expenseToDelete.amount)}</span>)? This cannot be undone.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button ref={cancelDeleteRef} type="button" onClick={() => setExpenseToDelete(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteExpense(expenseToDelete.id);
                    setExpenseToDelete(null);
                  }}
                  className="btn btn-danger-solid"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};
