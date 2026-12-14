import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { CATEGORIES, getCategoryColor } from '../utils/categoryColors';
import { ContextRail } from '../components/shell/ContextRail';
import { EmptyState } from '../components/EmptyState';

export const ExpenseView = () => {
  const {
    expenses,
    monthlyBudget,
    openAddExpenseModal,
    openEditExpenseModal,
    openExpenseDetail,
    setIsBudgetModalOpen,
    deleteExpense,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
    runway,
  } = useApp();

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const yestDate = new Date(now);
  yestDate.setDate(yestDate.getDate() - 1);
  const yesterdayStr = getLocalDateStr(yestDate);

  const currentMonthName = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest');

  // Swipe tracking for mobile (< 640px)
  const touchStartRef = useRef({ x: 0, y: 0, id: null });
  const [swipeState, setSwipeState] = useState({ id: null, dx: 0 });
  const swipeJustHappenedRef = useRef(false);

  const allCategoryChips = useMemo(() => [
    ...CATEGORIES,
    ...customCategories.map(c => ({
      id: c.label,
      label: c.label,
      light: c.light,
      dark: c.dark,
    })),
  ], [customCategories]);

  // Filtered & sorted expenses
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return expenses
      .filter(exp => {
        const matchesSearch =
          !q ||
          (exp.title || '').toLowerCase().includes(q) ||
          (exp.notes || '').toLowerCase().includes(q) ||
          (exp.category || '').toLowerCase().includes(q) ||
          (exp.paymentMethod || '').toLowerCase().includes(q);
        const matchesCat =
          selectedCat === 'All' ||
          (exp.category || '').toLowerCase() === selectedCat.toLowerCase();
        return matchesSearch && matchesCat;
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') {
          return (b.date || '').localeCompare(a.date || '') ||
                 String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        }
        if (sortOrder === 'oldest') {
          return (a.date || '').localeCompare(b.date || '') ||
                 String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
        }
        if (sortOrder === 'highest') return Number(b.amount || 0) - Number(a.amount || 0);
        if (sortOrder === 'lowest') return Number(a.amount || 0) - Number(b.amount || 0);
        return 0;
      });
  }, [expenses, searchTerm, selectedCat, sortOrder]);

  // Group into day-grouped timeline with per-day total
  const dayGroups = useMemo(() => {
    const map = new Map();
    filtered.forEach(exp => {
      const dateKey = exp.date || 'Other';
      if (!map.has(dateKey)) {
        map.set(dateKey, { dateKey, items: [], total: 0 });
      }
      const g = map.get(dateKey);
      g.items.push(exp);
      g.total += Number(exp.amount || 0);
    });
    return Array.from(map.values());
  }, [filtered]);

  // Spend by category (active month)
  const categoryBreakdown = useMemo(() => {
    const monthExps = expenses.filter(e => e.date && e.date.startsWith(currentMonthPrefix));
    const map = {};
    let total = 0;
    monthExps.forEach(e => {
      const cat = e.category || 'Other';
      const amt = Number(e.amount || 0);
      map[cat] = (map[cat] || 0) + amt;
      total += amt;
    });
    return Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, currentMonthPrefix]);

  const formatDayHeader = (dateStr) => {
    if (!dateStr || dateStr === 'Other') return 'Undated';
    if (dateStr === todayStr) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';
    const d = new Date(dateStr + 'T00:00:00');
    if (!isNaN(d.getTime())) {
      const weekday = d.toLocaleDateString('en-IN', { weekday: 'short' });
      return `${weekday}, ${formatDate(dateStr)}`;
    }
    return formatDate(dateStr);
  };

  const formatTime = (exp) => {
    if (exp.createdAt) {
      const d = new Date(exp.createdAt);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
      }
    }
    return '--:--';
  };

  // Mobile Swipe Handlers (Swipe Left -> Delete, Swipe Right -> Edit)
  const handleTouchStart = (id, e) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY, id };
    swipeJustHappenedRef.current = false;
  };

  const handleTouchMove = (id, e) => {
    if (touchStartRef.current.id !== id) return;
    const t = e.touches?.[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const clamped = Math.max(-96, Math.min(96, dx));
      setSwipeState({ id, dx: clamped });
    }
  };

  const handleTouchEnd = (exp) => {
    if (swipeState.id === exp.id) {
      if (swipeState.dx <= -72) {
        swipeJustHappenedRef.current = true;
        deleteExpense(exp.id);
      } else if (swipeState.dx >= 72) {
        swipeJustHappenedRef.current = true;
        openEditExpenseModal(exp);
      }
    }
    touchStartRef.current = { x: 0, y: 0, id: null };
    setSwipeState({ id: null, dx: 0 });
  };

  const handleRowClick = (exp) => {
    if (swipeJustHappenedRef.current) {
      swipeJustHappenedRef.current = false;
      return;
    }
    openExpenseDetail(exp);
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
              {currentMonthName}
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
              Expenses Ledger
            </h1>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => openAddExpenseModal()}
              className="btn btn-primary btn-compact"
            >
              <Plus size={15} />
              <span>Add expense</span>
            </button>
          </div>
        </div>

        {/* Collapsible Context Rail for Tablet */}
        <ContextRail title="Monthly totals & spend by category" collapsibleOnly>
            <ExpenseRailContent
              runway={runway}
              monthlyBudget={monthlyBudget}
              categoryBreakdown={categoryBreakdown}
              selectedCat={selectedCat}
              setSelectedCat={setSelectedCat}
              setIsBudgetModalOpen={setIsBudgetModalOpen}
              formatCurrency={formatCurrency}
              theme={theme}
              customCategories={customCategories}
            />
          </ContextRail>

        {/* ── Search, Sort & Horizontal Scrollable Category Chips ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="expense-filter-row">
            <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
              <Search
                size={15}
                color="var(--muted)"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search title, category, method, or note..."
                aria-label="Search expenses"
                className="ledger-input"
                style={{ paddingLeft: 36, minHeight: 40 }}
              />
            </div>

            <select
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
              aria-label="Sort expenses"
              className="ledger-input expense-sort-select"
              style={{ minHeight: 40, cursor: 'pointer' }}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>
          </div>

          {/* Horizontal Category Filter Strip with Fade Edges */}
          <div className="chip-scroll-wrap">
            <div className="chip-scroll-row" role="tablist" aria-label="Filter expenses by category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCat === 'All'}
                onClick={() => setSelectedCat('All')}
                className={`ledger-chip${selectedCat === 'All' ? ' active' : ''}`}
              >
                <span>All</span>
              </button>
              {allCategoryChips.map(cat => {
                const isActive = selectedCat.toLowerCase() === cat.label.toLowerCase();
                const dotColor = getCategoryColor(cat.label, theme, customCategories);
                return (
                  <button
                    key={cat.id || cat.label}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCat(isActive ? 'All' : cat.label)}
                    className={`ledger-chip${isActive ? ' active' : ''}`}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: dotColor,
                        flexShrink: 0,
                      }}
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Day-Grouped Expense Timeline ── */}
        {dayGroups.length === 0 ? (
          <div className="ledger-card">
            <EmptyState
              title={expenses.length === 0 ? 'No entries in your ledger yet' : 'No matching entries'}
              description={
                expenses.length === 0
                  ? 'Every meal, commute, and textbook entry stays recorded here.'
                  : 'Try clearing your category filter or search query.'
              }
              actionLabel={expenses.length === 0 ? 'Record first expense' : 'Reset filters'}
              onAction={() => {
                if (expenses.length === 0) {
                  openAddExpenseModal();
                } else {
                  setSearchTerm('');
                  setSelectedCat('All');
                }
              }}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {dayGroups.map(group => (
              <section key={group.dateKey} aria-label={`Expenses for ${formatDayHeader(group.dateKey)}`}>
                {/* Day Header + Per-Day Total */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '0 4px 8px',
                  }}
                >
                  <span className="label-caps" style={{ color: 'var(--ink)' }}>
                    {formatDayHeader(group.dateKey)}
                  </span>
                  <span className="font-display tnum" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--muted)' }}>
                    {formatCurrency(group.total)}
                  </span>
                </div>

                {/* Day Entries Card */}
                <div className="ledger-card" style={{ padding: '4px 12px', overflow: 'hidden' }}>
                  {group.items.map((exp, idx) => {
                    const catColor = getCategoryColor(exp.category, theme, customCategories);
                    const isSwiping = swipeState.id === exp.id;
                    const dx = isSwiping ? swipeState.dx : 0;

                    return (
                      <div
                        key={exp.id || idx}
                        style={{
                          position: 'relative',
                          overflow: 'hidden',
                          borderBottom: idx < group.items.length - 1 ? '1px solid var(--line-subtle)' : 'none',
                        }}
                      >
                        {/* Mobile Swipe Hint Underlay (< 640px) */}
                        <div
                          className="flex sm:hidden"
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 14px',
                            background: dx < 0 ? 'rgba(180, 35, 24, 0.12)' : dx > 0 ? 'var(--accent-soft)' : 'transparent',
                            fontSize: 12,
                            fontWeight: 600,
                            pointerEvents: 'none',
                          }}
                        >
                          <span style={{ color: 'var(--accent)', opacity: dx > 18 ? 1 : 0 }}>Edit</span>
                          <span style={{ color: 'var(--danger)', opacity: dx < -18 ? 1 : 0 }}>Delete</span>
                        </div>

                        {/* Row Container: Full-width Row Button + Accessible Action Buttons */}
                        <div
                          onTouchStart={e => handleTouchStart(exp.id, e)}
                          onTouchMove={e => handleTouchMove(exp.id, e)}
                          onTouchEnd={() => handleTouchEnd(exp)}
                          className="row-hover"
                          style={{
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            background: 'var(--surface)',
                            transform: dx !== 0 ? `translateX(${dx}px)` : 'none',
                            transition: isSwiping ? 'none' : 'transform 180ms var(--ease-ledger), background-color 150ms ease',
                          }}
                        >
                          {/* Full-width clickable row button -> opens Detail Drawer */}
                          <button
                            type="button"
                            onClick={() => handleRowClick(exp)}
                            aria-label={`View details for ${exp.title}, ${formatCurrency(exp.amount)}`}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              minHeight: 56,
                              padding: '10px 6px',
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                              <span
                                style={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  background: catColor,
                                  flexShrink: 0,
                                }}
                              />
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div
                                  style={{
                                    fontSize: 14,
                                    fontWeight: 500,
                                    color: 'var(--ink)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {exp.title}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {exp.category || 'Other'} · {exp.paymentMethod || 'UPI'}
                                  {exp.notes ? ` · ${exp.notes}` : ''}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                              <span className="hidden sm:inline tnum" style={{ fontSize: 12, color: 'var(--muted)' }}>
                                {formatTime(exp)}
                              </span>
                              <span className="font-display tnum" style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                                {formatCurrency(exp.amount)}
                              </span>
                              <ChevronRight size={15} className="inline sm:hidden" color="var(--muted)" aria-hidden="true" />
                            </div>
                          </button>

                          {/* Visible Accessible Action Buttons on Tablet/Desktop (>= 640px); Mobile opens Detail Drawer on tap or swipe */}
                          <div className="hidden sm:inline-flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditExpenseModal(exp);
                              }}
                              className="btn-icon"
                              aria-label={`Edit ${exp.title}`}
                              title="Edit"
                            >
                              <Pencil size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteExpense(exp.id);
                              }}
                              className="btn-icon"
                              aria-label={`Delete ${exp.title}`}
                              title="Delete"
                              style={{ color: 'var(--muted)' }}
                              onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                              onMouseLeave={e => e.currentTarget.style.color = 'var(--muted)'}
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Mobile Category Breakdown (< 640px) */}
        <div className="flex sm:hidden flex-col gap-3">
          <ExpenseRailContent
            runway={runway}
            monthlyBudget={monthlyBudget}
            categoryBreakdown={categoryBreakdown}
            selectedCat={selectedCat}
            setSelectedCat={setSelectedCat}
            setIsBudgetModalOpen={setIsBudgetModalOpen}
            formatCurrency={formatCurrency}
            theme={theme}
            customCategories={customCategories}
          />
        </div>
      </div>

      {/* Desktop Right Context Rail: Spend by Category */}
      <ContextRail title="Spend by category" desktopOnly>
        <ExpenseRailContent
          runway={runway}
          monthlyBudget={monthlyBudget}
          categoryBreakdown={categoryBreakdown}
          selectedCat={selectedCat}
          setSelectedCat={setSelectedCat}
          setIsBudgetModalOpen={setIsBudgetModalOpen}
          formatCurrency={formatCurrency}
          theme={theme}
          customCategories={customCategories}
        />
      </ContextRail>
    </>
  );
};

const ExpenseRailContent = ({
  runway,
  monthlyBudget,
  categoryBreakdown,
  selectedCat,
  setSelectedCat,
  setIsBudgetModalOpen,
  formatCurrency,
  theme,
  customCategories,
}) => (
  <>
    {/* Month Total & Pace */}
    <div className="ledger-card" style={{ padding: 16 }}>
      <div className="label-caps" style={{ marginBottom: 6 }}>Month total</div>
      <div className="font-display tnum" style={{ fontSize: 26, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.15 }}>
        {formatCurrency(runway.monthSpent)}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
        {runway.monthExpenses.length} entries · pace {formatCurrency(Math.round(runway.currentDailyPace))}/day
      </div>
      {monthlyBudget > 0 ? (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
          <span style={{ color: 'var(--muted)' }}>Remaining</span>
          <span className="tnum" style={{ fontWeight: 600, color: runway.remainingBudget < 0 ? 'var(--danger)' : 'var(--ink)' }}>
            {formatCurrency(runway.remainingBudget)}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsBudgetModalOpen(true)}
          className="btn btn-secondary"
          style={{ width: '100%', marginTop: 12, minHeight: 36, fontSize: 12.5 }}
        >
          Set monthly budget
        </button>
      )}
    </div>

    {/* Spend by Category Bars */}
    <div className="ledger-card" style={{ padding: 16 }}>
      <div className="label-caps" style={{ marginBottom: 12 }}>Spend by category</div>
      {categoryBreakdown.length === 0 ? (
        <div className="font-display" style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--muted)' }}>
          No expenses recorded this month.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {categoryBreakdown.map(item => {
            const color = getCategoryColor(item.name, theme, customCategories);
            const isSelected = selectedCat.toLowerCase() === item.name.toLowerCase();
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => setSelectedCat(isSelected ? 'All' : item.name)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0, fontWeight: isSelected ? 600 : 500, color: isSelected ? 'var(--accent)' : 'var(--ink)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                  </span>
                  <span className="tnum" style={{ fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                    {formatCurrency(item.amount)} <span style={{ color: 'var(--muted)', fontWeight: 400 }}>({item.pct}%)</span>
                  </span>
                </div>
                <div style={{ width: '100%', height: 6, borderRadius: 9999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${item.pct}%`,
                      height: '100%',
                      borderRadius: 9999,
                      background: color,
                      transition: 'width 220ms var(--ease-ledger)',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  </>
);
