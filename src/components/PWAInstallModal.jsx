import React, { useRef } from 'react';
import { X, Download, Share, MoreVertical, Smartphone, Monitor, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { BrandMark } from './brand/BrandLogo';

export const PWAInstallModal = () => {
  const {
    isInstallModalOpen,
    setIsInstallModalOpen,
    canInstallNatively,
    triggerInstallPrompt,
    isPWAInstalled,
    theme,
  } = useApp();

  const dialogRef = useRef(null);
  const handleClose = () => setIsInstallModalOpen(false);
  useFocusTrap(dialogRef, isInstallModalOpen, handleClose);

  if (!isInstallModalOpen || isPWAInstalled) return null;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  const steps = isIOS
    ? [
        { icon: Share, title: 'Tap Share in Safari', desc: 'Tap the Share button in the Safari toolbar at the bottom or top of your screen.' },
        { icon: Smartphone, title: 'Select "Add to Home Screen"', desc: 'Scroll down the share sheet and tap Add to Home Screen.' },
        { icon: Check, title: 'Tap Add', desc: 'CampusFlow opens full-screen from your home screen with offline ledger access.' },
      ]
    : isAndroid
      ? [
          { icon: MoreVertical, title: 'Open browser menu', desc: 'Tap the three-dot menu in the top-right corner of Chrome or Edge.' },
          { icon: Smartphone, title: 'Tap "Install app" or "Add to Home screen"', desc: 'Confirm the installation prompt when it appears.' },
          { icon: Check, title: 'Launch from Home Screen', desc: 'CampusFlow runs standalone without browser bars and caches the app shell offline.' },
        ]
      : [
          { icon: Monitor, title: 'Click the Install icon in the address bar', desc: 'Look for the install icon on the right side of the Chrome or Edge address bar.' },
          { icon: Download, title: 'Or open Browser Menu -> Install CampusFlow', desc: 'In Chrome/Edge menu, select Cast, save, and share -> Install page as app.' },
          { icon: Check, title: 'Open like a desktop app', desc: 'CampusFlow launches in its own clean window with offline support.' },
        ];

  const handleNativeInstall = async () => {
    const outcome = await triggerInstallPrompt();
    if (outcome === 'accepted') {
      handleClose();
    }
  };

  return (
    <Portal>
      <div
        className="portal-backdrop modal-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="modal-dialog compact"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: '#1D1B16',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BrandMark size={22} theme="dark" />
              </div>
              <div style={{ minWidth: 0 }}>
                <h2 id="pwa-install-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
                  Install CampusFlow
                </h2>
                <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 0' }}>
                  Standalone app with offline ledger access
                </p>
              </div>
            </div>
            <button type="button" onClick={handleClose} className="btn-icon" aria-label="Close install dialog">
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="modal-form-scroll">
            {canInstallNatively ? (
              <div
                className="margin-rule-left"
                style={{
                  padding: '10px 14px',
                  background: 'var(--bg)',
                  borderRadius: '0 10px 10px 0',
                  fontSize: 13,
                  color: 'var(--ink)',
                  lineHeight: 1.5,
                }}
              >
                Your browser supports one-click installation. Install CampusFlow to launch it from your home screen or dock without browser chrome.
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                  {isIOS
                    ? 'On iPhone and iPad, install CampusFlow directly from Safari:'
                    : 'Your current browser did not expose the automatic prompt. You can still install CampusFlow manually:'}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {steps.map((step, idx) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.title}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-control)',
                          background: 'var(--bg)',
                          border: '1px solid var(--line)',
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={15} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
                            {idx + 1}. {step.title}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, lineHeight: 1.45 }}>
                            {step.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <BrandMark size={14} theme={theme} />
              <span>All your expenses, tasks, and theme preferences remain synced.</span>
            </div>
          </div>

          <div className="modal-form-footer">
            <button type="button" onClick={handleClose} className="btn btn-secondary">
              Close
            </button>
            {canInstallNatively && (
              <button type="button" onClick={handleNativeInstall} className="btn btn-primary">
                <Download size={15} />
                <span>Install CampusFlow</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
