import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';

const ICON_MAP = {
  success: { Icon: CheckCircle2, color: 'var(--success)' },
  danger:  { Icon: AlertCircle,  color: 'var(--danger)' },
  info:    { Icon: Info,         color: 'var(--accent)' },
};

export const Toast = () => {
  const { toastMessage } = useApp();
  if (!toastMessage) return null;

  const type = toastMessage.type || 'success';
  const config = ICON_MAP[type] || ICON_MAP.success;
  const { Icon, color } = config;

  return (
    <Portal>
      <div className="toast-portal-wrap">
        <div
          className="ledger-toast"
          role="alert"
          aria-live="polite"
          style={{ borderLeft: `3px solid ${color}` }}
        >
          <Icon size={16} color={color} strokeWidth={2} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)', lineHeight: 1.4 }}>
            {toastMessage.message}
          </span>
        </div>
      </div>
    </Portal>
  );
};
