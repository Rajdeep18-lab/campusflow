import React from 'react';
import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  CheckSquare,
  CalendarDays,
  User,
  Settings,
  Pin,
  PinOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { RailBrandMark } from '../brand/BrandLogo';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview',  icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'expenses',  label: 'Expenses',  icon: Receipt },
  { id: 'todos',     label: 'Tasks',     icon: CheckSquare },
  { id: 'calendar',  label: 'Calendar',  icon: CalendarDays },
  { id: 'profile',   label: 'Profile',   icon: User },
  { id: 'settings',  label: 'Settings',  icon: Settings },
];

export const NavRail = () => {
  const { activePage, setActivePage, profile, theme, railPinned, toggleRailPinned } = useApp();
  const { currentUser } = useAuth();

  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;

  return (
    <>
      <div className={`ledger-rail-spacer${railPinned ? ' pinned' : ''}`} aria-hidden="true" />
      <aside
        className={`ledger-rail${railPinned ? ' pinned' : ''}`}
        aria-label="Primary navigation"
      >
        {/* Top Brand + Pin Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 6px 18px',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            aria-label="CampusFlow Overview"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: 'var(--ink)',
              minWidth: 0,
              minHeight: 36,
            }}
          >
            <RailBrandMark theme={theme} />
            <span
              className="ledger-rail-label"
              style={{
                fontFamily: 'var(--font-ui)',
                fontWeight: 600,
                fontSize: 16,
                letterSpacing: '-0.03em',
                color: 'var(--ink)',
              }}
            >
              campusflow
            </span>
          </button>

          <button
            type="button"
            onClick={toggleRailPinned}
            className="btn-icon ledger-rail-label"
            aria-label={railPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
            title={railPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
            style={{ width: 28, height: 28, minWidth: 28, minHeight: 28, flexShrink: 0 }}
          >
            {railPinned ? <PinOff size={14} /> : <Pin size={14} />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActivePage(id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
                className="rail-item"
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 42,
                  padding: '0 10px',
                  borderRadius: 'var(--radius-control)',
                  border: isActive ? '1px solid var(--accent-soft)' : '1px solid transparent',
                  background: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--accent)' : 'var(--muted)',
                  fontSize: 13.5,
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'background-color 150ms ease, color 150ms ease',
                }}
              >
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.1 : 1.75}
                  style={{ flexShrink: 0, marginLeft: 3 }}
                />
                <span className="ledger-rail-label">{label}</span>
                <span className="rail-tooltip" role="tooltip">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom User Profile Trigger */}
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginTop: 8 }}>
          <button
            type="button"
            onClick={() => setActivePage('profile')}
            aria-label={`Profile: ${displayName}`}
            className="rail-item row-hover"
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: '100%',
              minHeight: 44,
              padding: '4px 6px',
              borderRadius: 'var(--radius-control)',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              textAlign: 'left',
              color: 'var(--ink)',
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12.5,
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
            <div className="ledger-rail-label" style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                View profile
              </div>
            </div>
            <span className="rail-tooltip" role="tooltip">{displayName} · Profile</span>
          </button>
        </div>
      </aside>
    </>
  );
};
