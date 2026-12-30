import React, { useEffect, useRef, useState } from 'react';
import { Search, Plus, SlidersHorizontal, Sun, Moon, Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../brand/BrandLogo';

const PAGE_TITLES = {
  dashboard: 'Overview',
  expenses: 'Expenses',
  todos: 'Tasks',
  calendar: 'Calendar',
  analytics: 'Overview',
  profile: 'Profile',
  settings: 'Settings',
};

export const CommandBar = () => {
  const {
    activePage,
    setActivePage,
    setIsGlobalSearchOpen,
    setIsBudgetModalOpen,
    openAddExpenseModal,
    unreadNotificationsCount,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    profile,
    theme,
    toggleTheme,
  } = useApp();
  const { currentUser } = useAuth();

  const pageTitle = PAGE_TITLES[activePage] || 'Overview';
  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '');
  const prevUnreadRef = useRef(unreadNotificationsCount);
  const [bellAnimating, setBellAnimating] = useState(false);

  useEffect(() => {
    if (unreadNotificationsCount > prevUnreadRef.current) {
      setBellAnimating(true);
      const t = setTimeout(() => setBellAnimating(false), 600);
      prevUnreadRef.current = unreadNotificationsCount;
      return () => clearTimeout(t);
    }
    prevUnreadRef.current = unreadNotificationsCount;
    return undefined;
  }, [unreadNotificationsCount]);

  return (
    <header className="ledger-topbar">
      {/* Mobile Left: Brand Mark + Page Title (< 640px) */}
      <div className="flex sm:hidden items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setActivePage('dashboard')}
          aria-label="CampusFlow Overview"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            minWidth: 32,
            minHeight: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <BrandMark size={22} />
        </button>
        <span
          className="font-display"
          style={{
            fontSize: 18,
            fontWeight: 600,
            color: 'var(--ink)',
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {pageTitle}
        </span>
      </div>

      {/* Desktop/Tablet Left: Command Palette Trigger (>= 640px) */}
      <button
        type="button"
        onClick={() => setIsGlobalSearchOpen(true)}
        aria-label="Search, or type a command"
        className="hidden sm:flex items-center gap-2.5"
        style={{
          height: 38,
          width: '100%',
          maxWidth: 380,
          padding: '0 12px',
          borderRadius: 'var(--radius-control)',
          border: '1px solid var(--line)',
          background: 'var(--surface)',
          color: 'var(--muted)',
          fontSize: 13,
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'border-color 150ms ease',
        }}
      >
        <Search size={15} strokeWidth={1.75} style={{ flexShrink: 0 }} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          Search, or type a command
        </span>
        <kbd
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '2px 7px',
            borderRadius: 6,
            background: 'var(--surface-2)',
            border: '1px solid var(--line)',
            color: 'var(--muted)',
            fontFamily: 'var(--font-ui)',
            flexShrink: 0,
          }}
        >
          {isMac ? 'Cmd K' : 'Ctrl K'}
        </kbd>
      </button>

      {/* Right Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        {/* Mobile Search Icon (< 640px) */}
        <button
          type="button"
          onClick={() => setIsGlobalSearchOpen(true)}
          className="btn-icon flex sm:hidden"
          aria-label="Open command palette and search"
        >
          <Search size={18} strokeWidth={1.75} />
        </button>

        {/* Notification Bell */}
        <button
          type="button"
          onClick={() => setIsNotificationCenterOpen(prev => !prev)}
          className={`btn-icon${bellAnimating ? ' bell-arrive' : ''}`}
          aria-label={
            unreadNotificationsCount > 0
              ? `Notifications (${unreadNotificationsCount} unread)`
              : 'Open notifications'
          }
          aria-expanded={isNotificationCenterOpen}
          title="Notifications"
          style={{
            position: 'relative',
            border: '1px solid var(--line)',
            background: isNotificationCenterOpen ? 'var(--accent-soft)' : 'var(--surface)',
            color: isNotificationCenterOpen ? 'var(--accent)' : 'var(--ink)',
          }}
        >
          <Bell size={16} strokeWidth={1.8} />
          {unreadNotificationsCount > 0 && (
            <span
              className="tnum"
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                minWidth: 16,
                height: 16,
                padding: '0 4px',
                borderRadius: 9999,
                background: 'var(--accent)',
                color: 'var(--on-accent)',
                fontSize: 10,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
                border: '1.5px solid var(--surface)',
              }}
            >
              {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="btn-icon"
          aria-label={theme === 'dark' ? 'Switch to Paper light theme' : 'Switch to Ink dark theme'}
          title={theme === 'dark' ? 'Switch to Paper light theme' : 'Switch to Ink dark theme'}
          style={{ border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)' }}
        >
          {theme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
        </button>

        {/* Desktop/Tablet: Set budget + Add expense */}
        <button
          type="button"
          onClick={() => setIsBudgetModalOpen(true)}
          className="btn btn-secondary hidden sm:inline-flex"
          style={{ minHeight: 38, padding: '0 14px' }}
        >
          <SlidersHorizontal size={14} strokeWidth={1.75} />
          <span>Set budget</span>
        </button>

        <button
          type="button"
          onClick={() => openAddExpenseModal()}
          className="btn btn-primary hidden sm:inline-flex"
          style={{ minHeight: 38, padding: '0 14px' }}
        >
          <Plus size={15} strokeWidth={2.2} />
          <span>Add expense</span>
        </button>

        {/* Mobile Avatar (< 640px) */}
        <button
          type="button"
          onClick={() => setActivePage('profile')}
          className="flex sm:hidden items-center justify-center"
          aria-label="Open profile"
          style={{
            minWidth: 44,
            minHeight: 44,
            padding: 4,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              border: activePage === 'profile' ? '2px solid var(--accent)' : '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 600,
              overflow: 'hidden',
            }}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initial
            )}
          </div>
        </button>
      </div>
    </header>
  );
};
