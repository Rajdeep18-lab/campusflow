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
import { useApp, getLocalDateStr, getLocalTimeStr } from '../context/AppContext';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  CUSTOM_CATEGORY_ICONS,
  CUSTOM_CATEGORY_COLORS,
  getCategoryColor,
  getCategoryIcon,
  normalizeCategoryName,
} from '../utils/categoryColors';
import { parseExpenseCommand, getFrequentExpenseTemplates } from '../utils/expenseParser';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

const extractTimeFromISO = (isoStr) => {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return getLocalTimeStr(d);
};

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
    monthlyExpensesTotal,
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
  const [category, setCategory] = useState('Food');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [date, setDate] = useState(getLocalDateStr());
  const [time, setTime] = useState(getLocalTimeStr());
  const [notes, setNotes] = useState('');

  // Custom category creation sub-flow
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Tag');
  const [newCatColorIdx, setNewCatColorIdx] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');

  const modalRef = useRef(null);
  const commandInputRef = useRef(null);
  const amountInputRef = useRef(null);
  const titleInputRef = useRef(null);
  const dateInputRef = useRef(null);
  const methodSelectRef = useRef(null);
  const notesInputRef = useRef(null);

  const handleClose = () => {
    setIsQuickAddExpenseOpen(false);
    setEditingExpense(null);
    setPrefilledDate?.(null);
    setShowAddCustom(false);
    setValidationError('');
  };

  useDialogA11y({
    isOpen,
    onClose: handleClose,
    containerRef: modalRef,
    initialFocusRef: isEdit ? amountInputRef : commandInputRef,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setCommandText('');
      setShowFullForm(true);
      setTitle(editingExpense.title || '');
      setAmount(editingExpense.amount ? String(editingExpense.amount) : '');
      setCategory(normalizeCategoryName(editingExpense.category || 'Food'));
      setPaymentMethod(editingExpense.paymentMethod || 'UPI');
      setDate(editingExpense.date || getLocalDateStr());
      setTime(editingExpense.time || extractTimeFromISO(editingExpense.createdAt) || getLocalTimeStr());
      setNotes(editingExpense.notes || '');
    } else {
      setCommandText('');
      setShowFullForm(false);
      setTitle('');
      setAmount('');
      setCategory(preferences?.defaultCategory || 'Food');
      setPaymentMethod(preferences?.defaultPaymentMethod || 'UPI');
      setDate(prefilledDate || getLocalDateStr());
      setTime(getLocalTimeStr());
      setNotes('');
    }
    setShowAddCustom(false);
    setValidationError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingExpense?.id, prefilledDate]);

  // Live command parser (Add mode)
  const handleCommandChange = (val) => {
    setCommandText(val);
    if (validationError) setValidationError('');
    const parsed = parseExpenseCommand(val, {
      customCategories,
      defaultCategory: preferences?.defaultCategory || 'Food',
      defaultPaymentMethod: preferences?.defaultPaymentMethod || 'UPI',
      todayStr: prefilledDate || getLocalDateStr(),
    });
    setAmount(parsed.amount);
    setCategory(parsed.category);
    setPaymentMethod(parsed.paymentMethod);
    setDate(parsed.date);
    setTitle(parsed.title);
    if (parsed.notes) setNotes(parsed.notes);
  };

  // Live safe-daily-spend preview
  const safeSpendPreview = useMemo(() => {
    if (monthlyBudget <= 0) return null;
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(daysInMonth - now.getDate() + 1, 1);
    const currentMonthPrefix = getLocalDateStr(now).substring(0, 7);

    const parsedAmt = parseFloat(amount);
    const deltaAmt = Number.isFinite(parsedAmt) && parsedAmt > 0 ? parsedAmt : 0;
    const isTargetThisMonth = (date || '').startsWith(currentMonthPrefix);
    const prevEditAmt = isEdit && (editingExpense?.date || '').startsWith(currentMonthPrefix)
      ? Number(editingExpense?.amount || 0)
      : 0;

    const currentRemaining = monthlyBudget - monthlyExpensesTotal;
    const nextRemaining = isTargetThisMonth
      ? currentRemaining + prevEditAmt - deltaAmt
      : currentRemaining + prevEditAmt;

    const currentSafe = Math.max(Math.round(currentRemaining / daysLeft), 0);
    const nextSafe = Math.max(Math.round(nextRemaining / daysLeft), 0);

    return {
      currentSafe,
      nextSafe,
      deltaAmt,
      changed: deltaAmt > 0 && currentSafe !== nextSafe,
    };
  }, [monthlyBudget, monthlyExpensesTotal, amount, date, isEdit, editingExpense]);

  const recentTemplates = useMemo(
    () => getFrequentExpenseTemplates(expenses, 3),
    [expenses]
  );

  const allCategoryList = useMemo(
    () => [
      ...CATEGORIES,
      ...customCategories.map((c) => {
        const iconDef = CUSTOM_CATEGORY_ICONS.find((i) => i.id === c.iconName);
        return {
          id: c.label,
          label: c.label,
          icon: iconDef ? iconDef.icon : Tag,
          light: c.light,
          dark: c.dark,
        };
      }),
    ],
    [customCategories]
  );

  if (!isOpen) return null;

  const focusField = (ref) => {
    setShowFullForm(true);
    window.requestAnimationFrame(() => ref.current?.focus());
  };

  const applyTemplate = (tpl) => {
    setAmount(String(tpl.amount));
    setTitle(tpl.title);
    setCategory(normalizeCategoryName(tpl.category));
    setPaymentMethod(tpl.paymentMethod || 'UPI');
    setNotes(tpl.notes || '');
    setCommandText(`${tpl.amount} ${tpl.category} ${tpl.paymentMethod || 'UPI'} ${tpl.title}`.toLowerCase());
    setValidationError('');
  };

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
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setValidationError('Enter an amount greater than 0.');
      focusField(amountInputRef);
      return;
    }

    if (!category || !category.trim()) {
      setValidationError('Select a category.');
      setShowFullForm(true);
      return;
    }

    const finalTitle = title.trim() || category;

    setIsSubmitting(true);
    try {
      const success = isEdit
        ? editExpense(editingExpense.id, {
            title: finalTitle,
            amount: parsedAmount,
            category,
            paymentMethod,
            date,
            time,
            notes: notes.trim(),
          })
        : addExpense({
            title: finalTitle,
            amount: parsedAmount,
            category,
            paymentMethod,
            date,
            time,
            notes: notes.trim(),
          });
      if (success !== false) handleClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-expense-modal-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal wide"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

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
                id="quick-expense-modal-title"
                className="font-display"
                style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--ink)' }}
              >
                {isEdit ? 'Edit Entry' : 'Record Expense'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--muted)' }}>
                {isEdit
                  ? 'Update any field — press Enter to save'
                  : 'Type naturally (e.g. "240 canteen upi lunch with Anika") or fill fields below'}
              </p>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {validationError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: 'var(--danger-soft)',
                  border: '1px solid var(--danger)',
                  fontSize: 13,
                  color: 'var(--danger)',
                  fontWeight: 500,
                }}
              >
                {validationError}
              </div>
            )}

            {/* Command Input (Add mode) */}
            {!isEdit && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ position: 'relative' }}>
                  <Terminal
                    size={15}
                    color="var(--accent)"
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  />
                  <input
                    ref={commandInputRef}
                    type="text"
                    value={commandText}
                    onChange={(e) => handleCommandChange(e.target.value)}
                    placeholder="240 canteen upi lunch with Anika"
                    className="ledger-input"
                    aria-label="Quick command expense input"
                    style={{ paddingLeft: 36, fontSize: 15, minHeight: 46 }}
                  />
                </div>

                {/* Live Parsed Editable Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => focusField(amountInputRef)}
                    className={`chip${amount ? ' active' : ''}`}
                    title="Edit amount"
                  >
                    <span className="label-caps" style={{ color: 'inherit' }}>Amt</span>
                    <span className="tnum" style={{ fontWeight: 600 }}>
                      {amount ? `${currencySymbol}${amount}` : 'Required'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFullForm(true)}
                    className="chip active"
                    title="Change category"
                  >
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        backgroundColor: getCategoryColor(category, theme, customCategories),
                      }}
                    />
                    <span>{category}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => focusField(methodSelectRef)}
                    className="chip"
                    title="Edit payment method"
                  >
                    <span>{paymentMethod}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => focusField(dateInputRef)}
                    className="chip"
                    title="Edit date"
                  >
                    <span className="tnum">{formatDate(date)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => focusField(titleInputRef)}
                    className="chip"
                    title="Edit title"
                  >
                    <span>{title || 'Add title'}</span>
                  </button>

                  {notes && (
                    <button
                      type="button"
                      onClick={() => focusField(notesInputRef)}
                      className="chip"
                    >
                      <span>Note: {notes}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowFullForm((p) => !p)}
                    className="btn btn-ghost"
                    style={{ minHeight: 32, padding: '0 8px', fontSize: 12, marginLeft: 'auto', color: 'var(--accent)' }}
                  >
                    <SlidersHorizontal size={13} />
                    <span>{showFullForm ? 'Hide fields' : 'All fields'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Structured Form Fields (always visible in Edit mode or when toggled / incomplete) */}
            {(isEdit || showFullForm) && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  padding: isEdit ? 0 : 14,
                  borderRadius: isEdit ? 0 : 'var(--radius-control)',
                  border: isEdit ? 'none' : '1px solid var(--line)',
                  backgroundColor: isEdit ? 'transparent' : 'var(--bg)',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 0.9fr) minmax(0, 1.5fr)', gap: 12 }}>
                  <div>
                    <label htmlFor="exp-amount" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Amount ({currencySymbol}) *
                    </label>
                    <input
                      id="exp-amount"
                      ref={amountInputRef}
                      type="number"
                      step="any"
                      min="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="ledger-input tnum"
                      style={{ fontWeight: 600, fontSize: 16 }}
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-title" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Title / Merchant *
                    </label>
                    <input
                      id="exp-title"
                      ref={titleInputRef}
                      type="text"
                      placeholder="Lunch at canteen, Metro card..."
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (validationError) setValidationError('');
                      }}
                      className="ledger-input"
                    />
                  </div>
                </div>

                {/* Category Grid */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="label-caps">Category *</span>
                    <button
                      type="button"
                      onClick={() => setShowAddCustom((prev) => !prev)}
                      className="btn btn-ghost"
                      style={{ minHeight: 28, padding: '0 6px', fontSize: 12, color: 'var(--accent)' }}
                    >
                      <Plus size={13} />
                      <span>{showAddCustom ? 'Close custom' : 'Custom category'}</span>
                    </button>
                  </div>

                  {showAddCustom && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-control)',
                        border: '1px dashed var(--accent)',
                        backgroundColor: 'var(--surface)',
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
                          onChange={(e) => setNewCatName(e.target.value)}
                          className="ledger-input"
                          style={{ minHeight: 36 }}
                        />
                        <button
                          type="button"
                          onClick={handleCreateCustomCategory}
                          disabled={!newCatName.trim()}
                          className="btn btn-primary"
                          style={{ minHeight: 36 }}
                        >
                          Save
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {CUSTOM_CATEGORY_ICONS.map((i) => {
                          const IconComp = i.icon;
                          const selected = newCatIcon === i.id;
                          return (
                            <button
                              key={i.id}
                              type="button"
                              onClick={() => setNewCatIcon(i.id)}
                              className={`btn-icon${selected ? ' active' : ''}`}
                              aria-label={`Select icon ${i.label}`}
                              style={{
                                width: 30,
                                height: 30,
                                minWidth: 30,
                                minHeight: 30,
                                border: `1px solid ${selected ? 'var(--accent)' : 'var(--line)'}`,
                                backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg)',
                              }}
                            >
                              <IconComp size={14} />
                            </button>
                          );
                        })}
                        {CUSTOM_CATEGORY_COLORS.map((c, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setNewCatColorIdx(idx)}
                            aria-label={`Select color ${idx + 1}`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: newCatColorIdx === idx ? '2px solid var(--ink)' : '1px solid transparent',
                              backgroundColor: theme === 'dark' ? c.dark : c.light,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))',
                      gap: 6,
                      maxHeight: 168,
                      overflowY: 'auto',
                    }}
                  >
                    {allCategoryList.map((cat) => {
                      const IconComponent = cat.icon || getCategoryIcon(cat.label, customCategories);
                      const color = getCategoryColor(cat.label, theme, customCategories);
                      const isSelected = category.toLowerCase() === cat.label.toLowerCase();

                      return (
                        <button
                          key={cat.id || cat.label}
                          type="button"
                          onClick={() => setCategory(cat.label)}
                          className={`chip${isSelected ? ' active' : ''}`}
                          style={{ justifyContent: 'flex-start', width: '100%' }}
                        >
                          <IconComponent size={13} color={color} style={{ flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date, Time & Method */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                  <div>
                    <label htmlFor="exp-date" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Date *
                    </label>
                    <input
                      id="exp-date"
                      ref={dateInputRef}
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="ledger-input"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="exp-time" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Time
                    </label>
                    <input
                      id="exp-time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="ledger-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="exp-method" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Payment Method
                    </label>
                    <select
                      id="exp-method"
                      ref={methodSelectRef}
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="ledger-input"
                      style={{ cursor: 'pointer' }}
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm.id} value={pm.id}>{pm.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Margin Note */}
                <div>
                  <label htmlFor="exp-notes" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Margin Note (optional)
                  </label>
                  <input
                    id="exp-notes"
                    ref={notesInputRef}
                    type="text"
                    placeholder="Split with Anika, textbook edition..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="ledger-input"
                  />
                </div>
              </div>
            )}

            {/* Live Safe-Daily-Spend Preview */}
            {safeSpendPreview && (
              <div
                className="margin-rule-left"
                style={{
                  paddingTop: 4,
                  paddingBottom: 4,
                  fontSize: 13,
                  color: 'var(--muted)',
                }}
              >
                {safeSpendPreview.changed ? (
                  <span>
                    Safe daily spend moves from{' '}
                    <strong className="tnum" style={{ color: 'var(--ink)' }}>
                      {formatCurrency(safeSpendPreview.currentSafe)}
                    </strong>{' '}
                    to{' '}
                    <strong className="tnum" style={{ color: 'var(--accent)' }}>
                      {formatCurrency(safeSpendPreview.nextSafe)}
                    </strong>
                    .
                  </span>
                ) : (
                  <span>
                    Current safe daily spend:{' '}
                    <strong className="tnum" style={{ color: 'var(--ink)' }}>
                      {formatCurrency(safeSpendPreview.currentSafe)}
                    </strong>
                    /day.
                  </span>
                )}
              </div>
            )}

            {/* Repeat a Recent One (Add mode) */}
            {!isEdit && recentTemplates.length > 0 && (
              <div>
                <div className="label-caps" style={{ marginBottom: 8 }}>Repeat a recent one</div>
                <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                  {recentTemplates.map((tpl) => (
                    <button
                      key={`${tpl.title}-${tpl.category}`}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="ledger-row-btn"
                      style={{ padding: '10px 12px' }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <RotateCcw size={13} color="var(--muted)" />
                        <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {tpl.title}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {tpl.category} · {tpl.paymentMethod}
                        </span>
                      </span>
                      <span className="tnum" style={{ fontSize: 13, fontWeight: 600 }}>
                        {formatCurrency(tpl.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingTop: 12,
                borderTop: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                Enter to save · Tab through fields · Esc to close
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={handleClose} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                  <Check size={14} strokeWidth={2.4} />
                  <span>{isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save entry'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
};
