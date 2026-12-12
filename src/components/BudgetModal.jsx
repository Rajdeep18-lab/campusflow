import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

export const BudgetModal = () => {
  const {
    isBudgetModalOpen,
    setIsBudgetModalOpen,
    monthlyBudget,
    monthlyExpensesTotal,
    saveMonthlyBudget,
    currencySymbol,
    formatCurrency,
  } = useApp();

  const [inputVal, setInputVal] = useState('');
  const [error, setError] = useState('');
  const modalRef = useRef(null);
  const inputRef = useRef(null);

  const handleClose = () => {
    setIsBudgetModalOpen(false);
    setError('');
  };

  useDialogA11y({
    isOpen: isBudgetModalOpen,
    onClose: handleClose,
    containerRef: modalRef,
    initialFocusRef: inputRef,
  });

  useEffect(() => {
    if (isBudgetModalOpen) {
      setInputVal(monthlyBudget > 0 ? String(monthlyBudget) : '');
      setError('');
    }
  }, [isBudgetModalOpen, monthlyBudget]);

  const preview = useMemo(() => {
    const val = parseFloat(inputVal);
    if (Number.isNaN(val) || val <= 0) return null;
    const now = new Date();
    const currentDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(daysInMonth - currentDay + 1, 1);

    const remaining = val - monthlyExpensesTotal;
    const safeDaily = remaining > 0 ? Math.round(remaining / daysLeft) : 0;
    const currentPace = currentDay > 0 ? monthlyExpensesTotal / currentDay : 0;
    const runwayDays =
      remaining <= 0
        ? 0
        : currentPace > 0
          ? Math.floor(remaining / currentPace)
          : daysLeft;

    return {
      budget: val,
      remaining,
      safeDaily,
      runwayDays,
      usedPct: Math.min(Math.round((monthlyExpensesTotal / val) * 100), 100),
    };
  }, [inputVal, monthlyExpensesTotal]);

  if (!isBudgetModalOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = inputVal.trim() === '' ? 0 : parseFloat(inputVal);
    if (Number.isNaN(parsed) || parsed < 0) {
      setError('Enter a valid non-negative budget amount.');
      return;
    }
    const success = saveMonthlyBudget(parsed);
    if (success) handleClose();
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-modal-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal compact"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <h2
                id="budget-modal-title"
                className="font-display"
                style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}
              >
                Monthly Budget
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>
                Used to compute your runway days and safe daily spend
              </p>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div
                role="alert"
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'var(--danger-soft)',
                  border: '1px solid var(--danger)',
                  color: 'var(--danger)',
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="budget-amount-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                Monthly Limit ({currencySymbol})
              </label>
              <input
                id="budget-amount-input"
                ref={inputRef}
                type="number"
                step="any"
                min="0"
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  if (error) setError('');
                }}
                placeholder="5000"
                className="ledger-input font-display tnum"
                style={{ fontSize: 22, fontWeight: 600, minHeight: 48 }}
              />
              <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: 'var(--muted)' }}>
                Enter 0 to clear the monthly limit. Spent so far this month:{' '}
                <strong className="tnum" style={{ color: 'var(--ink)' }}>{formatCurrency(monthlyExpensesTotal)}</strong>.
              </span>
            </div>

            {/* Live Runway Preview */}
            {preview && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div className="label-caps">Runway Preview</div>
                <div style={{ width: '100%', height: 6, borderRadius: 9999, backgroundColor: 'var(--surface-2)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${preview.usedPct}%`,
                      height: '100%',
                      backgroundColor: preview.remaining < 0 ? 'var(--danger)' : 'var(--accent)',
                    }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  <div>
                    <div className="label-caps">Runway</div>
                    <div className="font-display tnum" style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
                      {preview.runwayDays}d
                    </div>
                  </div>
                  <div>
                    <div className="label-caps">Safe / Day</div>
                    <div className="font-display tnum" style={{ fontSize: 18, fontWeight: 600, color: 'var(--success)' }}>
                      {formatCurrency(preview.safeDaily)}
                    </div>
                  </div>
                  <div>
                    <div className="label-caps">Remaining</div>
                    <div
                      className="font-display tnum"
                      style={{
                        fontSize: 18,
                        fontWeight: 600,
                        color: preview.remaining < 0 ? 'var(--danger)' : 'var(--ink)',
                      }}
                    >
                      {preview.remaining < 0
                        ? `−${formatCurrency(Math.abs(preview.remaining))}`
                        : formatCurrency(preview.remaining)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={14} strokeWidth={2.4} />
                <span>Save budget</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};
