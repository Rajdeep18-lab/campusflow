import React, { useEffect, useRef } from 'react';
import {
  BarChart3,
  CheckSquare,
  User,
  Settings,
  SlidersHorizontal,
  LogOut,
  X,
  ChevronRight,
  Sun,
  Moon,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const MobileMoreDrawer = () => {
  const {
    activePage,
    setActivePage,
    isMobileMoreOpen,
    setIsMobileMoreOpen,
    setIsBudgetModalOpen,
    isPWAInstalled,
    openInstallExperience,
    profile,
    theme,
    toggleTheme,
    pendingTasksCount,
  } = useApp();

  const { currentUser, logout } = useAuth();
  const sheetRef = useRef(null);

  const handleClose = () => setIsMobileMoreOpen(false);
  useFocusTrap(sheetRef, isMobileMoreOpen, handleClose);

  useEffect(() => {
    if (!isMobileMoreOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMoreOpen]);

  if (!isMobileMoreOpen) return null;

  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const email = currentUser?.email || 'student@campus.edu';

  const navigateTo = (pageId) => {
    setActivePage(pageId);
    setIsMobileMoreOpen(false);
  };

  const handleLogout = async () => {
    setIsMobileMoreOpen(false);
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const MENU_ITEMS = [
    { id: 'analytics', title: 'Analytics & Insights', desc: 'Charts, category breakdown, spending trends', icon: BarChart3 },
    { id: 'todos',     title: 'Tasks & Deadlines',    desc: `${pendingTasksCount} pending tasks`, icon: CheckSquare },
    { id: 'profile',   title: 'Profile & Account',    desc: 'Avatar, name, auth provider, password', icon: User },
    { id: 'settings',  title: 'Settings',             desc: 'Theme, currency, defaults, JSON backup', icon: Settings },
  ];

  return (
    <Portal>
      <div
        className="portal-backdrop drawer-backdrop"
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label="More navigation menu"
      >
        <div
          ref={sheetRef}
          tabIndex={-1}
          className="drawer-panel"
          onClick={e => e.stopPropagation()}
        >
          <div className="sheet-handle" />

          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              borderBottom: '1px solid var(--line)',
              flexShrink: 0,
            }}
          >
            <span className="font-display" style={{ fontSize: 17, fontWeight: 600, color: 'var(--ink)' }}>
              In this notebook
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="btn-icon"
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Profile Shortcut Card */}
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                textAlign: 'left',
                cursor: 'pointer',
                width: '100%',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 600,
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initial
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayName}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {email}
                </div>
              </div>
              <ChevronRight size={16} color="var(--muted)" />
            </button>

            {/* Navigation List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {MENU_ITEMS.map(({ id, title, desc, icon: Icon }) => {
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigateTo(id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      minHeight: 54,
                      borderRadius: 'var(--radius-control)',
                      border: `1px solid ${isActive ? 'var(--accent)' : 'var(--line)'}`,
                      background: isActive ? 'var(--accent-soft)' : 'var(--surface)',
                      color: 'var(--ink)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: isActive ? 'var(--accent)' : 'var(--bg)',
                        color: isActive ? 'var(--on-accent)' : 'var(--accent)',
                        border: '1px solid var(--line)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} strokeWidth={1.9} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {desc}
                      </div>
                    </div>
                    <ChevronRight size={16} color="var(--muted)" />
                  </button>
                );
              })}
            </div>

            {/* Quick Budget & Theme Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  setIsBudgetModalOpen(true);
                }}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <SlidersHorizontal size={14} />
                <span>Set budget</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                <span>{theme === 'dark' ? 'Paper mode' : 'Ink mode'}</span>
              </button>
            </div>

            {/* Install App (hidden once installed) */}
            {!isPWAInstalled && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  openInstallExperience();
                }}
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                <Download size={15} />
                <span>Install CampusFlow App</span>
              </button>
            )}

            {/* Sign Out */}
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-danger"
              style={{ width: '100%' }}
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
