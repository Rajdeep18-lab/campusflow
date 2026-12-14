import React, { useRef } from 'react';
import { Bell, X, Check, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const NotificationPermissionModal = () => {
  const {
    isNotifPermissionModalOpen,
    setIsNotifPermissionModalOpen,
    notifPermission,
    confirmAndRequestNotifications,
  } = useApp();

  const dialogRef = useRef(null);
  const handleClose = () => setIsNotifPermissionModalOpen(false);
  useFocusTrap(dialogRef, isNotifPermissionModalOpen, handleClose);

  if (!isNotifPermissionModalOpen) return null;

  const isDenied = notifPermission === 'denied';
  const isUnsupported = notifPermission === 'unsupported';

  return (
    <Portal>
      <div
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-perm-title"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog compact"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: isDenied ? 'var(--danger-soft)' : 'var(--accent-soft)',
                  color: isDenied ? 'var(--danger)' : 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {isDenied ? <ShieldAlert size={17} /> : <Bell size={17} />}
              </div>
              <h2 id="notif-perm-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
                {isDenied ? 'Notifications Blocked' : isUnsupported ? 'Notifications Unavailable' : 'Enable Ledger Reminders'}
              </h2>
            </div>

            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close notification permission dialog">
              <X size={18} />
            </button>
          </div>

          <div className="modal-form-scroll">
            {isDenied ? (
              <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55 }}>
                Browser notifications are currently blocked for this site. CampusFlow respects your choice and will not prompt again.
                <div
                  className="margin-rule-left"
                  style={{
                    marginTop: 12,
                    padding: '10px 12px',
                    background: 'var(--bg)',
                    borderRadius: '0 10px 10px 0',
                    color: 'var(--ink)',
                    fontSize: 13,
                  }}
                >
                  To turn them back on later, open your browser&apos;s site lock/permissions icon in the address bar and set <strong>Notifications</strong> to <strong>Allow</strong>.
                </div>
              </div>
            ) : isUnsupported ? (
              <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55, margin: 0 }}>
                This browser does not support Web Notifications. You can still view all task deadlines and budget alerts inside CampusFlow&apos;s in-app Notification Center.
              </p>
            ) : (
              <>
                <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55, margin: 0 }}>
                  Allow CampusFlow to send calm, timely reminders on this device for:
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    'Tasks due today, tomorrow, or overdue deadlines',
                    'Monthly budget threshold warnings (e.g. 75%, 90%, 100%)',
                    'One-tap jump straight to the relevant ledger page',
                  ].map(item => (
                    <div
                      key={item}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-control)',
                        background: 'var(--bg)',
                        border: '1px solid var(--line)',
                        fontSize: 13,
                        color: 'var(--ink)',
                      }}
                    >
                      <Check size={14} color="var(--accent)" strokeWidth={2.4} style={{ flexShrink: 0 }} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="modal-form-footer">
            <button type="button" onClick={handleClose} className="btn btn-secondary">
              {isDenied || isUnsupported ? 'Close' : 'Not now'}
            </button>
            {!isDenied && !isUnsupported && (
              <button
                type="button"
                onClick={confirmAndRequestNotifications}
                className="btn btn-primary"
              >
                <Bell size={14} />
                <span>Allow notifications</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
