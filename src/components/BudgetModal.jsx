import React, { useState, useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const BudgetModal = () => {
  const {
    isBudgetModalOpen,
    setIsBudgetModalOpen,
    monthlyBudget,
    saveMonthlyBudget,
    currencySymbol,
    formatCurrency,
    runway,
  } = useApp();

  const [inputVal, setInputVal] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  const handleClose = () => {
    setError('');
    setIsBudgetModalOpen(false);
  };

  useFocusTrap(dialogRef, isBudgetModalOpen, handleClose);

  useEffect(() => {
    if (isBudgetModalOpen) {
      setInputVal(monthlyBudget > 0 ? String(monthlyBudget) : '');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isBudgetModalOpen, monthlyBudget]);

  if (!isBudgetModalOpen) return null;

  const parsedBudget = parseFloat(inputVal);
  const previewBudget = !isNaN(parsedBudget) && parsedBudget >= 0 ? parsedBudget : 0;
  const previewRemaining = previewBudget > 0 ? previewBudget - runway.monthSpent : 0;
  const previewSafeDaily = previewBudget > 0
    ? Math.max(previewRemaining, 0) / Math.max(runway.daysRemainingInMonth || 1, 1)
    : 0;
  const previewRunwayDays = previewBudget > 0 && previewRemaining > 0
    ? (runway.currentDailyPace > 0 ? Math.min(Math.round(previewRemaining / runway.currentDailyPace), 999) : runway.daysRemainingInMonth)
    : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputVal === '' || isNaN(parsedBudget) || parsedBudget < 0) {
      setError('Enter a valid amount (0 or greater).');
      inputRef.current?.focus();
      return;
    }
    const success = saveMonthlyBudget(parsedBudget);
    if (success) handleClose();
  };

  return (
    <Portal>
      <div
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-modal-title"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog compact"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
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
                style={{ fontSize: '1.1875rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}
              >
                Monthly Budget Ceiling
              </h2>
              <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 0' }}>
                Set your allowance to calibrate daily runway
              </p>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close budget modal">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="modal-form-body">
            <div className="modal-form-scroll">
              {error && (
                <div
                  role="alert"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-control)',
                    background: 'var(--danger-soft)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="budget-limit-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Monthly Limit ({currencySymbol})
                </label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontWeight: 600,
                      color: 'var(--accent)',
                      pointerEvents: 'none',
                    }}
                  >
                    {currencySymbol}
                  </span>
                  <input
                    id="budget-limit-input"
                    ref={inputRef}
                    type="number"
                    step="any"
                    min="0"
                    value={inputVal}
                    onChange={e => { setInputVal(e.target.value); setError(''); }}
                    placeholder="8000"
                    className="ledger-input font-display tnum"
                    style={{ paddingLeft: 32, fontSize: 20, fontWeight: 600, minHeight: 48 }}
                    required
                  />
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                  Spent so far this month: <strong className="tnum">{formatCurrency(runway.monthSpent)}</strong>. Enter 0 to clear limit.
                </div>
              </div>

              {/* Live Runway Preview */}
              {previewBudget > 0 && (
                <div
                  className="margin-rule-left"
                  style={{
                    padding: '10px 14px',
                    background: 'var(--bg)',
                    borderRadius: '0 10px 10px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div className="label-caps">Runway preview</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Estimated runway</div>
                      <div className="font-display tnum" style={{ fontSize: 18, fontWeight: 600, color: previewRemaining < 0 ? 'var(--danger)' : 'var(--ink)' }}>
                        {previewRemaining <= 0 ? '0 days' : `${previewRunwayDays} days`}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Safe daily spend</div>
                      <div className="font-display tnum" style={{ fontSize: 18, fontWeight: 600, color: 'var(--success)' }}>
                        {formatCurrency(Math.round(previewSafeDaily))}/day
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-form-footer">
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={15} />
                <span>Save budget</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};
