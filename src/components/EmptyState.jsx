import React from 'react';
import { Plus } from 'lucide-react';
import { BrandMark } from './Brand';

export const EmptyState = ({
  sentence,
  actionLabel,
  onAction,
  theme = 'light',
}) => {
  return (
    <div
      className="ledger-card animate-fade-in"
      style={{
        padding: '36px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <BrandMark size={28} theme={theme} />
      <p
        className="font-display"
        style={{
          margin: 0,
          fontSize: 17,
          fontWeight: 500,
          color: 'var(--ink)',
          maxWidth: 420,
          lineHeight: 1.45,
        }}
      >
        {sentence}
      </p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn btn-primary">
          <Plus size={15} strokeWidth={2.2} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};
