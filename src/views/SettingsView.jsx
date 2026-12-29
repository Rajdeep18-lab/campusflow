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
  ArrowLeft,
  Bell,
  Volume2,
  VolumeX,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, PAYMENT_METHODS } from '../utils/categoryColors';
import { ContextRail } from '../components/shell/ContextRail';
import { Portal } from '../components/ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

const SECTIONS = [
  { id: 'set-appearance', label: 'Appearance' },
  { id: 'set-regional', label: 'Regional' },
  { id: 'set-defaults', label: 'Expense defaults' },
  { id: 'set-notifications', label: 'Notifications & sound' },
  { id: 'set-data', label: 'Data & reports' },
  { id: 'set-security', label: 'Account & security' },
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
    sendTestNotification,
    previewReminderSound,
    resetCurrentMonthBudgetAlerts,
    isPWAInstalled,
    canInstallNatively,
    openInstallExperience,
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
  const deleteAccountModalRef = useRef(null);

  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
  const [deleteAccountText, setDeleteAccountText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useFocusTrap(clearModalRef, isClearModalOpen, () => setIsClearModalOpen(false));
  useFocusTrap(deleteAccountModalRef, isDeleteAccountModalOpen, () => setIsDeleteAccountModalOpen(false));

  const displayName = profile?.name || currentUser?.displayName || (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const emailVal = currentUser?.email || 'student@campus.edu';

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
      setDeleteAccountError(err.message || 'Recent login required to delete account. Please sign out and log in again, then retry.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!currentUser?.email) return;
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

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <div className="ledger-primary-col" style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 840 }}>
        {/* Mobile Back Row (< 640px) */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <button type="button" onClick={() => setActivePage('dashboard')} className="btn btn-secondary btn-compact">
            <ArrowLeft size={14} />
            <span>Overview</span>
          </button>
          <button type="button" onClick={() => setActivePage('profile')} className="btn btn-secondary btn-compact">
            <User size={14} />
            <span>Profile</span>
          </button>
        </div>

        {/* Page Header */}
        <div className="margin-rule-bottom" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 16 }}>
          <div>
            <div className="label-caps" style={{ marginBottom: 4 }}>Preferences &amp; Backups</div>
            <h1 className="font-display" style={{ fontSize: 'clamp(1.5rem, 2.4vw, 1.875rem)', fontWeight: 500, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>
              Settings
            </h1>
          </div>

          <button type="button" onClick={() => setActivePage('profile')} className="btn btn-secondary btn-compact hidden sm:inline-flex">
            <User size={14} />
            <span>View Profile</span>
          </button>
        </div>

        {/* Sticky Section Nav Strip on Tablet/Mobile (< 1280px) */}
        <div className="chip-scroll-wrap xl:hidden">
          <div className="chip-scroll-row">
            {SECTIONS.map(s => (
              <button key={s.id} type="button" onClick={() => scrollToSection(s.id)} className="ledger-chip">
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Appearance */}
        <section id="set-appearance" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 4 }}>Appearance &amp; Theme</div>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 14px' }}>
            Choose warm Paper light mode, dark Ink mode, or match your system preference.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, maxWidth: 460 }}>
            {[
              { id: 'light', label: 'Paper', sub: 'Light' },
              { id: 'dark', label: 'Ink', sub: 'Dark' },
              { id: 'system', label: 'System', sub: 'Auto' },
            ].map(opt => {
              const isSelected = (preferences.themeMode || 'dark') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updatePreferences({ themeMode: opt.id })}
                  style={{
                    minHeight: 48,
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-control)',
                    border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--line)'}`,
                    background: isSelected ? 'var(--accent-soft)' : 'var(--bg)',
                    color: isSelected ? 'var(--accent)' : 'var(--ink)',
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    minWidth: 0,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {isSelected && <Check size={13} strokeWidth={2.5} />}
                    <span>{opt.label}</span>
                  </span>
                  <span style={{ fontSize: 11, color: isSelected ? 'var(--accent)' : 'var(--muted)', fontWeight: 500 }}>
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Regional Preferences */}
        <section id="set-regional" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 4 }}>Regional Preferences</div>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 14px' }}>
            Display currency and date rules. Existing ledger amounts stay intact without currency conversion.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            <div>
              <label htmlFor="pref-currency" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Display Currency</label>
              <select
                id="pref-currency"
                value={preferences.currency || 'INR'}
                onChange={e => updatePreferences({ currency: e.target.value })}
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
              <label htmlFor="pref-dateformat" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Date Format</label>
              <select
                id="pref-dateformat"
                value={preferences.dateFormat || 'DD/MM/YYYY'}
                onChange={e => updatePreferences({ dateFormat: e.target.value })}
                className="ledger-input"
                style={{ cursor: 'pointer' }}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (12/12/2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (12/12/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-12)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pref-weekstart" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>First Day of Week</label>
              <select
                id="pref-weekstart"
                value={preferences.firstDayOfWeek || 'Monday'}
                onChange={e => updatePreferences({ firstDayOfWeek: e.target.value })}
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
          <div className="label-caps" style={{ marginBottom: 4 }}>Expense Defaults</div>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 14px' }}>
            Default tags used when adding entries quickly.
          </p>

          <div className="modal-two-col">
            <div>
              <label htmlFor="pref-def-cat" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Default Category</label>
              <select
                id="pref-def-cat"
                value={preferences.defaultCategory || 'Food'}
                onChange={e => updatePreferences({ defaultCategory: e.target.value })}
                className="ledger-input"
                style={{ cursor: 'pointer' }}
              >
                {CATEGORIES.map(c => (
                  <option key={c.id} value={c.label}>{c.label}</option>
                ))}
                {customCategories.map(c => (
                  <option key={c.id || c.label} value={c.label}>{c.label} (Custom)</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pref-def-pm" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Default Payment Method</label>
              <select
                id="pref-def-pm"
                value={preferences.defaultPaymentMethod || 'UPI'}
                onChange={e => updatePreferences({ defaultPaymentMethod: e.target.value })}
                className="ledger-input"
                style={{ cursor: 'pointer' }}
              >
                {PAYMENT_METHODS.map(pm => (
                  <option key={pm.id} value={pm.id}>{pm.label}</option>
                ))}
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)', cursor: 'pointer', gap: 12, minHeight: 44 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Show confirmation after adding an expense</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Displays a brief toast alert when an entry is saved</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.expenseConfirmation ?? true}
              onChange={e => updatePreferences({ expenseConfirmation: e.target.checked })}
              style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </label>
        </section>

        {/* 4. Notifications, Reminders & Sound */}
        <section id="set-notifications" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div className="label-caps">Notifications &amp; Reminders</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                Permission status:{' '}
                <strong
                  style={{
                    color:
                      notifPermission === 'granted'
                        ? 'var(--success)'
                        : notifPermission === 'denied'
                          ? 'var(--danger)'
                          : 'var(--accent)',
                  }}
                >
                  {notifPermission === 'granted'
                    ? 'Allowed'
                    : notifPermission === 'denied'
                      ? 'Blocked in browser'
                      : notifPermission === 'unsupported'
                        ? 'Not supported'
                        : 'Not requested'}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {notifPermission !== 'granted' && (
                <button type="button" onClick={requestNotifications} className="btn btn-primary btn-compact">
                  <Bell size={14} />
                  <span>{notifPermission === 'denied' ? 'Permission Help' : 'Enable Browser Notifications'}</span>
                </button>
              )}
              <button type="button" onClick={sendTestNotification} className="btn btn-secondary btn-compact">
                <Bell size={14} />
                <span>Test Notification</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Master Notifications Toggle */}
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Enable In-App Notifications</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Master switch for Notification Center alerts and reminders
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.notificationsEnabled ?? true}
                onChange={e => updatePreferences({ notificationsEnabled: e.target.checked })}
                style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
            </label>

            {/* Browser Push Toggle (active when permission granted) */}
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Browser &amp; PWA Alerts</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Show desktop/device notifications when reminders trigger
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifPermission === 'granted' && (preferences.browserNotificationsEnabled ?? true)}
                onChange={e => {
                  if (e.target.checked && notifPermission !== 'granted') {
                    requestNotifications();
                  } else {
                    updatePreferences({ browserNotificationsEnabled: e.target.checked });
                  }
                }}
                style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
            </label>

            {/* Task & Deadline Reminders */}
            <div style={{ paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Task &amp; Deadline Reminders</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Alerts for tasks due today, tomorrow, and upcoming assignments</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifTaskReminders ?? true}
                  onChange={e => updatePreferences({ notifTaskReminders: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              {preferences.notifTaskReminders && (
                <div className="modal-two-col" style={{ paddingLeft: 2 }}>
                  <div>
                    <label htmlFor="pref-reminder-timing" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Reminder Timing
                    </label>
                    <select
                      id="pref-reminder-timing"
                      value={preferences.reminderTiming || '1_day_before'}
                      onChange={e => updatePreferences({ reminderTiming: e.target.value })}
                      className="ledger-input"
                      style={{ cursor: 'pointer' }}
                    >
                      <option value="same_day">On due date only</option>
                      <option value="1_day_before">1 day before + due date</option>
                      <option value="3_days_before">3 days before + due date</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 10, minHeight: 42, padding: '0 12px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)' }}>
                      <span style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>Include overdue tasks</span>
                      <input
                        type="checkbox"
                        checked={preferences.notifOverdueTasks ?? true}
                        onChange={e => updatePreferences({ notifOverdueTasks: e.target.checked })}
                        style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Calendar Event Reminders</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Notify for scheduled calendar tasks and events due soon</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifCalendarReminders ?? true}
                  onChange={e => updatePreferences({ notifCalendarReminders: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Evening Expense Check-in</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Gentle evening reminder if no expenses were logged today</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifExpenseReminders ?? true}
                  onChange={e => updatePreferences({ notifExpenseReminders: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>
            </div>

            {/* Budget Threshold Alerts */}
            <div style={{ paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Budget Threshold Alerts</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Trigger once per budget period when spending crosses chosen limits</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.notifBudgetLimit ?? true}
                  onChange={e => updatePreferences({ notifBudgetLimit: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              {preferences.notifBudgetLimit && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[50, 75, 90, 100].map(pct => {
                      const thresholds = preferences.budgetAlertThresholds || { 50: false, 75: true, 90: true, 100: true };
                      const enabled = Boolean(thresholds[pct]);
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            updatePreferences({
                              budgetAlertThresholds: { ...thresholds, [pct]: !enabled },
                            })
                          }
                          aria-pressed={enabled}
                          className={`ledger-chip${enabled ? ' active' : ''}`}
                          style={{ minHeight: 40, padding: '0 13px' }}
                        >
                          {enabled && <Check size={13} strokeWidth={2.5} />}
                          <span className="tnum">{pct}% used</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={resetCurrentMonthBudgetAlerts}
                    className="btn btn-secondary btn-compact"
                    title="Allow crossed thresholds to alert again this month"
                  >
                    <RotateCcw size={13} />
                    <span>Reset alert cycle</span>
                  </button>
                </div>
              )}
            </div>

            {/* Smart Reminder Sound Controls */}
            <div style={{ paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    {preferences.soundEnabled ? <Volume2 size={15} color="var(--accent)" /> : <VolumeX size={15} color="var(--muted)" />}
                    <span>Reminder Sound</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Play a subtle chime for new deadline and budget reminders</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.soundEnabled ?? false}
                  onChange={e => updatePreferences({ soundEnabled: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                }}
              >
                <div style={{ flex: 1, minWidth: 180, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label htmlFor="pref-sound-vol" className="label-caps" style={{ flexShrink: 0 }}>
                    Volume
                  </label>
                  <input
                    id="pref-sound-vol"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={Math.round((preferences.soundVolume ?? 0.5) * 100)}
                    onChange={e => updatePreferences({ soundVolume: Number(e.target.value) / 100 })}
                    style={{ flex: 1, accentColor: 'var(--accent)', cursor: 'pointer', minHeight: 32 }}
                  />
                  <span className="tnum" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)', minWidth: 36, textAlign: 'right' }}>
                    {Math.round((preferences.soundVolume ?? 0.5) * 100)}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => previewReminderSound(preferences.soundVolume ?? 0.5)}
                  className="btn btn-secondary btn-compact"
                >
                  <Volume2 size={14} />
                  <span>Preview sound</span>
                </button>
              </div>
            </div>

            {/* Quiet Hours & Toast Duration */}
            <div style={{ paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12, minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Quiet Hours</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Mute reminder sounds and browser popups during selected hours</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.quietHoursEnabled ?? false}
                  onChange={e => updatePreferences({ quietHoursEnabled: e.target.checked })}
                  style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
              </label>

              {preferences.quietHoursEnabled && (
                <div className="modal-two-col">
                  <div>
                    <label htmlFor="pref-quiet-start" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Quiet Start</label>
                    <input
                      id="pref-quiet-start"
                      type="time"
                      value={preferences.quietHoursStart || '22:00'}
                      onChange={e => updatePreferences({ quietHoursStart: e.target.value })}
                      className="ledger-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="pref-quiet-end" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Quiet End</label>
                    <input
                      id="pref-quiet-end"
                      type="time"
                      value={preferences.quietHoursEnd || '07:00'}
                      onChange={e => updatePreferences({ quietHoursEnd: e.target.value })}
                      className="ledger-input"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="pref-toast-duration" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Toast Auto-Dismiss Duration
                </label>
                <select
                  id="pref-toast-duration"
                  value={preferences.toastDuration ?? 3500}
                  onChange={e => updatePreferences({ toastDuration: Number(e.target.value) })}
                  className="ledger-input"
                  style={{ cursor: 'pointer', maxWidth: 240 }}
                >
                  <option value={2500}>Fast (2.5 seconds)</option>
                  <option value={3500}>Balanced (3.5 seconds)</option>
                  <option value={5000}>Extended (5 seconds)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Install CampusFlow App (hidden once installed) */}
        {!isPWAInstalled && (
          <section className="ledger-card" aria-label="Install CampusFlow app">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                <div className="label-caps" style={{ marginBottom: 4 }}>App Installation</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Install CampusFlow on this device</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                  {canInstallNatively
                    ? 'Ready for one-click installation with standalone window and offline shell.'
                    : 'View step-by-step installation instructions for your browser or home screen.'}
                </div>
              </div>
              <button type="button" onClick={openInstallExperience} className="btn btn-primary btn-compact">
                <Smartphone size={14} />
                <span>Install App</span>
              </button>
            </div>
          </section>
        )}

        {/* 5. Data Management & Reports */}
        <section id="set-data" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 4 }}>Data Management &amp; Reports</div>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 14px' }}>
            Download a monthly PDF statement or export/restore a complete JSON backup.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <button type="button" onClick={() => setIsReportModalOpen(true)} className="btn btn-secondary">
              <FileText size={15} color="var(--accent)" />
              <span>Monthly PDF Report</span>
            </button>
            <button type="button" onClick={exportDataAsJSON} className="btn btn-secondary">
              <Download size={15} />
              <span>Export Backup (JSON)</span>
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn btn-secondary">
              <Upload size={15} />
              <span>Import Backup</span>
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleJSONFileChange} style={{ display: 'none' }} />
          </div>

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--danger)' }}>Clear Application Data</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Reset expenses, tasks, and budgets stored for this account</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteConfirmationText('');
                setIsClearModalOpen(true);
              }}
              className="btn btn-danger btn-compact"
            >
              Clear Data
            </button>
          </div>
        </section>

        {/* 6. Account & Security */}
        <section id="set-security" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 14 }}>Account &amp; Security</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>{displayName}</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emailVal}</div>
              </div>
              <button type="button" onClick={handleSendPasswordReset} disabled={isSendingReset || resetSent} className="btn btn-secondary btn-compact">
                {resetSent ? 'Reset Link Sent' : isSendingReset ? 'Sending...' : 'Reset Password'}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--line)', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Sign Out</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Log out of your CampusFlow session</div>
              </div>
              <button type="button" onClick={logout} className="btn btn-danger btn-compact">
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--line)', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--danger)' }}>Delete Account</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Permanently remove your authentication account and ledger data</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteAccountText('');
                  setDeleteAccountError('');
                  setIsDeleteAccountModalOpen(true);
                }}
                className="btn btn-danger btn-compact"
              >
                Delete Account
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Section Nav in Right Context Rail */}
      <ContextRail title="Settings sections">
        <div className="ledger-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="label-caps" style={{ marginBottom: 6 }}>Sections</div>
          {SECTIONS.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="row-hover"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: 'none',
                background: 'transparent',
                color: 'var(--ink)',
                fontSize: 13.5,
                fontWeight: 500,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </ContextRail>

      {/* Clear All Data Confirmation Modal */}
      {isClearModalOpen && (
        <Portal>
          <div className="portal-backdrop modal-backdrop" onClick={() => setIsClearModalOpen(false)} role="dialog" aria-modal="true" aria-labelledby="clear-modal-title">
            <div ref={clearModalRef} tabIndex={-1} className="modal-dialog compact" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} color="var(--danger)" />
                  <h3 id="clear-modal-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
                    Clear All Data?
                  </h3>
                </div>
                <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn-icon" aria-label="Close">
                  <X size={18} />
                </button>
              </div>
              <div className="modal-form-scroll">
                <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: 0 }}>
                  This permanently removes your local expenses, tasks, budgets, and custom categories on this device.
                </p>
                <div>
                  <label htmlFor="confirm-clear-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Type DELETE to confirm
                  </label>
                  <input
                    id="confirm-clear-input"
                    type="text"
                    value={deleteConfirmationText}
                    onChange={e => setDeleteConfirmationText(e.target.value)}
                    placeholder="DELETE"
                    className="ledger-input"
                    autoFocus
                  />
                </div>
              </div>
              <div className="modal-form-footer">
                <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn btn-secondary">Cancel</button>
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

      {/* Delete Account Confirmation Modal */}
      {isDeleteAccountModalOpen && (
        <Portal>
          <div className="portal-backdrop modal-backdrop" onClick={() => setIsDeleteAccountModalOpen(false)} role="dialog" aria-modal="true" aria-labelledby="delete-acct-title">
            <div ref={deleteAccountModalRef} tabIndex={-1} className="modal-dialog compact" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertTriangle size={18} color="var(--danger)" />
                  <h3 id="delete-acct-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--danger)', margin: 0 }}>
                    Delete Account?
                  </h3>
                </div>
                <button type="button" onClick={() => setIsDeleteAccountModalOpen(false)} className="btn-icon" aria-label="Close">
                  <X size={18} />
                </button>
              </div>
              <div className="modal-form-scroll">
                <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: 0 }}>
                  This permanently deletes your Firebase authentication account and removes all associated data.
                </p>
                {deleteAccountError && (
                  <div style={{ padding: '8px 12px', borderRadius: 'var(--radius-control)', background: 'var(--danger-soft)', border: '1px solid var(--danger)', fontSize: 12.5, color: 'var(--danger)' }}>
                    {deleteAccountError}
                  </div>
                )}
                <div>
                  <label htmlFor="confirm-acct-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Type DELETE MY ACCOUNT to confirm
                  </label>
                  <input
                    id="confirm-acct-input"
                    type="text"
                    value={deleteAccountText}
                    onChange={e => setDeleteAccountText(e.target.value)}
                    placeholder="DELETE MY ACCOUNT"
                    className="ledger-input"
                    autoFocus
                  />
                </div>
              </div>
              <div className="modal-form-footer">
                <button type="button" onClick={() => setIsDeleteAccountModalOpen(false)} className="btn btn-secondary">Cancel</button>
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
    </>
  );
};
