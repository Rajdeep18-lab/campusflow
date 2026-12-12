import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { BrandMark } from './Brand';
import { Portal } from './Portal';

export const PWAInstallBanner = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [show, setShow] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('pwa-install-dismissed') === 'true') return;

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    };

    const onInstalled = () => setShow(false);

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', onInstalled);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShow(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setShow(false);
    setInstalling(false);
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  if (!show) return null;

  return (
    <Portal>
      <div
        role="region"
        aria-label="Install CampusFlow app"
        style={{
          position: 'fixed',
          bottom: 76,
          left: 16,
          zIndex: 'var(--z-rail)',
          maxWidth: 360,
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius-card)',
          boxShadow: 'var(--shadow-overlay)',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <BrandMark size={34} tile />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
            Install CampusFlow
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            Offline ledger &amp; instant access
          </div>
        </div>

        <button type="button" onClick={handleInstall} disabled={installing} className="btn btn-primary" style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}>
          <Download size={13} />
          <span>{installing ? 'Installing...' : 'Install'}</span>
        </button>

        <button type="button" onClick={handleDismiss} className="btn-icon" aria-label="Dismiss install prompt" style={{ width: 30, height: 30, minWidth: 30, minHeight: 30 }}>
          <X size={15} />
        </button>
      </div>
    </Portal>
  );
};
