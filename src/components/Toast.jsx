import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './Portal';

const ICON_MAP = {
  success: { Icon: CheckCircle2, color: 'var(--success)' },
  danger: { Icon: AlertCircle, color: 'var(--danger)' },
  info: { Icon: Info, color: 'var(--accent)' },
};

export const Toast = () => {
  const { toastMessage, dismissToast } = useApp();
  if (!toastMessage) return null;

  const type = toastMessage.type || 'success';
  const { Icon, color } = ICON_MAP[type] || ICON_MAP.success;

  return (
    <Portal>
      <div className="toast-portal-wrap">
        <button
          type="button"
          className="toast-pill"
          role="alert"
          aria-live="polite"
          onClick={dismissToast}
          title="Click to dismiss"
          style={{ borderLeft: `3px solid ${color}` }}
        >
          <Icon size={16} color={color} strokeWidth={2.1} style={{ flexShrink: 0 }} />
          <span>{toastMessage.message}</span>
        </button>
      </div>
    </Portal>
  );
};
