import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Receipt,
  CheckSquare,
  CalendarDays,
  BarChart3,
  User,
  Settings,
  Pin,
  PinOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from './Brand';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'todos', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const RAIL_PIN_KEY = 'campusflow_rail_pinned';

export const Sidebar = () => {
  const { activePage, setActivePage, profile, theme } = useApp();
  const { currentUser } = useAuth();

  const [isPinned, setIsPinned] = useState(() => {
    try {
      return localStorage.getItem(RAIL_PIN_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(RAIL_PIN_KEY, isPinned ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [isPinned]);

  const isExpanded = isPinned || isHovered;
  const displayName =
    profile?.name ||
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Student');
  const initial = (displayName.charAt(0) || 'S').toUpperCase();
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;

  return (
    <>
      <div className={`ledger-rail-spacer${isPinned ? ' pinned' : ''}`} aria-hidden="true" />
      <aside
        className={`ledger-rail${isExpanded ? ' expanded' : ''}`}
        aria-label="Primary navigation"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Top Brand + Pin Control */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: 44,
            padding: '0 6px',
            marginBottom: 14,
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            aria-label="CampusFlow Overview"
            title="campusflow"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: 'var(--ink)',
              minHeight: 40,
            }}
          >
            <BrandMark size={30} theme={theme} />
            {isExpanded && (
              <span
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: 17,
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  color: 'var(--ink)',
                }}
              >
                campusflow
              </span>
            )}
          </button>

          {isExpanded && (
            <button
              type="button"
              onClick={() => setIsPinned((prev) => !prev)}
              className="btn-icon"
              aria-label={isPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              title={isPinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              style={{ width: 30, height: 30, minWidth: 30, minHeight: 30 }}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActivePage(id)}
                className={`rail-nav-btn${isActive ? ' active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
                title={!isExpanded ? label : undefined}
              >
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.1 : 1.75}
                  style={{ flexShrink: 0, color: isActive ? 'var(--accent)' : 'currentColor' }}
                />
                {isExpanded && <span>{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile Row */}
        <div
          style={{
            borderTop: '1px solid var(--line-subtle)',
            paddingTop: 12,
            marginTop: 'auto',
          }}
        >
          <button
            type="button"
            onClick={() => setActivePage('profile')}
            className={`rail-nav-btn${activePage === 'profile' ? ' active' : ''}`}
            aria-label={`Account profile: ${displayName}`}
            title={!isExpanded ? `${displayName} (Profile)` : undefined}
            style={{ padding: '0 7px' }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--ink)',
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
            {isExpanded && (
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
