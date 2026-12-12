import React, { useRef } from 'react';
import {
  CheckSquare,
  BarChart3,
  User,
  Settings,
  LogOut,
  X,
  ChevronRight,
  Sun,
  Moon,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from './Portal';

export const MobileMoreDrawer = () => {
  const {
    activePage,
    setActivePage,
    isMobileMoreOpen,
    setIsMobileMoreOpen,
    setIsBudgetModalOpen,
    profile,
    theme,
    toggleTheme,
  } = useApp();

  const { currentUser, logout } = useAuth();
  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);

  useDialogA11y({
    isOpen: isMobileMoreOpen,
    onClose: () => setIsMobileMoreOpen(false),
    containerRef: sheetRef,
    initialFocusRef: closeBtnRef,
  });

  if (!isMobileMoreOpen) return null;

  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const email = currentUser?.email || 'local@campusflow.app';
  const isDark = theme === 'dark';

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

  const MENU_SECTIONS = [
    { id: 'todos', title: 'Tasks', description: 'Assignments, deadlines & checklists', icon: CheckSquare },
    { id: 'analytics', title: 'Analytics', description: 'Daily pace, categories & PDF report', icon: BarChart3 },
    { id: 'profile', title: 'Profile & Account', description: 'Personal details, avatar & security', icon: User },
    { id: 'settings', title: 'Settings & Backups', description: 'Theme, currency, defaults & JSON backup', icon: Settings },
  ];

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        onClick={() => setIsMobileMoreOpen(false)}
        role="dialog"
        aria-modal="true"
        aria-label="More navigation menu"
      >
        <div
          ref={sheetRef}
          tabIndex={-1}
          className="ledger-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sheet-grab-handle" />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              borderBottom: '1px solid var(--line)',
            }}
          >
            <span className="font-display" style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
              Ledger Sections
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setIsMobileMoreOpen(false)}
              className="btn-icon"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          <div style={{ overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Profile Summary Button */}
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: 'var(--radius-control)',
                backgroundColor: 'var(--surface-2)',
                border: '1px solid var(--line)',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
              }}
            >
              <span
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--on-accent)',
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
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayName}
                </span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {email}
                </span>
              </span>
              <ChevronRight size={16} color="var(--muted)" />
            </button>

            {/* Navigation Links */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {MENU_SECTIONS.map(({ id, title, description, icon: Icon }) => {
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
                      borderRadius: 'var(--radius-control)',
                      border: `1px solid ${isActive ? 'var(--accent)' : 'var(--line)'}`,
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg)',
                      color: 'var(--ink)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                  >
                    <Icon size={18} style={{ color: isActive ? 'var(--accent)' : 'var(--muted)', flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{title}</span>
                      <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)' }}>{description}</span>
                    </span>
                    <ChevronRight size={16} color="var(--muted)" />
                  </button>
                );
              })}
            </div>

            {/* Quick Budget + Theme */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  setIsBudgetModalOpen(true);
                }}
                className="btn btn-secondary"
              >
                <SlidersHorizontal size={14} />
                <span>Set budget</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="btn btn-secondary"
              >
                {isDark ? <Sun size={14} /> : <Moon size={14} />}
                <span>{isDark ? 'Paper' : 'Ink'}</span>
              </button>
            </div>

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
