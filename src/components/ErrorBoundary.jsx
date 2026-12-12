import React from 'react';
import { RefreshCw } from 'lucide-react';
import { BrandMark } from './Brand';

/**
 * ErrorBoundary — catches runtime errors and renders a calm Ledger & Margin recovery screen.
 */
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
          backgroundColor: 'var(--bg, #14130F)',
          color: 'var(--ink, #F1EBDD)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          fontFamily: 'var(--font-ui, system-ui, sans-serif)',
        }}
      >
        <div style={{ marginBottom: 18 }}>
          <BrandMark size={44} theme="dark" tile />
        </div>

        <h2
          style={{
            fontFamily: 'var(--font-display, Georgia, serif)',
            fontSize: 22,
            fontWeight: 600,
            color: 'var(--ink, #F1EBDD)',
            margin: '0 0 8px',
            letterSpacing: '-0.02em',
          }}
        >
          Something interrupted the ledger
        </h2>
        <p
          style={{
            fontSize: 14,
            color: 'var(--muted, #A59E8E)',
            lineHeight: 1.55,
            margin: '0 0 22px',
            maxWidth: 340,
          }}
        >
          Your saved entries remain safe on this device. Reload to resume.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 42,
            padding: '0 18px',
            borderRadius: 12,
            backgroundColor: 'var(--accent, #E8A24A)',
            color: 'var(--on-accent, #14130F)',
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <RefreshCw size={15} />
          <span>Reload CampusFlow</span>
        </button>

        {this.state.error?.message && (
          <p style={{ fontSize: 12, color: 'var(--muted, #A59E8E)', marginTop: 16 }}>
            {this.state.error.message}
          </p>
        )}
      </div>
    );
  }
}
