import React, { useState, useEffect } from 'react';
import { RefreshCw, WifiOff, Wifi } from 'lucide-react';
import { Portal } from './ui/Portal';

export const PWAUpdater = () => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [registration, setRegistration] = useState(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const notifyUpdate = (reg) => {
      setNeedRefresh(true);
      setRegistration(reg);
      window.dispatchEvent(new Event('campusflow-sw-update'));
    };

    const handleSWUpdate = (reg) => {
      if (reg.waiting) {
        notifyUpdate(reg);
      }
      reg.addEventListener('updatefound', () => {
        const newSW = reg.installing;
        if (!newSW) return;
        newSW.addEventListener('statechange', () => {
          if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
            notifyUpdate(reg);
          }
        });
      });
    };

    navigator.serviceWorker.getRegistration().then(reg => {
      if (reg) handleSWUpdate(reg);
    }).catch(() => { /* ignore */ });
  }, []);

  const handleUpdate = () => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  if (!needRefresh) return null;

  return (
    <Portal>
      <div
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 64px)',
          left: '50%',
          transform: 'translateX(-50%)',
          maxWidth: 'calc(100vw - 28px)',
          zIndex: 'var(--z-toast)',
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius-control)',
          boxShadow: 'var(--shadow-floating)',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
          A new version of CampusFlow is ready
        </span>
        <button type="button" onClick={handleUpdate} className="btn btn-primary btn-compact">
          <RefreshCw size={12} />
          <span>Update</span>
        </button>
      </div>
    </Portal>
  );
};

export const PWAOfflineIndicator = () => {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      setTimeout(() => setShowReconnected(false), 3000);
    };
    const goOffline = () => {
      setIsOnline(false);
      setShowReconnected(false);
    };
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isOnline && !showReconnected) return null;

  return (
    <Portal>
      <div
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 64px)',
          left: '50%',
          transform: 'translateX(-50%)',
          maxWidth: 'calc(100vw - 28px)',
          zIndex: 'var(--z-toast)',
          background: isOnline ? 'var(--success)' : 'var(--danger)',
          color: isOnline ? 'var(--on-success)' : 'var(--on-danger)',
          borderRadius: 9999,
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
        <span>{isOnline ? 'Back online' : 'Offline — local ledger active'}</span>
      </div>
    </Portal>
  );
};
