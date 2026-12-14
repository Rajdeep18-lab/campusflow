import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Reusable Right Context Rail (300px on >= 1280px, collapsible section on 640px-1279px)
 */
export const ContextRail = ({ title = 'In the margin', desktopOnly = false, collapsibleOnly = false, children }) => {
  const [tabletExpanded, setTabletExpanded] = useState(false);

  return (
    <>
      {/* Desktop (>= 1280px) */}
      {!collapsibleOnly && (
        <aside className="ledger-context-rail" aria-label={title}>
          {children}
        </aside>
      )}

      {/* Tablet / Compact Laptop (640px - 1279px): collapsible section */}
      {!desktopOnly && (
        <div className="ledger-context-collapsible hidden sm:block xl:hidden">
        <button
          type="button"
          onClick={() => setTabletExpanded(prev => !prev)}
          aria-expanded={tabletExpanded}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderRadius: 'var(--radius-control)',
            border: '1px solid var(--line)',
            background: 'var(--surface)',
            color: 'var(--ink)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            minHeight: 44,
          }}
        >
          <span className="label-caps" style={{ color: 'var(--ink)' }}>{title}</span>
          {tabletExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {tabletExpanded && (
          <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            {children}
          </div>
        )}
        </div>
      )}
    </>
  );
};
