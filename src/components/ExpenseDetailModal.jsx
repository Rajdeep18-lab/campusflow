import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Calendar,
  CreditCard,
  FileText,
  Pencil,
  Trash2,
  Clock,
  Tag,
  Copy,
  PieChart,
  AlertTriangle,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor, getCategoryIcon } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';

const formatDisplayTime = (timeStr, createdAt) => {
  let raw = typeof timeStr === 'string' && timeStr.trim() ? timeStr.trim() : '';

  if (!raw && createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      const h = String(parsed.getHours()).padStart(2, '0');
      const m = String(parsed.getMinutes()).padStart(2, '0');
      raw = `${h}:${m}`;
    }
  }

  if (!raw) return 'Not specified';

  const parts = raw.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (!Number.isNaN(h) && !Number.isNaN(m)) {
      const period = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
    }
  }
  return raw;
};

export const ExpenseDetailModal = () => {
  const {
    selectedExpense,
    setSelectedExpense,
    openEditExpenseModal,
    duplicateExpense,
    deleteExpense,
    setIsBudgetModalOpen,
    expenses,
    monthlyBudget,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);

  // Reset confirmation state whenever selected expense changes or closes
  useEffect(() => {
    setIsConfirmingDelete(false);
  }, [selectedExpense?.id]);

  const handleClose = () => {
    setIsConfirmingDelete(false);
    setSelectedExpense(null);
  };

  const handleEscapeOrClose = () => {
    if (isConfirmingDelete) {
      setIsConfirmingDelete(false);
      return;
    }
    handleClose();
  };

  useDialogA11y({
    isOpen: Boolean(selectedExpense),
    onClose: handleEscapeOrClose,
    containerRef: drawerRef,
    initialFocusRef: closeBtnRef,
  });

  // Compute budget impact for the expense's month
  const budgetImpact = useMemo(() => {
    if (!selectedExpense) return null;
    const expAmount = Number(selectedExpense.amount || 0);
    const expDate = selectedExpense.date || getLocalDateStr();
    const monthPrefix = expDate.substring(0, 7);
    const monthLabel = /^\d{4}-\d{2}$/.test(monthPrefix)
      ? new Date(`${monthPrefix}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
      : 'this month';

    const monthTotal = expenses
      .filter(e => e.date && e.date.startsWith(monthPrefix))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const shareOfMonthPct = monthTotal > 0 ? Math.round((expAmount / monthTotal) * 1000) / 10 : 0;

    if (monthlyBudget > 0) {
      const shareOfBudgetPct = Math.round((expAmount / monthlyBudget) * 1000) / 10;
      const monthUsedPct = Math.min(Math.round((monthTotal / monthlyBudget) * 100), 100);
      const otherSpendPct = Math.min(Math.max(((monthTotal - expAmount) / monthlyBudget) * 100, 0), 100);
      const thisSlicePct = Math.min(Math.max(monthUsedPct - otherSpendPct, 0), 100 - otherSpendPct);
      const remaining = monthlyBudget - monthTotal;

      return {
        hasBudget: true,
        monthLabel,
        monthTotal,
        shareOfMonthPct,
        shareOfBudgetPct,
        otherSpendPct,
        thisSlicePct,
        remaining,
        isOver: remaining < 0,
      };
    }

    return {
      hasBudget: false,
      monthLabel,
      monthTotal,
      shareOfMonthPct,
    };
  }, [selectedExpense, expenses, monthlyBudget]);

  if (!selectedExpense) return null;

  const handleEdit = () => {
    setIsConfirmingDelete(false);
    openEditExpenseModal(selectedExpense);
  };

  const handleDuplicate = () => {
    const dup = duplicateExpense(selectedExpense.id);
    if (dup) {
      handleClose();
    }
  };

  const handleConfirmDelete = () => {
    const idToDelete = selectedExpense.id;
    setIsConfirmingDelete(false);
    deleteExpense(idToDelete);
  };

  const catColor = getCategoryColor(selectedExpense.category, theme, customCategories);
  const CatIcon = getCategoryIcon(selectedExpense.category, customCategories);

  const formattedFullDate = (() => {
    if (!selectedExpense.date) return 'No date';
    const parsed = new Date(`${selectedExpense.date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return selectedExpense.date;
    const weekday = parsed.toLocaleDateString('en-IN', { weekday: 'long' });
    return `${formatDate(selectedExpense.date)} (${weekday})`;
  })();

  const formattedTime = formatDisplayTime(selectedExpense.time, selectedExpense.createdAt);

  const recordedAt = (() => {
    if (!selectedExpense.createdAt) return null;
    const parsed = new Date(selectedExpense.createdAt);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  return (
    <div
      className="drawer-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-detail-title"
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="expense-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="modal-grab-handle" />

        {/* Header */}
        <div className="modal-header" style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 'var(--radius-control)',
                background: catColor,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CatIcon size={17} strokeWidth={2} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                id="expense-detail-title"
                className="modal-title"
                style={{ margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                Expense Details
              </h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                Transaction ledger & actions
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            className="btn-icon"
            aria-label="Close expense details"
            style={{ width: 32, height: 32, flexShrink: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="modal-body"
          style={{
            gap: 14,
            flex: 1,
            maxHeight: 'none',
            overflowY: 'auto',
          }}
        >
          {/* Hero Amount & Title Card */}
          <div
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-control)',
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)' }}>
                Amount Spent
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 9px',
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: 2, background: catColor, flexShrink: 0 }} />
                {selectedExpense.category || 'Other'}
              </span>
            </div>

            <div
              className="num tnum"
              style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
                lineHeight: 1.2,
              }}
            >
              {formatCurrency(selectedExpense.amount)}
            </div>

            <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4, wordBreak: 'break-word' }}>
              {selectedExpense.title}
            </div>
          </div>

          {/* Metadata Rows */}
          <div
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              overflow: 'hidden',
            }}
          >
            {/* Category */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--border-subtle)', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                <Tag size={14} strokeWidth={1.75} />
                <span>Category</span>
              </div>
              <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                {selectedExpense.category || 'Other'}
              </span>
            </div>

            {/* Date */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--border-subtle)', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                <Calendar size={14} strokeWidth={1.75} />
                <span>Date</span>
              </div>
              <span className="num tnum" style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)', textAlign: 'right' }}>
                {formattedFullDate}
              </span>
            </div>

            {/* Time */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--border-subtle)', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                <Clock size={14} strokeWidth={1.75} />
                <span>Time</span>
              </div>
              <span className="num tnum" style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)', textAlign: 'right' }}>
                {formattedTime}
              </span>
            </div>

            {/* Payment Method */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderBottom: recordedAt ? '1px solid var(--border-subtle)' : 'none', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                <CreditCard size={14} strokeWidth={1.75} />
                <span>Payment Method</span>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {selectedExpense.paymentMethod || 'UPI'}
              </span>
            </div>

            {/* Recorded Timestamp */}
            {recordedAt && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  <Clock size={14} strokeWidth={1.75} />
                  <span>Recorded</span>
                </div>
                <span className="num tnum" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                  {recordedAt}
                </span>
              </div>
            )}
          </div>

          {/* Description / Notes */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border)',
              background: 'var(--bg-canvas)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)', marginBottom: 6 }}>
              <FileText size={13} strokeWidth={1.75} />
              <span>Description & Notes</span>
            </div>
            <p
              style={{
                fontSize: '0.8125rem',
                color: selectedExpense.notes ? 'var(--text-primary)' : 'var(--text-muted)',
                fontStyle: selectedExpense.notes ? 'normal' : 'italic',
                lineHeight: 1.5,
                margin: 0,
                wordBreak: 'break-word',
              }}
            >
              {selectedExpense.notes || 'No additional notes added for this expense.'}
            </p>
          </div>

          {/* Budget Impact Card */}
          {budgetImpact && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)' }}>
                  <PieChart size={13} strokeWidth={1.75} />
                  <span>Budget Impact</span>
                </div>
                {budgetImpact.hasBudget ? (
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-pill)',
                      background: budgetImpact.isOver ? 'rgba(180, 35, 24, 0.1)' : 'var(--accent-subtle)',
                      color: budgetImpact.isOver ? 'var(--danger)' : 'var(--accent)',
                    }}
                  >
                    {budgetImpact.isOver ? 'Over budget' : 'Within budget'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      setIsBudgetModalOpen(true);
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--accent)',
                      cursor: 'pointer',
                    }}
                  >
                    Set budget
                  </button>
                )}
              </div>

              {budgetImpact.hasBudget ? (
                <>
                  {/* Stacked Progress Bar: prior month spend + this expense slice */}
                  <div
                    style={{
                      width: '100%',
                      height: 6,
                      borderRadius: 3,
                      background: 'var(--surface-2)',
                      overflow: 'hidden',
                      display: 'flex',
                    }}
                  >
                    <div
                      style={{
                        width: `${budgetImpact.otherSpendPct}%`,
                        height: '100%',
                        background: 'var(--chart-bar-muted)',
                      }}
                    />
                    <div
                      style={{
                        width: `${budgetImpact.thisSlicePct}%`,
                        height: '100%',
                        background: budgetImpact.isOver ? 'var(--danger)' : catColor,
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-secondary)' }}>Of monthly budget</div>
                      <div className="num tnum" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                        {budgetImpact.shareOfBudgetPct}%
                      </div>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-secondary)' }}>
                        {budgetImpact.isOver ? 'Budget exceeded by' : 'Budget remaining'}
                      </div>
                      <div
                        className="num tnum"
                        style={{
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          color: budgetImpact.isOver ? 'var(--danger)' : 'var(--text-primary)',
                          marginTop: 2,
                        }}
                      >
                        {formatCurrency(Math.abs(budgetImpact.remaining))}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Accounts for <strong style={{ color: 'var(--text-primary)' }}>{budgetImpact.shareOfMonthPct}%</strong> of your {formatCurrency(budgetImpact.monthTotal)} spent in {budgetImpact.monthLabel}.
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  This expense accounts for <strong style={{ color: 'var(--text-primary)' }}>{budgetImpact.shareOfMonthPct}%</strong> of your {formatCurrency(budgetImpact.monthTotal)} spent in {budgetImpact.monthLabel}. Set a monthly budget to track remaining margin.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div
          className="modal-footer"
          style={{
            flexShrink: 0,
            flexDirection: 'column',
            alignItems: 'stretch',
            gap: 10,
            background: 'var(--surface)',
          }}
        >
          {isConfirmingDelete ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 'var(--radius-control)',
                background: 'rgba(180, 35, 24, 0.08)',
                border: '1px solid rgba(180, 35, 24, 0.3)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem', fontWeight: 500, color: 'var(--danger)' }}>
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>Delete "{selectedExpense.title}"? This cannot be undone.</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(false)}
                  className="btn btn-secondary btn-modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="btn btn-danger-solid btn-modal"
                  style={{ gap: 6 }}
                >
                  <Trash2 size={14} strokeWidth={1.9} />
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(true)}
                  className="btn btn-danger btn-modal"
                  style={{ gap: 6, padding: '0 12px' }}
                >
                  <Trash2 size={14} strokeWidth={1.9} />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={handleDuplicate}
                  className="btn btn-secondary btn-modal"
                  style={{ gap: 6, padding: '0 12px' }}
                >
                  <Copy size={14} strokeWidth={1.9} />
                  <span>Duplicate</span>
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-secondary btn-modal"
                  style={{ padding: '0 12px' }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleEdit}
                  className="btn btn-primary btn-modal"
                  style={{ gap: 6 }}
                >
                  <Pencil size={14} strokeWidth={1.9} />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
