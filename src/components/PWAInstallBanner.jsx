import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { BrandMark } from './brand/BrandLogo';

export const PWAInstallBanner = () => {
  const { canInstallNatively, isPWAInstalled, triggerInstallPrompt } = useApp();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem('pwa-install-dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    setInstalling(true);
    try {
      const outcome = await triggerInstallPrompt();
      if (outcome === 'accepted') {
        setDismissed(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem('pwa-install-dismissed', 'true');
    } catch { /* ignore */ }
  };

  if (isPWAInstalled || !canInstallNatively || dismissed) return null;

  return (
    <Portal>
      <div
        style={{
          position: 'fixed',
          bottom: 'calc(90px + env(safe-area-inset-bottom, 0px))',
          left: 14,
          right: 14,
          maxWidth: 440,
          margin: '0 auto',
          zIndex: 'var(--z-toast)',
          borderRadius: 'var(--radius-card)',
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          boxShadow: 'var(--shadow-floating)',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: '#1D1B16',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <BrandMark size={22} theme="dark" />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
            Install CampusFlow
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            Add to home screen for offline access
          </div>
        </div>

        <button type="button" onClick={handleInstall} disabled={installing} className="btn btn-primary btn-compact">
          <Download size={13} />
          <span>{installing ? 'Installing...' : 'Install'}</span>
        </button>

        <button type="button" onClick={handleDismiss} className="btn-icon" aria-label="Dismiss install banner">
          <X size={16} />
        </button>
      </div>
    </Portal>
  );
};
