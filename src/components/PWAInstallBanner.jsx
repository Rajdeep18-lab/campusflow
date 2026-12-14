import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Portal } from './ui/Portal';
import { BrandMark } from './brand/BrandLogo';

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

    window.addEventListener('beforeinstallprompt', handler);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShow(false);
    }

    const onInstalled = () => setShow(false);
    window.addEventListener('appinstalled', onInstalled);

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

        <button type="button" onClick={handleInstall} disabled={installing} className="btn btn-primary" style={{ minHeight: 36, padding: '0 12px', fontSize: 12.5 }}>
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
