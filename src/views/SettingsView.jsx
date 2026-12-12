import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  X,
  LogOut,
  FileText,
  AlertTriangle,
  User,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, PAYMENT_METHODS } from '../utils/categoryColors';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from '../components/Portal';

const SECTIONS = [
  { id: 'set-appearance', label: 'Appearance' },
  { id: 'set-regional', label: 'Regional' },
  { id: 'set-defaults', label: 'Expense Defaults' },
  { id: 'set-notifications', label: 'Notifications' },
  { id: 'set-data', label: 'Data & Backups' },
  { id: 'set-account', label: 'Account' },
];

export const SettingsView = () => {
  const {
    profile,
    preferences,
    customCategories,
    updatePreferences,
    exportDataAsJSON,
    importDataFromJSON,
    resetAllDataToDefaults,
    setIsReportModalOpen,
    notifPermission,
    requestNotifications,
    setActivePage,
    showToast,
  } = useApp();

  const {
    currentUser,
    logout,
    resetPassword,
    deleteUserAccount,
  } = useAuth();

  const fileInputRef = useRef(null);
  const clearModalRef = useRef(null);
  const clearInputRef = useRef(null);
  const deleteAccountModalRef = useRef(null);
  const deleteAccountInputRef = useRef(null);

  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
  const [deleteAccountText, setDeleteAccountText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useDialogA11y({
    isOpen: isClearModalOpen,
    onClose: () => setIsClearModalOpen(false),
    containerRef: clearModalRef,
    initialFocusRef: clearInputRef,
  });

  useDialogA11y({
    isOpen: isDeleteAccountModalOpen,
    onClose: () => setIsDeleteAccountModalOpen(false),
    containerRef: deleteAccountModalRef,
    initialFocusRef: deleteAccountInputRef,
  });

  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const emailVal = currentUser?.email || 'local@campusflow.app';
  const isLocalOnly = Boolean(currentUser?.isLocalOnly);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJSONFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        importDataFromJSON(ev.target.result);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleConfirmClearAll = () => {
    if (deleteConfirmationText.trim().toUpperCase() === 'DELETE') {
      resetAllDataToDefaults();
      setIsClearModalOpen(false);
      setDeleteConfirmationText('');
      showToast('All user data reset to fresh state', 'info');
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteAccountText.trim().toUpperCase() !== 'DELETE MY ACCOUNT') return;
    try {
      setIsDeletingAccount(true);
      setDeleteAccountError('');
      await deleteUserAccount();
      resetAllDataToDefaults();
      showToast('Your account and data have been deleted.', 'info');
    } catch (err) {
      setDeleteAccountError(
        err.message || 'Recent login required to delete account. Please sign out and log in again, then retry.'
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!currentUser?.email || isLocalOnly) {
      showToast('Password reset requires a Firebase account.', 'info');
      return;
    }
    try {
      setIsSendingReset(true);
      await resetPassword(currentUser.email);
      setResetSent(true);
      showToast(`Password reset link sent to ${currentUser.email}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to send reset email', 'danger');
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>Configuration</div>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(1.5rem, 2.3vw, 1.875rem)',
              fontWeight: 600,
              letterSpacing: '-0.025em',
              color: 'var(--ink)',
            }}
          >
            Settings &amp; Preferences
          </h1>
        </div>

        <button type="button" onClick={() => setActivePage('profile')} className="btn btn-secondary">
          <User size={14} />
          <span>View Profile</span>
        </button>
      </div>

      {/* Comfortable Single Column + Sticky Section Nav */}
      <div className="md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-7" style={{ display: 'grid', gap: 24, alignItems: 'start' }}>
        <nav
          aria-label="Settings sections"
          style={{
            position: 'sticky',
            top: 84,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div className="label-caps" style={{ padding: '0 10px 6px' }}>Sections</div>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollToSection(s.id)}
              className="btn btn-ghost"
              style={{ justifyContent: 'flex-start', padding: '0 10px', color: 'var(--ink)' }}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* 1. Appearance */}
          <section id="set-appearance" className="ledger-card" style={{ scrollMarginTop: 84 }}>
            <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
              Appearance &amp; Theme
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--muted)' }}>
              Switch between Paper (light), Ink (dark), or follow your operating system.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
              {[
                { id: 'light', label: 'Paper (Light)' },
                { id: 'dark', label: 'Ink (Dark)' },
                { id: 'system', label: 'System Default' },
              ].map((opt) => {
                const isSelected = (preferences.themeMode || 'dark') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePreferences({ themeMode: opt.id })}
                    className={`chip${isSelected ? ' active' : ''}`}
                    style={{ justifyContent: 'center', minHeight: 42 }}
                  >
                    {isSelected && <Check size={14} strokeWidth={2.5} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Regional */}
          <section id="set-regional" className="ledger-card" style={{ scrollMarginTop: 84 }}>
            <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
              Regional Preferences
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--muted)' }}>
              Display currency symbol, date formatting, and calendar week start.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
              <div>
                <label htmlFor="pref-currency" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Display Currency
                </label>
                <select
                  id="pref-currency"
                  value={preferences.currency || 'INR'}
                  onChange={(e) => updatePreferences({ currency: e.target.value })}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  <option value="INR">INR (₹) — Indian Rupee</option>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                  <option value="JPY">JPY (¥) — Japanese Yen</option>
                  <option value="CAD">CAD (C$) — Canadian Dollar</option>
                  <option value="AUD">AUD (A$) — Australian Dollar</option>
                </select>
              </div>

              <div>
                <label htmlFor="pref-dateformat" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Date Format
                </label>
                <select
                  id="pref-dateformat"
                  value={preferences.dateFormat || 'DD/MM/YYYY'}
                  onChange={(e) => updatePreferences({ dateFormat: e.target.value })}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY (12/12/2026)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (12/12/2026)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-12)</option>
                </select>
              </div>

              <div>
                <label htmlFor="pref-weekstart" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  First Day of Week
                </label>
                <select
                  id="pref-weekstart"
                  value={preferences.firstDayOfWeek || 'Monday'}
                  onChange={(e) => updatePreferences({ firstDayOfWeek: e.target.value })}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  <option value="Monday">Monday</option>
                  <option value="Sunday">Sunday</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. Expense Defaults */}
          <section id="set-defaults" className="ledger-card" style={{ scrollMarginTop: 84 }}>
            <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
              Expense Defaults
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--muted)' }}>
              Pre-select your usual category and payment method when logging entries.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <div>
                <label htmlFor="pref-cat" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Default Category
                </label>
                <select
                  id="pref-cat"
                  value={preferences.defaultCategory || 'Food'}
                  onChange={(e) => updatePreferences({ defaultCategory: e.target.value })}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.label}>{c.label}</option>
                  ))}
                  {customCategories.map((c) => (
                    <option key={c.id || c.label} value={c.label}>{c.label} (Custom)</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pref-method" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Default Payment Method
                </label>
                <select
                  id="pref-method"
                  value={preferences.defaultPaymentMethod || 'UPI'}
                  onChange={(e) => updatePreferences({ defaultPaymentMethod: e.target.value })}
                  className="ledger-input"
                  style={{ cursor: 'pointer' }}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm.id} value={pm.id}>{pm.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1px solid var(--line)',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
                  Confirm after adding an expense
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                  Display a brief toast with the saved amount
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.expenseConfirmation ?? true}
                onChange={(e) => updatePreferences({ expenseConfirmation: e.target.checked })}
                style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
            </label>
          </section>

          {/* 4. Notifications */}
          <section id="set-notifications" className="ledger-card" style={{ scrollMarginTop: 84 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                  Notification Alerts
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--muted)' }}>
                  Reminders for budget thresholds and upcoming tasks.
                </p>
              </div>
              {notifPermission !== 'granted' && (
                <button type="button" onClick={requestNotifications} className="btn btn-secondary">
                  Enable Browser Alerts
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Budget Limit Alerts</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Notify at 80% and 100% of monthly budget</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifBudgetLimit ?? true}
                  onChange={(e) => updatePreferences({ notifBudgetLimit: e.target.checked })}
                  style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingTop: 12,
                  borderTop: '1px solid var(--line)',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Task &amp; Deadline Reminders</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Periodic alerts for tasks due today or overdue</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifTaskReminders ?? true}
                  onChange={(e) => updatePreferences({ notifTaskReminders: e.target.checked })}
                  style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>
            </div>
          </section>

          {/* 5. Data & Backups */}
          <section id="set-data" className="ledger-card" style={{ scrollMarginTop: 84 }}>
            <h2 className="font-display" style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
              Data &amp; Backups
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--muted)' }}>
              Generate PDF statements or export/restore a complete JSON backup.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <button type="button" onClick={() => setIsReportModalOpen(true)} className="btn btn-secondary">
                <FileText size={15} color="var(--accent)" />
                <span>Monthly PDF Report</span>
              </button>
              <button type="button" onClick={exportDataAsJSON} className="btn btn-secondary">
                <Download size={15} />
                <span>Export JSON Backup</span>
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary">
                <Upload size={15} />
                <span>Import JSON Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJSONFileChange}
                style={{ display: 'none' }}
              />
            </div>

            <div
              style={{
                marginTop: 18,
                paddingTop: 16,
                borderTop: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--danger)' }}>Clear Application Data</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Reset all expenses, tasks, and budgets stored for this account
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmationText('');
                  setIsClearModalOpen(true);
                }}
                className="btn btn-danger"
              >
                Clear Data
              </button>
            </div>
          </section>

          {/* 6. Account */}
          <section id="set-account" className="ledger-card" style={{ scrollMarginTop: 84, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
              Account &amp; Security
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>{displayName}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{emailVal}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!isLocalOnly && (
                  <button
                    type="button"
                    onClick={handleSendPasswordReset}
                    disabled={isSendingReset || resetSent}
                    className="btn btn-secondary"
                  >
                    {resetSent ? 'Reset Link Sent' : isSendingReset ? 'Sending...' : 'Reset Password'}
                  </button>
                )}
                <button type="button" onClick={logout} className="btn btn-danger">
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {!isLocalOnly && (
              <div
                style={{
                  paddingTop: 14,
                  borderTop: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--danger)' }}>Delete Account</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    Permanently delete your Firebase account and local data
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteAccountText('');
                    setDeleteAccountError('');
                    setIsDeleteAccountModalOpen(true);
                  }}
                  className="btn btn-danger"
                >
                  Delete Account
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Portaled Clear Data Modal */}
      {isClearModalOpen && (
        <Portal>
          <div
            className="overlay-backdrop"
            onClick={() => setIsClearModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-data-title"
          >
            <div
              ref={clearModalRef}
              tabIndex={-1}
              className="ledger-modal compact"
              style={{ padding: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-grab-handle" />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} color="var(--danger)" />
                  <h2 id="clear-data-title" className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
                    Clear All Data?
                  </h2>
                </div>
                <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn-icon" aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 14px' }}>
                This permanently removes your expenses, tasks, budgets, and custom categories on this device.
              </p>
              <label htmlFor="confirm-clear-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                Type DELETE to confirm
              </label>
              <input
                id="confirm-clear-input"
                ref={clearInputRef}
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="DELETE"
                className="ledger-input"
                style={{ marginBottom: 16 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  disabled={deleteConfirmationText.trim().toUpperCase() !== 'DELETE'}
                  className="btn btn-danger-solid"
                >
                  Permanently Delete
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Portaled Delete Account Modal */}
      {isDeleteAccountModalOpen && (
        <Portal>
          <div
            className="overlay-backdrop"
            onClick={() => setIsDeleteAccountModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
          >
            <div
              ref={deleteAccountModalRef}
              tabIndex={-1}
              className="ledger-modal compact"
              style={{ padding: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-grab-handle" />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} color="var(--danger)" />
                  <h2 id="delete-account-title" className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--danger)' }}>
                    Delete Account?
                  </h2>
                </div>
                <button type="button" onClick={() => setIsDeleteAccountModalOpen(false)} className="btn-icon" aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 14px' }}>
                This permanently deletes your Firebase authentication account and all local data.
              </p>
              {deleteAccountError && (
                <div role="alert" style={{ padding: '8px 12px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--danger-soft)', border: '1px solid var(--danger)', fontSize: 12, color: 'var(--danger)', marginBottom: 12 }}>
                  {deleteAccountError}
                </div>
              )}
              <label htmlFor="confirm-del-acct" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                Type DELETE MY ACCOUNT to confirm
              </label>
              <input
                id="confirm-del-acct"
                ref={deleteAccountInputRef}
                type="text"
                value={deleteAccountText}
                onChange={(e) => setDeleteAccountText(e.target.value)}
                placeholder="DELETE MY ACCOUNT"
                className="ledger-input"
                style={{ marginBottom: 16 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setIsDeleteAccountModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAccount}
                  disabled={deleteAccountText.trim().toUpperCase() !== 'DELETE MY ACCOUNT' || isDeletingAccount}
                  className="btn btn-danger-solid"
                >
                  {isDeletingAccount ? 'Deleting...' : 'Delete My Account'}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};
