import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Calendar,
  CreditCard,
  Tag,
  Pencil,
  Copy,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryColor, getCategoryIcon } from '../utils/categoryColors';
import { computeExpenseRunwayImpact } from '../utils/runwayUtils';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const ExpenseDetailDrawer = () => {
  const {
    selectedExpense,
    setSelectedExpense,
    openEditExpenseModal,
    duplicateExpense,
    deleteExpense,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
    monthlyBudget,
    runway,
  } = useApp();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const drawerRef = useRef(null);

  const handleClose = () => {
    setConfirmDelete(false);
    setSelectedExpense(null);
  };

  useFocusTrap(drawerRef, Boolean(selectedExpense), handleClose);

  useEffect(() => {
    setConfirmDelete(false);
  }, [selectedExpense?.id]);

  if (!selectedExpense) return null;

  const catColor = getCategoryColor(selectedExpense.category, theme, customCategories);
  const CatIcon = getCategoryIcon(selectedExpense.category, customCategories);

  const impact = computeExpenseRunwayImpact(selectedExpense, {
    monthlyBudget,
    currentDailyPace: runway.currentDailyPace,
    monthSpent: runway.monthSpent,
  });

  const dateLabel = selectedExpense.date
    ? `${new Date(selectedExpense.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}, ${formatDate(selectedExpense.date)}`
    : 'Undated';

  const timeLabel = selectedExpense.createdAt
    ? new Date(selectedExpense.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
    : null;

  const handleEdit = () => {
    setConfirmDelete(false);
    openEditExpenseModal(selectedExpense);
  };

  const handleDuplicate = () => {
    duplicateExpense(selectedExpense.id);
    handleClose();
  };

  const handleConfirmDelete = () => {
    deleteExpense(selectedExpense.id);
    handleClose();
  };

  return (
    <Portal>
      <div
        className="portal-backdrop drawer-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-expense-title"
      >
        <div
          ref={drawerRef}
          tabIndex={-1}
          className="drawer-panel"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Drawer Top Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 20px',
              borderBottom: '1px solid var(--line)',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--ink)',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: catColor,
                }}
              />
              <CatIcon size={13} color={catColor} strokeWidth={2} />
              <span>{selectedExpense.category || 'Other'}</span>
            </span>

            <button
              type="button"
              onClick={handleClose}
              className="btn-icon"
              aria-label="Close expense detail drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Content */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Date/Time + Hero Fraunces Amount + Title */}
            <div>
              <div className="tnum" style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 8 }}>
                {dateLabel}{timeLabel ? ` · ${timeLabel}` : ''}
              </div>

              <div
                className="font-display tnum"
                style={{
                  fontSize: '2.5rem',
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  color: 'var(--ink)',
                  lineHeight: 1.05,
                }}
              >
                {formatCurrency(selectedExpense.amount)}
              </div>

              <h2
                id="drawer-expense-title"
                className="font-display"
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 500,
                  color: 'var(--ink)',
                  margin: '10px 0 0',
                  lineHeight: 1.3,
                  wordBreak: 'break-word',
                }}
              >
                {selectedExpense.title}
              </h2>
            </div>

            {/* Metadata Grid */}
            <div
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '11px 14px', borderBottom: '1px solid var(--line-subtle)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)', flexShrink: 0 }}>
                  <CreditCard size={14} />
                  <span>Method</span>
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedExpense.paymentMethod || 'UPI'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '11px 14px', borderBottom: '1px solid var(--line-subtle)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)', flexShrink: 0 }}>
                  <Tag size={14} />
                  <span>Category</span>
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedExpense.category || 'Other'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '11px 14px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)', flexShrink: 0 }}>
                  <Calendar size={14} />
                  <span>Ledger date</span>
                </span>
                <span className="tnum" style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', flexShrink: 0 }}>
                  {dateLabel}
                </span>
              </div>
            </div>

            {/* Margin Note */}
            <div className="margin-rule-left" style={{ paddingTop: 2, paddingBottom: 2 }}>
              <div className="label-caps" style={{ marginBottom: 6 }}>Margin note</div>
              <p
                className="font-display"
                style={{
                  fontSize: '0.96875rem',
                  fontStyle: 'italic',
                  color: selectedExpense.notes ? 'var(--ink)' : 'var(--muted)',
                  margin: 0,
                  lineHeight: 1.5,
                  wordBreak: 'break-word',
                }}
              >
                {selectedExpense.notes || 'No margin note written for this entry.'}
              </p>
            </div>

            {/* Impact on Runway */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                background: 'var(--bg)',
              }}
            >
              <div className="label-caps" style={{ marginBottom: 10 }}>Impact on runway</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 2 }}>
                    {impact.pctOfBudget !== null ? 'Share of budget' : 'Share of month'}
                  </div>
                  <div className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
                    {impact.pctOfBudget !== null
                      ? `${impact.pctOfBudget}%`
                      : impact.pctOfMonthSpend !== null
                        ? `${impact.pctOfMonthSpend}%`
                        : '—'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 2 }}>
                    Runway affected
                  </div>
                  <div className="font-display tnum" style={{ fontSize: 20, fontWeight: 600, color: 'var(--accent)' }}>
                    {impact.daysAffected !== null ? `${impact.daysAffected} days` : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Drawer Actions Footer */}
          <div
            style={{
              padding: '14px 16px',
              borderTop: '1px solid var(--line)',
              background: 'var(--bg)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              flexShrink: 0,
            }}
          >
            {confirmDelete ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>
                  Delete this entry?
                </span>
                <div style={{ display: 'flex', gap: 8, flex: '1 1 auto', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="btn btn-secondary btn-compact"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="btn btn-danger-solid btn-compact"
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                <button type="button" onClick={handleEdit} className="btn btn-primary" style={{ padding: '0 8px', gap: 5, fontSize: 12.5 }}>
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button type="button" onClick={handleDuplicate} className="btn btn-secondary" style={{ padding: '0 8px', gap: 5, fontSize: 12.5 }}>
                  <Copy size={14} />
                  <span>Duplicate</span>
                </button>
                <button type="button" onClick={() => setConfirmDelete(true)} className="btn btn-danger" style={{ padding: '0 8px', gap: 5, fontSize: 12.5 }}>
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
