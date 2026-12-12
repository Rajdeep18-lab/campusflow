import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Pencil,
  Trash2,
  Copy,
  AlertTriangle,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import { getCategoryColor, getCategoryIcon } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

const formatDisplayTime = (timeStr, createdAt) => {
  let raw = typeof timeStr === 'string' && timeStr.trim() ? timeStr.trim() : '';

  if (!raw && createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      raw = `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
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

  // Runway & Budget Impact calculation
  const impact = useMemo(() => {
    if (!selectedExpense) return null;
    const expAmount = Number(selectedExpense.amount || 0);
    const expDate = selectedExpense.date || getLocalDateStr();
    const monthPrefix = expDate.substring(0, 7);
    const now = new Date();
    const currentDay = now.getDate();

    const monthTotal = expenses
      .filter((e) => e.date && e.date.startsWith(monthPrefix))
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const shareOfMonthPct = monthTotal > 0 ? Math.round((expAmount / monthTotal) * 1000) / 10 : 0;

    if (monthlyBudget > 0) {
      const shareOfBudgetPct = Math.round((expAmount / monthlyBudget) * 1000) / 10;
      const [y, m] = monthPrefix.split('-').map(Number);
      const daysInTargetMonth = y && m ? new Date(y, m, 0).getDate() : 30;
      const dailyBudgetSlice = monthlyBudget / daysInTargetMonth;
      const dailyPace = currentDay > 0 ? monthTotal / currentDay : dailyBudgetSlice;
      const effectivePace = dailyPace > 0 ? dailyPace : dailyBudgetSlice;
      const daysAffected = effectivePace > 0 ? Math.round((expAmount / effectivePace) * 10) / 10 : 0;

      const remaining = monthlyBudget - monthTotal;
      const otherSpendPct = Math.min(Math.max(((monthTotal - expAmount) / monthlyBudget) * 100, 0), 100);
      const monthUsedPct = Math.min(Math.round((monthTotal / monthlyBudget) * 100), 100);
      const thisSlicePct = Math.min(Math.max(monthUsedPct - otherSpendPct, 0), 100 - otherSpendPct);

      return {
        hasBudget: true,
        monthTotal,
        shareOfMonthPct,
        shareOfBudgetPct,
        daysAffected,
        remaining,
        isOver: remaining < 0,
        otherSpendPct,
        thisSlicePct,
      };
    }

    return {
      hasBudget: false,
      monthTotal,
      shareOfMonthPct,
    };
  }, [selectedExpense, expenses, monthlyBudget]);

  if (!selectedExpense) return null;

  const catColor = getCategoryColor(selectedExpense.category, theme, customCategories);
  const CatIcon = getCategoryIcon(selectedExpense.category, customCategories);

  const formattedFullDate = (() => {
    if (!selectedExpense.date) return 'No date';
    const parsed = new Date(`${selectedExpense.date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return selectedExpense.date;
    const weekday = parsed.toLocaleDateString('en-IN', { weekday: 'short' });
    return `${weekday}, ${formatDate(selectedExpense.date)}`;
  })();

  const formattedTime = formatDisplayTime(selectedExpense.time, selectedExpense.createdAt);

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
    const id = selectedExpense.id;
    setIsConfirmingDelete(false);
    deleteExpense(id);
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop drawer-layer"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-detail-title"
      >
        <div
          ref={drawerRef}
          tabIndex={-1}
          className="ledger-drawer"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: catColor }} />
                <CatIcon size={13} color={catColor} />
                <span>{selectedExpense.category || 'Other'}</span>
              </span>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleClose}
              className="btn-icon"
              aria-label="Close expense details"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Date/Time + Big Fraunces Amount + Title */}
            <div>
              <div className="label-caps tnum" style={{ marginBottom: 8 }}>
                {formattedFullDate} · {formattedTime}
              </div>
              <div
                className="font-display tnum"
                style={{
                  fontSize: 'clamp(2rem, 4vw, 2.5rem)',
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.05,
                  color: 'var(--ink)',
                }}
              >
                {formatCurrency(selectedExpense.amount)}
              </div>
              <h2
                id="expense-detail-title"
                className="font-display"
                style={{
                  margin: '8px 0 0',
                  fontSize: 19,
                  fontWeight: 500,
                  color: 'var(--ink)',
                  wordBreak: 'break-word',
                }}
              >
                {selectedExpense.title}
              </h2>
            </div>

            {/* Key-Value Ledger Rows */}
            <div
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg)',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--line-subtle)', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>Category</span>
                <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{selectedExpense.category || 'Other'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--line-subtle)', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>Payment method</span>
                <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{selectedExpense.paymentMethod || 'UPI'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--line-subtle)', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>Date</span>
                <span className="tnum" style={{ fontWeight: 500, color: 'var(--ink)' }}>{formattedFullDate}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 14px', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>Time</span>
                <span className="tnum" style={{ fontWeight: 500, color: 'var(--ink)' }}>{formattedTime}</span>
              </div>
            </div>

            {/* Margin Note */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg)',
              }}
            >
              <div className="label-caps" style={{ marginBottom: 6 }}>Margin Note</div>
              <p
                className="font-display margin-rule-left"
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontStyle: 'italic',
                  color: selectedExpense.notes ? 'var(--ink)' : 'var(--muted)',
                  lineHeight: 1.5,
                  wordBreak: 'break-word',
                }}
              >
                {selectedExpense.notes || 'No margin note recorded for this entry.'}
              </p>
            </div>

            {/* Impact on Runway */}
            {impact && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--surface-2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="label-caps">Impact on Runway</span>
                  {!impact.hasBudget && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        setIsBudgetModalOpen(true);
                      }}
                      className="btn btn-ghost"
                      style={{ minHeight: 28, padding: '0 6px', fontSize: 12, color: 'var(--accent)' }}
                    >
                      Set budget
                    </button>
                  )}
                </div>

                {impact.hasBudget ? (
                  <>
                    <div style={{ width: '100%', height: 6, borderRadius: 9999, backgroundColor: 'var(--line)', overflow: 'hidden', display: 'flex' }}>
                      <div style={{ width: `${impact.otherSpendPct}%`, height: '100%', backgroundColor: 'var(--ink)' }} />
                      <div style={{ width: `${impact.thisSlicePct}%`, height: '100%', backgroundColor: impact.isOver ? 'var(--danger)' : 'var(--accent)' }} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <div className="label-caps">Budget Share</div>
                        <div className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>
                          {impact.shareOfBudgetPct}%
                        </div>
                      </div>
                      <div>
                        <div className="label-caps">Days Affected</div>
                        <div className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--accent)', marginTop: 2 }}>
                          {impact.daysAffected} {impact.daysAffected === 1 ? 'day' : 'days'}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {impact.isOver
                        ? `Budget exceeded by ${formatCurrency(Math.abs(impact.remaining))}.`
                        : `${formatCurrency(impact.remaining)} remaining in your monthly budget.`}
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
                    Accounts for <strong style={{ color: 'var(--ink)' }}>{impact.shareOfMonthPct}%</strong> of your{' '}
                    <span className="tnum">{formatCurrency(impact.monthTotal)}</span> total this month.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div
            style={{
              padding: '14px 20px',
              borderTop: '1px solid var(--line)',
              backgroundColor: 'var(--surface)',
              flexShrink: 0,
            }}
          >
            {isConfirmingDelete ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 12,
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'var(--danger-soft)',
                  border: '1px solid var(--danger)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500, color: 'var(--danger)' }}>
                  <AlertTriangle size={15} />
                  <span>Delete &quot;{selectedExpense.title}&quot;? This cannot be undone.</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingDelete(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="btn btn-danger-solid"
                  >
                    <Trash2 size={14} />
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
                    className="btn btn-danger"
                    style={{ padding: '0 12px' }}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicate}
                    className="btn btn-secondary"
                    style={{ padding: '0 12px' }}
                  >
                    <Copy size={14} />
                    <span>Duplicate</span>
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button type="button" onClick={handleClose} className="btn btn-secondary" style={{ padding: '0 12px' }}>
                    Close
                  </button>
                  <button type="button" onClick={handleEdit} className="btn btn-primary">
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
