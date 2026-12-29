import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  X,
  Check,
  CheckCheck,
  Trash2,
  Clock,
  AlertTriangle,
  Wallet,
  CalendarClock,
  Sparkles,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

const CATEGORY_META = {
  task_overdue: { icon: AlertTriangle, color: 'var(--danger)', label: 'Overdue' },
  task_upcoming: { icon: CalendarClock, color: 'var(--accent)', label: 'Deadline' },
  task_created: { icon: Clock, color: 'var(--accent)', label: 'Task' },
  task_completed: { icon: Check, color: 'var(--success)', label: 'Completed' },
  budget_warning: { icon: Wallet, color: 'var(--warning)', label: 'Budget' },
  budget_exhausted: { icon: AlertTriangle, color: 'var(--danger)', label: 'Limit' },
  expense_added: { icon: Wallet, color: 'var(--success)', label: 'Expense' },
  expense_reminder: { icon: Clock, color: 'var(--color-info)', label: 'Ledger' },
  calendar_event: { icon: CalendarClock, color: 'var(--accent)', label: 'Calendar' },
  app_update: { icon: Sparkles, color: 'var(--success)', label: 'Update' },
};

const formatRelativeTime = (isoStr, formatDate) => {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const datePart = isoStr.substring(0, 10);
  const timePart = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${formatDate ? formatDate(datePart) : datePart} · ${timePart}`;
};

export const NotificationCenter = () => {
  const {
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    setActivePage,
    formatDate,
    notifPermission,
    requestNotifications,
    preferences,
  } = useApp();

  const [tab, setTab] = useState('all'); // 'all' | 'unread'
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef(null);

  const handleClose = () => setIsNotificationCenterOpen(false);
  useFocusTrap(panelRef, isNotificationCenterOpen, handleClose);

  useEffect(() => {
    if (!isNotificationCenterOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isNotificationCenterOpen]);

  if (!isNotificationCenterOpen) return null;

  const visibleList = tab === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications;

  const unreadList = visibleList.filter(n => !n.read);
  const readList = visibleList.filter(n => n.read);

  const handleNotificationClick = (item) => {
    if (!item.read) {
      markNotificationRead(item.id);
    }
    if (item.targetPage) {
      setActivePage(item.targetPage);
    }
    handleClose();
  };

  const renderItem = (item) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.task_upcoming;
    const Icon = meta.icon;

    return (
      <div
        key={item.id}
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: 6,
          padding: '10px 12px',
          borderRadius: 'var(--radius-control)',
          border: `1px solid ${item.read ? 'var(--line-subtle)' : 'var(--line)'}`,
          background: item.read ? 'var(--bg)' : 'var(--surface-2)',
          transition: 'background-color 150ms ease, border-color 150ms ease',
        }}
      >
        <button
          type="button"
          onClick={() => handleNotificationClick(item)}
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 11,
            background: 'transparent',
            border: 'none',
            padding: 0,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              color: meta.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: 1,
            }}
          >
            <Icon size={15} strokeWidth={2} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: item.read ? 500 : 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.title}
              </span>
              {!item.read && (
                <span
                  aria-label="Unread"
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    flexShrink: 0,
                  }}
                />
              )}
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '3px 0 6px', lineHeight: 1.45, wordBreak: 'break-word' }}>
              {item.message}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--muted)' }}>
              <span style={{ fontWeight: 600, color: meta.color }}>{meta.label}</span>
              <span>·</span>
              <span className="tnum">{formatRelativeTime(item.createdAt, formatDate)}</span>
            </div>
          </div>
        </button>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, alignSelf: 'center', flexShrink: 0 }}>
          {!item.read && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                markNotificationRead(item.id);
              }}
              className="btn-icon"
              aria-label={`Mark "${item.title}" as read`}
              title="Mark as read"
            >
              <Check size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              deleteNotification(item.id);
            }}
            className="btn-icon"
            aria-label={`Delete "${item.title}"`}
            title="Delete notification"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <Portal>
      <div
        className="portal-backdrop drawer-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="Notification Center"
      >
        <div
          ref={panelRef}
          tabIndex={-1}
          className="drawer-panel"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderBottom: '1px solid var(--line)',
              flexShrink: 0,
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <Bell size={18} color="var(--accent)" />
              <span className="font-display" style={{ fontSize: 18, fontWeight: 500, color: 'var(--ink)' }}>
                Notifications
              </span>
              {unreadNotificationsCount > 0 && (
                <span
                  className="tnum"
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 9999,
                    background: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  {unreadNotificationsCount} unread
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setActivePage('settings');
                }}
                className="btn-icon"
                aria-label="Notification settings"
                title="Notification settings"
              >
                <Settings size={16} />
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="btn-icon"
                aria-label="Close notifications"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Filter & Bulk Actions Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 18px',
              borderBottom: '1px solid var(--line-subtle)',
              background: 'var(--bg)',
              flexShrink: 0,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setTab('all')}
                className={`ledger-chip${tab === 'all' ? ' active' : ''}`}
                style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('unread')}
                className={`ledger-chip${tab === 'unread' ? ' active' : ''}`}
                style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}
              >
                Unread ({unreadNotificationsCount})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="btn btn-secondary btn-compact"
                  style={{ gap: 5 }}
                >
                  <CheckCheck size={14} />
                  <span>Mark all read</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(v => !v)}
                  className="btn-icon"
                  aria-label="Clear all notifications"
                  title="Clear all notifications"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>

          {confirmClear && notifications.length > 0 && (
            <div
              style={{
                padding: '10px 18px',
                borderBottom: '1px solid var(--danger-border)',
                background: 'var(--danger-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--danger)' }}>
                Clear all {notifications.length} notifications?
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" onClick={() => setConfirmClear(false)} className="btn btn-secondary btn-compact">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllNotifications();
                    setConfirmClear(false);
                  }}
                  className="btn btn-primary btn-compact"
                  style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}
                >
                  Clear All
                </button>
              </div>
            </div>
          )}

          {/* Browser Permission Prompt Banner (non-intrusive, only if default & not dismissed) */}
          {notifPermission === 'default' && preferences?.browserNotificationsEnabled !== false && (
            <div
              style={{
                padding: '10px 18px',
                borderBottom: '1px solid var(--line)',
                background: 'var(--accent-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 500, lineHeight: 1.35 }}>
                Get device alerts for due dates &amp; budget limits.
              </span>
              <button
                type="button"
                onClick={requestNotifications}
                className="btn btn-primary btn-compact"
                style={{ flexShrink: 0 }}
              >
                Enable
              </button>
            </div>
          )}

          {/* Notifications List */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {visibleList.length === 0 ? (
              <div style={{ padding: '42px 16px', textAlign: 'center' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'var(--bg)',
                    border: '1px solid var(--line)',
                    color: 'var(--muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Bell size={20} />
                </div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 500, color: 'var(--ink)' }}>
                  {tab === 'unread' ? 'No unread reminders' : 'All caught up'}
                </div>
                <p className="font-display" style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--muted)', margin: '6px 0 0' }}>
                  {tab === 'unread'
                    ? 'Every ledger reminder has been reviewed.'
                    : 'Upcoming deadlines, overdue tasks, and budget alerts will appear here.'}
                </p>
              </div>
            ) : (
              <>
                {unreadList.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="label-caps" style={{ paddingLeft: 2 }}>Unread</div>
                    {unreadList.map(renderItem)}
                  </div>
                )}
                {readList.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="label-caps" style={{ paddingLeft: 2 }}>Earlier</div>
                    {readList.map(renderItem)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
