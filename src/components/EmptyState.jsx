import React from 'react';
import { Plus } from 'lucide-react';
import { BrandMark } from './brand/BrandLogo';

export const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '36px 20px',
      }}
    >
      <BrandMark size={28} style={{ marginBottom: 14 }} />
      {title && (
        <h3
          className="font-display"
          style={{
            fontSize: '1.125rem',
            fontWeight: 500,
            color: 'var(--ink)',
            margin: '0 0 6px',
            letterSpacing: '-0.015em',
          }}
        >
          {title}
        </h3>
      )}
      {description && (
        <p
          className="font-display"
          style={{
            fontSize: '0.9375rem',
            fontStyle: 'italic',
            color: 'var(--muted)',
            maxWidth: 360,
            lineHeight: 1.5,
            margin: actionLabel ? '0 0 18px' : 0,
          }}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn btn-primary">
          <Plus size={15} strokeWidth={2.2} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};
