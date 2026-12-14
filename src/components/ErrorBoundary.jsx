import React from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandStack } from './brand/BrandLogo';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[CampusFlow] App crashed:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#14130F',
          color: '#F1EBDD',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          fontFamily: 'var(--font-ui, Inter, system-ui, sans-serif)',
        }}
      >
        <BrandStack markSize={44} wordmarkSize="1.5rem" theme="dark" align="center" />

        <h2
          style={{
            fontFamily: 'var(--font-display, Georgia, serif)',
            fontSize: '1.375rem',
            fontWeight: 600,
            color: '#F1EBDD',
            marginTop: 22,
            marginBottom: 8,
          }}
        >
          Something slipped off the ledger
        </h2>
        <p
          style={{
            fontSize: '0.875rem',
            color: '#A59E8E',
            lineHeight: 1.6,
            marginBottom: 24,
            maxWidth: 340,
          }}
        >
          Your entries remain safe on this device. Reload to reopen your notebook.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 22px',
            borderRadius: 12,
            background: '#E8A24A',
            color: '#14130F',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <RefreshCw size={15} />
          <span>Reload CampusFlow</span>
        </button>

        <p style={{ fontSize: '0.75rem', color: '#6E685B', marginTop: 16 }}>
          {this.state.error?.message || 'Unexpected runtime error'}
        </p>
      </div>
    );
  }
}
