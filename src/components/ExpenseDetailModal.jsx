import React, { useEffect } from 'react';
import {
  X,
  Calendar,
  CreditCard,
  FileText,
  Pencil,
  Trash2,
  Clock,
  Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryColor, getCategoryIcon } from '../utils/categoryColors';

export const ExpenseDetailModal = () => {
  const {
    selectedExpense,
    setSelectedExpense,
    openEditExpenseModal,
    deleteExpense,
    formatCurrency,
    formatDate,
    customCategories,
    theme,
  } = useApp();

  // Close on Escape
  useEffect(() => {
    if (!selectedExpense) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedExpense(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedExpense, setSelectedExpense]);

  if (!selectedExpense) return null;

  const handleClose = () => setSelectedExpense(null);

  const handleEdit = () => {
    openEditExpenseModal(selectedExpense);
  };

  const handleDelete = () => {
    deleteExpense(selectedExpense.id);
    setSelectedExpense(null);
  };

  const catColor = getCategoryColor(selectedExpense.category, theme, customCategories);
  const CatIcon = getCategoryIcon(selectedExpense.category, customCategories);

  const formattedFullDate = selectedExpense.date
    ? `${formatDate(selectedExpense.date)} (${new Date(selectedExpense.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' })})`
    : 'No date';

  const recordedAt = selectedExpense.createdAt
    ? new Date(selectedExpense.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      className="modal-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-detail-title"
    >
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Mobile grab handle */}
        <div className="modal-grab-handle" />

        {/* Header */}
        <div className="modal-header">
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
                Transaction summary & actions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="btn-icon"
            aria-label="Close expense details"
            style={{ width: 32, height: 32, flexShrink: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ gap: 14 }}>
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
              className="num"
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
              <span className="num" style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)', textAlign: 'right' }}>
                {formattedFullDate}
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
                <span className="num" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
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
        </div>

        {/* Footer Actions */}
        <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleDelete}
            className="btn btn-danger btn-modal"
            style={{ gap: 6 }}
          >
            <Trash2 size={14} strokeWidth={1.9} />
            <span>Delete</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary btn-modal"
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
      </div>
    </div>
  );
};
