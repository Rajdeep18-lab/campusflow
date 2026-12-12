import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { CATEGORIES, getCategoryColor } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';

const getTimestampMs = (val) => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? 0 : ms;
};

export const ExpenseView = () => {
  const {
    expenses,
    monthlyBudget,
    todayExpensesTotal,
    remainingBudget,
    budgetUsagePercent,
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

  const isDark = theme === 'dark';
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentMonthName = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentDay = now.getDate();

  // Search & filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest' | 'highest' | 'lowest'
  const [currentPage, setCurrentPage] = useState(1);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const deleteModalRef = useRef(null);
  const cancelDeleteBtnRef = useRef(null);
  const pageSize = 8;

  useDialogA11y({
    isOpen: Boolean(expenseToDelete),
    onClose: () => setExpenseToDelete(null),
    containerRef: deleteModalRef,
    initialFocusRef: cancelDeleteBtnRef,
  });

  // Month stats
  const monthExpenses = expenses.filter(e => e.date && e.date.startsWith(currentMonthPrefix));
  const monthSpent = monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const todayCount = expenses.filter(e => e.date === todayStr).length;
  const avgDaily = currentDay > 0 ? Math.round(monthSpent / currentDay) : 0;

  // Combined categories for filter chips
  const allCategoryChips = useMemo(() => {
    return [
      ...CATEGORIES,
      ...customCategories.map(c => ({
        id: c.label,
        label: c.label,
        light: c.light,
        dark: c.dark,
      })),
    ];
  }, [customCategories]);

  // Filtering & sorting
  const filtered = useMemo(() => {
    return expenses
      .filter(exp => {
        const matchesSearch = (exp.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (exp.notes || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (exp.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (exp.paymentMethod || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCat === 'All' || exp.category?.toLowerCase() === selectedCat.toLowerCase();
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') return (b.date || '').localeCompare(a.date || '') || getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
        if (sortOrder === 'oldest') return (a.date || '').localeCompare(b.date || '') || getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt);
        if (sortOrder === 'highest') return Number(b.amount || 0) - Number(a.amount || 0);
        if (sortOrder === 'lowest') return Number(a.amount || 0) - Number(b.amount || 0);
        return 0;
      });
  }, [expenses, searchTerm, selectedCat, sortOrder]);

  // Pagination (clamp safePage so deleting items on last page never strands user)
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const formatDateLabel = (dateStr) => {
    if (!dateStr) return '';
    if (dateStr === todayStr) return 'Today';
    return formatDate(dateStr);
  };

  // Grouped for mobile view
  const groupedByDate = useMemo(() => {
    const groups = {};
    paginated.forEach(exp => {
      const key = exp.date || 'Other';
      if (!groups[key]) groups[key] = [];
      groups[key].push(exp);
    });
    return groups;
  }, [paginated]);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{
            fontSize: '1.375rem',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
            lineHeight: 1.25,
            margin: 0,
          }}>
            Expenses
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 4, margin: 0 }}>
            Everything you have spent in {currentMonthName}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setIsBudgetModalOpen(true)}
            className="btn btn-secondary"
            style={{ height: 34, padding: '0 12px', fontSize: '0.8125rem' }}
          >
            <span>Set budget</span>
          </button>
          <button
            type="button"
            onClick={() => openAddExpenseModal()}
            className="btn btn-primary"
            style={{ height: 34, padding: '0 14px', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={14} strokeWidth={2} />
            <span>Add expense</span>
          </button>
        </div>
      </div>

      {/* ── Summary Strip (3 cells) ── */}
      <div className="summary-strip three-cells">
        {/* Cell 1: Spent today */}
        <div className="summary-cell">
          <div className="summary-label">Spent today</div>
          <div className="summary-number num">
            {formatCurrency(todayExpensesTotal)}
          </div>
          <div className="summary-hint">
            {todayCount} transaction{todayCount !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Cell 2: Spent this month */}
        <div className="summary-cell">
          <div className="summary-label">Spent this month</div>
          <div className="summary-number num">
            {formatCurrency(monthSpent)}
          </div>
          <div className="summary-hint">
            {monthExpenses.length} transactions · avg {formatCurrency(avgDaily)} a day
          </div>
        </div>

        {/* Cell 3: Budget remaining */}
        <div
          className="summary-cell summary-cell-interactive"
          role="button"
          tabIndex={0}
          onClick={() => setIsBudgetModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsBudgetModalOpen(true);
            }
          }}
          title="Click to set or edit monthly budget"
        >
          <div className="summary-label">Budget remaining</div>
          <div className="summary-number num">
            {monthlyBudget > 0 ? formatCurrency(remainingBudget) : '—'}
          </div>
          {monthlyBudget > 0 && (
            <div style={{
              width: '100%',
              height: 4,
              borderRadius: 2,
              background: 'var(--border)',
              margin: '6px 0 2px',
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                borderRadius: 2,
                width: `${Math.min(budgetUsagePercent, 100)}%`,
                background: 'var(--accent)',
                transition: 'width 0.4s ease',
              }} />
            </div>
          )}
          <div className="summary-hint">
            {monthlyBudget > 0
              ? `${budgetUsagePercent}% of ${formatCurrency(monthlyBudget)} used`
              : 'Set a monthly budget to track'}
          </div>
        </div>
      </div>

      {/* ── Filter Toolbar ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}>
        {/* Left: Search input + Category chips */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          flex: 1,
          minWidth: 0,
        }}>
          {/* Search bar */}
          <div style={{ position: 'relative', width: '100%', maxWidth: 260 }}>
            <Search
              size={14}
              color="var(--text-secondary)"
              strokeWidth={1.75}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search expenses, payment..."
              className="form-input"
              style={{ paddingLeft: 30, paddingRight: searchTerm ? 28 : 12, height: 34, fontSize: '0.8125rem', width: '100%' }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setCurrentPage(1); }}
                className="btn-icon"
                aria-label="Clear search"
                style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22 }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Category Chips with 8px colored squares */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            overflowX: 'auto',
            paddingBottom: 2,
            maxWidth: '100%',
          }}>
            <button
              type="button"
              onClick={() => { setSelectedCat('All'); setCurrentPage(1); }}
              className={`chip${selectedCat === 'All' ? ' active' : ''}`}
            >
              <span>All</span>
            </button>
            {allCategoryChips.map(cat => {
              const isActive = selectedCat.toLowerCase() === cat.label.toLowerCase();
              const dotColor = getCategoryColor(cat.label, isDark ? 'dark' : 'light', customCategories);
              return (
                <button
                  key={cat.id || cat.label}
                  type="button"
                  onClick={() => { setSelectedCat(cat.label); setCurrentPage(1); }}
                  className={`chip${isActive ? ' active' : ''}`}
                >
                  <span
                    className="chip-color-dot"
                    style={{ background: isActive ? '#FFFFFF' : dotColor }}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Sort selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="form-input"
            style={{ height: 34, padding: '0 8px', fontSize: '0.75rem', width: 'auto', cursor: 'pointer' }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest amount</option>
            <option value="lowest">Lowest amount</option>
          </select>
        </div>
      </div>

      {/* ── Desktop Table View (>= 768px) ── */}
      <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
        {paginated.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
            No expenses found. Try adjusting your search or filters.
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '34%' }}>Description</th>
                  <th style={{ width: '20%' }}>Category</th>
                  <th style={{ width: '16%' }}>Payment Method</th>
                  <th style={{ width: '16%' }}>Date</th>
                  <th style={{ width: '14%', textAlign: 'right' }}>Amount</th>
                  <th style={{ width: '8%', textAlign: 'right' }}></th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(exp => {
                  const catColor = getCategoryColor(exp.category, isDark ? 'dark' : 'light', customCategories);
                  return (
                    <tr
                      key={exp.id}
                      onClick={() => openExpenseDetail(exp)}
                      className="clickable-row"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          openExpenseDetail(exp);
                        }
                      }}
                      title="Click to view expense details"
                    >
                      <td style={{ fontWeight: 500 }}>
                        {exp.title}
                        {exp.notes && (
                          <div style={{ fontSize: '0.6875rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                            {exp.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 2,
                              background: catColor,
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                            {exp.category}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: '0.6875rem',
                          fontWeight: 500,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: 'var(--bg-canvas)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                        }}>
                          {exp.paymentMethod || 'UPI'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }} className="num">
                        {formatDateLabel(exp.date)}
                      </td>
                      <td style={{
                        textAlign: 'right',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                      }} className="num">
                        {formatCurrency(exp.amount)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditExpenseModal(exp);
                            }}
                            className="btn-icon"
                            title="Edit expense"
                            aria-label={`Edit ${exp.title}`}
                            style={{ width: 28, height: 28 }}
                          >
                            <Pencil size={13} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpenseToDelete(exp);
                            }}
                            className="btn-icon"
                            title="Delete expense"
                            aria-label={`Delete ${exp.title}`}
                            style={{ width: 28, height: 28 }}
                            onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                          >
                            <Trash2 size={13} strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Pagination Footer */}
        {totalItems > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
          }}>
            <div>
              Showing {paginated.length} of {totalItems}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(safePage - 1, 1))}
                disabled={safePage === 1}
                className="btn btn-secondary"
                style={{ height: 28, padding: '0 10px', fontSize: '0.75rem' }}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.min(safePage + 1, totalPages))}
                disabled={safePage >= totalPages}
                className="btn btn-secondary"
                style={{ height: 28, padding: '0 10px', fontSize: '0.75rem' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile Grouped List View (< 768px) ── */}
      <div className="mobile-only-flex" style={{ flexDirection: 'column', gap: 14, width: '100%' }}>
        {Object.keys(groupedByDate).length === 0 ? (
          <div className="card" style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
            No expenses found.
          </div>
        ) : (
          Object.entries(groupedByDate).map(([dateKey, items]) => (
            <div key={dateKey} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', paddingLeft: 4 }}>
                {formatDateLabel(dateKey)}
              </div>
              <div className="card" style={{ padding: '0 16px' }}>
                {items.map((exp, idx) => {
                  const catColor = getCategoryColor(exp.category, isDark ? 'dark' : 'light', customCategories);
                  return (
                    <div
                      key={exp.id || idx}
                      onClick={() => openExpenseDetail(exp)}
                      className="clickable-row"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openExpenseDetail(exp);
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 0',
                        borderBottom: idx < items.length - 1 ? '1px solid var(--border)' : 'none',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1, paddingRight: 12 }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                          {exp.title}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                          <span style={{ width: 7, height: 7, borderRadius: 2, background: catColor, flexShrink: 0 }} />
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {exp.category}
                          </span>
                          <span style={{
                            fontSize: '0.625rem',
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: 'var(--bg-canvas)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-secondary)',
                          }}>
                            {exp.paymentMethod || 'UPI'}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        <span style={{
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }} className="num">
                          {formatCurrency(exp.amount)}
                        </span>
                        <div style={{ display: 'inline-flex', gap: 2 }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditExpenseModal(exp);
                            }}
                            className="btn-icon"
                            style={{ width: 32, height: 32 }}
                            title="Edit"
                            aria-label={`Edit ${exp.title}`}
                          >
                            <Pencil size={14} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpenseToDelete(exp);
                            }}
                            className="btn-icon"
                            style={{ width: 32, height: 32 }}
                            title="Delete"
                            aria-label={`Delete ${exp.title}`}
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* Mobile Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 4px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Page {safePage} of {totalPages}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.max(safePage - 1, 1))}
                disabled={safePage === 1}
                className="btn btn-secondary"
                style={{ height: 32 }}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(Math.min(safePage + 1, totalPages))}
                disabled={safePage >= totalPages}
                className="btn btn-secondary"
                style={{ height: 32 }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Button (Mobile) */}
      <button
        type="button"
        onClick={() => openAddExpenseModal()}
        className="mobile-fab-pill mobile-only-flex"
        title="Add Expense"
      >
        <Plus size={16} strokeWidth={2} />
        <span>Add expense</span>
      </button>

      {/* Delete Confirmation Modal */}
      {expenseToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setExpenseToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-expense-title"
        >
          <div
            ref={deleteModalRef}
            tabIndex={-1}
            className="modal-card modal-card-compact"
            style={{ padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-grab-handle" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--radius-control)',
                    background: 'rgba(180,35,24,0.1)',
                    color: 'var(--danger)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <AlertTriangle size={16} />
                </div>
                <h3 id="confirm-delete-expense-title" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                  Delete Expense?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExpenseToDelete(null)}
                className="btn-icon"
                aria-label="Close"
                style={{ width: 28, height: 28 }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{expenseToDelete.title}</strong> (<span className="num tnum">{formatCurrency(expenseToDelete.amount)}</span>)? This action cannot be undone.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                ref={cancelDeleteBtnRef}
                type="button"
                onClick={() => setExpenseToDelete(null)}
                className="btn btn-secondary btn-modal"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteExpense(expenseToDelete.id);
                  setExpenseToDelete(null);
                }}
                className="btn btn-danger-solid btn-modal"
                style={{ gap: 6 }}
              >
                <Trash2 size={14} />
                <span>Delete Expense</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
