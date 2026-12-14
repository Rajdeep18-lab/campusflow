import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Plus,
  Tag,
  Check,
  Terminal,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useApp, getLocalDateStr } from '../context/AppContext';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  CUSTOM_CATEGORY_ICONS,
  CUSTOM_CATEGORY_COLORS,
  getCategoryColor,
  getCategoryIcon,
} from '../utils/categoryColors';
import { parseExpenseCommand } from '../utils/expenseParser';
import { getFrequentQuickAdds } from '../utils/runwayUtils';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const QuickAddExpenseModal = () => {
  const {
    isQuickAddExpenseOpen,
    setIsQuickAddExpenseOpen,
    editingExpense,
    setEditingExpense,
    prefilledDate,
    setPrefilledDate,
    expenses,
    monthlyBudget,
    runway,
    addExpense,
    editExpense,
    customCategories,
    addCustomCategory,
    preferences,
    currencySymbol,
    formatCurrency,
    formatDate,
    theme,
  } = useApp();

  const isEdit = Boolean(editingExpense);
  const isOpen = isQuickAddExpenseOpen || isEdit;

  const [commandText, setCommandText] = useState('');
  const [showFullForm, setShowFullForm] = useState(false);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(preferences?.defaultCategory || 'Food');
  const [paymentMethod, setPaymentMethod] = useState(preferences?.defaultPaymentMethod || 'UPI');
  const [date, setDate] = useState(getLocalDateStr());
  const [notes, setNotes] = useState('');

  // Custom Category inline creator
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Tag');
  const [newCatColorIdx, setNewCatColorIdx] = useState(0);

  const [validationError, setValidationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modalRef = useRef(null);
  const commandInputRef = useRef(null);
  const amountInputRef = useRef(null);

  const handleClose = () => {
    setIsQuickAddExpenseOpen(false);
    setEditingExpense(null);
    setPrefilledDate?.(null);
    setShowAddCustom(false);
    setValidationError('');
  };

  useFocusTrap(modalRef, isOpen, handleClose);

  // Initialize state on open
  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setShowFullForm(true);
      setCommandText('');
      setTitle(editingExpense.title || '');
      setAmount(editingExpense.amount ? String(editingExpense.amount) : '');
      setCategory(editingExpense.category || preferences?.defaultCategory || 'Food');
      setPaymentMethod(editingExpense.paymentMethod || preferences?.defaultPaymentMethod || 'UPI');
      setDate(editingExpense.date || getLocalDateStr());
      setNotes(editingExpense.notes || '');
      setTimeout(() => amountInputRef.current?.focus(), 60);
    } else {
      setShowFullForm(false);
      setCommandText('');
      setTitle('');
      setAmount('');
      setCategory(preferences?.defaultCategory || 'Food');
      setPaymentMethod(preferences?.defaultPaymentMethod || 'UPI');
      setDate(prefilledDate || getLocalDateStr());
      setNotes('');
      setTimeout(() => commandInputRef.current?.focus(), 60);
    }
    setShowAddCustom(false);
    setValidationError('');
  }, [isOpen, editingExpense, prefilledDate, preferences]);

  // Live command parsing when typing in quick command bar
  const handleCommandChange = (val) => {
    setCommandText(val);
    setValidationError('');
    if (!val.trim()) {
      setAmount('');
      setTitle('');
      setCategory(preferences?.defaultCategory || 'Food');
      setPaymentMethod(preferences?.defaultPaymentMethod || 'UPI');
      setDate(prefilledDate || getLocalDateStr());
      setNotes('');
      return;
    }

    const parsed = parseExpenseCommand(val, {
      customCategories,
      defaultCategory: preferences?.defaultCategory || 'Food',
      defaultPaymentMethod: preferences?.defaultPaymentMethod || 'UPI',
    });

    setAmount(parsed.amount);
    setCategory(parsed.category);
    setPaymentMethod(parsed.paymentMethod);
    setDate(prefilledDate || parsed.date);
    setTitle(parsed.title);
    setNotes(parsed.notes);
  };

  // Live safe-daily-spend impact preview
  const numericAmt = parseFloat(amount) || 0;
  const oldSafeDaily = Math.round(runway.safeDailySpend || 0);
  const deltaAmount = isEdit
    ? numericAmt - Number(editingExpense?.amount || 0)
    : numericAmt;
  const projectedRemaining = monthlyBudget > 0 ? runway.remainingBudget - deltaAmount : 0;
  const newSafeDaily = monthlyBudget > 0
    ? Math.round(Math.max(projectedRemaining, 0) / Math.max(runway.daysRemainingInMonth || 1, 1))
    : 0;

  const recentRepeats = useMemo(() => getFrequentQuickAdds(expenses, 3), [expenses]);

  const allCategoryList = useMemo(() => [
    ...CATEGORIES,
    ...customCategories.map(c => {
      const iconDef = CUSTOM_CATEGORY_ICONS.find(i => i.id === c.iconName);
      return {
        id: c.label,
        label: c.label,
        icon: iconDef ? iconDef.icon : Tag,
        light: c.light,
        dark: c.dark,
        isCustom: true,
      };
    }),
  ], [customCategories]);

  if (!isOpen) return null;

  const handleCreateCustomCategory = () => {
    if (!newCatName.trim()) return;
    const chosenColor = CUSTOM_CATEGORY_COLORS[newCatColorIdx] || CUSTOM_CATEGORY_COLORS[0];
    const created = addCustomCategory({
      name: newCatName.trim(),
      iconName: newCatIcon,
      light: chosenColor.light,
      dark: chosenColor.dark,
    });
    if (created) {
      setCategory(created.label);
      setNewCatName('');
      setShowAddCustom(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setValidationError('Enter an amount greater than 0.');
      if (!showFullForm) setShowFullForm(true);
      setTimeout(() => amountInputRef.current?.focus(), 40);
      return;
    }

    if (!category || !category.trim()) {
      setValidationError('Please select a category.');
      setShowFullForm(true);
      return;
    }

    const finalTitle = title.trim() || category.trim();
    if (!finalTitle) {
      setValidationError('Please enter a title or description.');
      setShowFullForm(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title: finalTitle,
        amount: parsedAmount,
        category,
        paymentMethod,
        date,
        notes: notes.trim(),
      };
      const success = isEdit
        ? editExpense(editingExpense.id, payload)
        : addExpense(payload);
      if (success !== false) {
        handleClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const applyRepeatTemplate = (tpl) => {
    setAmount(String(tpl.amount));
    setTitle(tpl.title);
    setCategory(tpl.category);
    setPaymentMethod(tpl.paymentMethod || preferences?.defaultPaymentMethod || 'UPI');
    setDate(prefilledDate || getLocalDateStr());
    setCommandText(`${tpl.amount} ${tpl.category.toLowerCase()} ${(tpl.paymentMethod || 'upi').toLowerCase()} ${tpl.title}`);
    setValidationError('');
  };

  const catColor = getCategoryColor(category, theme, customCategories);

  return (
    <Portal>
      <div
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-expense-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="modal-dialog"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2
                id="add-expense-title"
                className="font-display"
                style={{ fontSize: '1.1875rem', fontWeight: 500, color: 'var(--ink)', margin: 0, letterSpacing: '-0.02em' }}
              >
                {isEdit ? 'Edit Ledger Entry' : 'Record Expense'}
              </h2>
              <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {isEdit ? 'Update entry details or margin note' : 'Type naturally or fill the structured fields'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {!isEdit && (
                <button
                  type="button"
                  onClick={() => setShowFullForm(prev => !prev)}
                  className="btn btn-secondary btn-compact"
                >
                  <SlidersHorizontal size={13} />
                  <span>{showFullForm ? 'Compact' : 'Full form'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="btn-icon"
                aria-label="Close Add Expense modal"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Scrollable Form + Pinned Footer */}
          <form onSubmit={handleSubmit} className="modal-form-body">
            <div className="modal-form-scroll">
            {/* Inline Validation Message */}
            {validationError && (
              <div
                role="alert"
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-control)',
                  background: 'var(--danger-soft)',
                  border: '1px solid var(--danger)',
                  fontSize: 13,
                  color: 'var(--danger)',
                  fontWeight: 500,
                }}
              >
                {validationError}
              </div>
            )}

            {/* Command-Style Quick Parse Input (Add Mode) */}
            {!isEdit && (
              <div>
                <label htmlFor="expense-command-input" className="label-caps" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Terminal size={12} color="var(--accent)" />
                  <span>Quick Command Input</span>
                </label>
                <input
                  id="expense-command-input"
                  ref={commandInputRef}
                  type="text"
                  value={commandText}
                  onChange={e => handleCommandChange(e.target.value)}
                  placeholder='Try "240 canteen upi lunch with Anika"'
                  className="ledger-input"
                  style={{ fontSize: 15, fontWeight: 500, minHeight: 46 }}
                />

                {/* Live Parsed Editable Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowFullForm(true)}
                    className={`ledger-chip${numericAmt > 0 ? ' active' : ''}`}
                    style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }}
                  >
                    <span style={{ color: 'var(--muted)' }}>Amount:</span>
                    <strong className="tnum">{numericAmt > 0 ? formatCurrency(numericAmt) : '—'}</strong>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFullForm(true)}
                    className="ledger-chip"
                    style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }}
                  >
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: catColor }} />
                    <span>{category}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFullForm(true)}
                    className="ledger-chip"
                    style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }}
                  >
                    <span style={{ color: 'var(--muted)' }}>Method:</span>
                    <span>{paymentMethod}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFullForm(true)}
                    className="ledger-chip"
                    style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }}
                  >
                    <span style={{ color: 'var(--muted)' }}>Date:</span>
                    <span className="tnum">{formatDate(date)}</span>
                  </button>

                  {title && (
                    <button
                      type="button"
                      onClick={() => setShowFullForm(true)}
                      className="ledger-chip"
                      style={{ minHeight: 34, padding: '0 10px', fontSize: 12 }}
                    >
                      <span style={{ color: 'var(--muted)' }}>Title:</span>
                      <span style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Structured Form Fields (Shown when Editing, toggled to Full Form, or parsing incomplete & user expands) */}
            {(showFullForm || isEdit) && (
              <>
                <div className="modal-two-col">
                  {/* Amount */}
                  <div>
                    <label htmlFor="expense-amount-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Amount ({currencySymbol}) *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <span
                        style={{
                          position: 'absolute',
                          left: 12,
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
                        id="expense-amount-input"
                        ref={amountInputRef}
                        type="number"
                        step="any"
                        min="0.01"
                        placeholder="0.00"
                        value={amount}
                        onChange={e => { setAmount(e.target.value); setValidationError(''); }}
                        className="ledger-input tnum"
                        style={{ paddingLeft: 30, fontWeight: 600 }}
                        required
                      />
                    </div>
                  </div>

                  {/* Title */}
                  <div>
                    <label htmlFor="expense-title-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Description / Title *
                    </label>
                    <input
                      id="expense-title-input"
                      type="text"
                      placeholder="e.g. Lunch at Canteen"
                      value={title}
                      onChange={e => { setTitle(e.target.value); setValidationError(''); }}
                      className="ledger-input"
                      required
                    />
                  </div>
                </div>

                {/* Category Selection */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="label-caps">Category *</span>
                    <button
                      type="button"
                      onClick={() => setShowAddCustom(prev => !prev)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent)',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: 2,
                      }}
                    >
                      <Plus size={13} />
                      <span>{showAddCustom ? 'Close Custom' : 'Custom Category'}</span>
                    </button>
                  </div>

                  {showAddCustom && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-control)',
                        background: 'var(--bg)',
                        border: '1px dashed var(--accent)',
                        marginBottom: 10,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          placeholder="Category name"
                          value={newCatName}
                          onChange={e => setNewCatName(e.target.value)}
                          className="ledger-input"
                          style={{ flex: 1, minHeight: 36 }}
                        />
                        <button
                          type="button"
                          onClick={handleCreateCustomCategory}
                          disabled={!newCatName.trim()}
                          className="btn btn-primary"
                          style={{ minHeight: 36, padding: '0 14px' }}
                        >
                          Save
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>Icon:</span>
                        {CUSTOM_CATEGORY_ICONS.map(i => {
                          const IconComp = i.icon;
                          const selected = newCatIcon === i.id;
                          return (
                            <button
                              key={i.id}
                              type="button"
                              onClick={() => setNewCatIcon(i.id)}
                              aria-label={i.label}
                              style={{
                                width: 34,
                                height: 34,
                                minWidth: 34,
                                minHeight: 34,
                                borderRadius: 8,
                                border: `1px solid ${selected ? 'var(--accent)' : 'var(--line)'}`,
                                background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                                color: selected ? 'var(--accent)' : 'var(--muted)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              <IconComp size={13} />
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>Color:</span>
                        {CUSTOM_CATEGORY_COLORS.map((c, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setNewCatColorIdx(idx)}
                            aria-label={`Color ${idx + 1}`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 6,
                              border: newCatColorIdx === idx ? '2px solid var(--ink)' : '1px solid var(--line)',
                              background: theme === 'dark' ? c.dark : c.light,
                              cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                      gap: 6,
                      maxHeight: 164,
                      overflowY: 'auto',
                      padding: 2,
                    }}
                  >
                    {allCategoryList.map(cat => {
                      const IconComponent = cat.icon || getCategoryIcon(cat.label, customCategories);
                      const color = getCategoryColor(cat.label, theme, customCategories);
                      const selected = category.toLowerCase() === cat.label.toLowerCase();
                      return (
                        <button
                          key={cat.id || cat.label}
                          type="button"
                          onClick={() => setCategory(cat.label)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 10px',
                            minHeight: 38,
                            borderRadius: 'var(--radius-control)',
                            border: `1px solid ${selected ? 'var(--accent)' : 'var(--line)'}`,
                            background: selected ? 'var(--accent-soft)' : 'var(--bg)',
                            color: selected ? 'var(--accent)' : 'var(--ink)',
                            fontSize: 12.5,
                            fontWeight: selected ? 600 : 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 6,
                              background: color,
                              color: theme === 'dark' ? '#14130F' : '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <IconComponent size={11} strokeWidth={2.2} />
                          </span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date & Payment Method */}
                <div className="modal-two-col">
                  <div>
                    <label htmlFor="expense-date-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Date *
                    </label>
                    <input
                      id="expense-date-input"
                      type="date"
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      className="ledger-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="expense-method-select" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Payment Method
                    </label>
                    <select
                      id="expense-method-select"
                      value={paymentMethod}
                      onChange={e => setPaymentMethod(e.target.value)}
                      className="ledger-input"
                      style={{ cursor: 'pointer' }}
                    >
                      {PAYMENT_METHODS.map(pm => (
                        <option key={pm.id} value={pm.id}>{pm.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Margin Note */}
                <div>
                  <label htmlFor="expense-notes-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Margin Note (optional)
                  </label>
                  <input
                    id="expense-notes-input"
                    type="text"
                    placeholder="e.g. Split with Anika, exam booklet"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="ledger-input"
                  />
                </div>
              </>
            )}

            {/* Repeat a Recent One (Add Mode) */}
            {!isEdit && recentRepeats.length > 0 && (
              <div>
                <div className="label-caps" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <RotateCcw size={11} />
                  <span>Repeat a recent one</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {recentRepeats.map((tpl, i) => (
                    <button
                      key={`${tpl.title}-${i}`}
                      type="button"
                      onClick={() => applyRepeatTemplate(tpl)}
                      className="ledger-chip"
                      style={{ minHeight: 34, fontSize: 12 }}
                    >
                      <span>{tpl.title}</span>
                      <span className="tnum" style={{ color: 'var(--muted)' }}>{formatCurrency(tpl.amount)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Live Runway Impact Preview */}
            {monthlyBudget > 0 && numericAmt > 0 && (
              <div
                className="margin-rule-left"
                style={{
                  padding: '8px 12px',
                  background: 'var(--bg)',
                  borderRadius: '0 10px 10px 0',
                  fontSize: 12.5,
                  color: 'var(--ink)',
                }}
              >
                Safe daily spend moves from{' '}
                <strong className="tnum">{formatCurrency(oldSafeDaily)}</strong> to{' '}
                <strong className="tnum" style={{ color: newSafeDaily < oldSafeDaily ? 'var(--accent)' : 'var(--success)' }}>
                  {formatCurrency(newSafeDaily)}
                </strong>
                /day.
              </div>
            )}
            </div>

            {/* Pinned Actions Footer */}
            <div className="modal-form-footer">
              <button type="button" onClick={handleClose} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                <Check size={15} strokeWidth={2.2} />
                <span>{isSubmitting ? 'Saving...' : (isEdit ? 'Save changes' : 'Save expense')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};
