import React from 'react';
import { Search, Sun, Moon, Plus, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

const PAGE_TITLES = {
  dashboard: 'Overview',
  expenses: 'Expenses',
  todos: 'Tasks',
  calendar: 'Calendar',
  analytics: 'Analytics',
  profile: 'Profile',
  settings: 'Settings',
};

export const Navbar = () => {
  const {
    profile,
    theme,
    toggleTheme,
    setIsGlobalSearchOpen,
    setIsBudgetModalOpen,
    openAddExpenseModal,
    activePage,
    setActivePage,
    setIsMobileMoreOpen,
  } = useApp();

  const { currentUser } = useAuth();
  const isDark = theme === 'dark';
  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const pageTitle = PAGE_TITLES[activePage] || 'Overview';

  return (
    <>
      {/* Desktop & Tablet Command Bar (>= 640px) */}
      <header className="ledger-topbar">
        <button
          type="button"
          onClick={() => setIsGlobalSearchOpen(true)}
          aria-label="Open command palette (Ctrl+K)"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            height: 38,
            width: '100%',
            maxWidth: 360,
            padding: '0 12px',
            borderRadius: 'var(--radius-control)',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            color: 'var(--muted)',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          <Search size={15} strokeWidth={1.8} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Search, or type a command
          </span>
          <kbd
            style={{
              fontSize: 11,
              fontFamily: 'var(--font-ui)',
              padding: '2px 6px',
              borderRadius: 6,
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--line)',
              color: 'var(--muted)',
              flexShrink: 0,
            }}
          >
            Ctrl K
          </kbd>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-icon"
            aria-label={isDark ? 'Switch to Paper (light) theme' : 'Switch to Ink (dark) theme'}
            title={isDark ? 'Paper theme' : 'Ink theme'}
            style={{ border: '1px solid var(--line)', backgroundColor: 'var(--surface)' }}
          >
            {isDark ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
          </button>

          <button
            type="button"
            onClick={() => setIsBudgetModalOpen(true)}
            className="btn btn-secondary"
          >
            <SlidersHorizontal size={14} strokeWidth={1.8} />
            <span>Set budget</span>
          </button>

          <button
            type="button"
            onClick={() => openAddExpenseModal()}
            className="btn btn-primary"
          >
            <Plus size={15} strokeWidth={2.2} />
            <span>Add expense</span>
          </button>
        </div>
      </header>

      {/* Mobile Top Bar (< 640px): Page Title + Theme + Search + Avatar */}
      <header className="mobile-topbar">
        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: 'var(--ink)',
          }}
        >
          {pageTitle}
        </h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => setIsGlobalSearchOpen(true)}
            className="btn-icon"
            aria-label="Open command palette"
          >
            <Search size={18} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn-icon"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsMobileMoreOpen(false);
              setActivePage('profile');
            }}
            aria-label="Open profile"
            style={{
              width: 44,
              height: 44,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: 'var(--surface)',
                border: activePage === 'profile' ? '2px solid var(--accent)' : '1px solid var(--line)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--ink)',
                overflow: 'hidden',
              }}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                initial
              )}
            </span>
          </button>
        </div>
      </header>
    </>
  );
};
