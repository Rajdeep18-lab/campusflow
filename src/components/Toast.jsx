import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';

const ICON_MAP = {
  success: { Icon: CheckCircle2, color: 'var(--success)' },
  danger:  { Icon: AlertCircle,  color: 'var(--danger)' },
  info:    { Icon: Info,         color: 'var(--accent)' },
};

const ToastItem = ({ toast, onDismiss }) => {
  const duration = toast.duration || 3500;
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(duration);
  const startedAtRef = useRef(Date.now());

  useEffect(() => {
    if (paused) return undefined;
    startedAtRef.current = Date.now();
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, Math.max(250, remainingRef.current));

    return () => {
      clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current));
    };
  }, [paused, toast.id, onDismiss]);

  const type = toast.type || 'success';
  const { Icon, color } = ICON_MAP[type] || ICON_MAP.success;

  return (
    <div
      className="ledger-toast"
      role="alert"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{ borderLeft: `3px solid ${color}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <Icon size={16} color={color} strokeWidth={2} style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4, wordBreak: 'break-word' }}>
          {toast.message}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--muted)',
          cursor: 'pointer',
          padding: 2,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
};

export const Toast = () => {
  const { toasts, dismissToast } = useApp();
  if (!Array.isArray(toasts) || toasts.length === 0) return null;

  return (
    <Portal>
      <div className="toast-portal-wrap">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </Portal>
  );
};
