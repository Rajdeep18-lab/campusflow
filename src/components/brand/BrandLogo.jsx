import React from 'react';

/**
 * Midnight Aurora Brand Identity
 * Modern geometric "Flow Crest" mark: two ascending streams converging toward a milestone node
 * in CampusFlow's sky-cyan (#0284C7 / #38BDF8) and indigo (#6366F1 / #818CF8) palette.
 */
export const BrandMark = ({ size = 24, theme = 'auto', className = '', style = {} }) => {
  const isLight = theme === 'light';
  const isDark = theme === 'dark';
  const primary = isLight ? '#0284C7' : isDark ? '#38BDF8' : 'var(--accent)';
  const secondary = isLight ? '#6366F1' : isDark ? '#818CF8' : 'var(--accent-2)';
  const tileBg = isLight ? '#EDF3FA' : isDark ? '#162338' : 'var(--surface)';
  const tileBorder = isLight ? '#E2E8F0' : isDark ? '#293B55' : 'var(--line)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'block', flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="58" height="58" rx="16" fill={tileBg} stroke={tileBorder} strokeWidth="2.5" />
      <path
        d="M16 42 C16 28, 25 20, 40 19"
        stroke={primary}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M24 46 C30 36, 37 32, 48 31"
        stroke={secondary}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle cx="46" cy="19" r="4.5" fill={primary} />
    </svg>
  );
};

/**
 * Horizontal lockup: Mark at 1.15em height + 12px gap + "campusflow" wordmark
 */
export const BrandLockup = ({
  fontSize = '1.125rem',
  theme = 'auto',
  className = '',
  style = {},
}) => {
  const textColor =
    theme === 'light'
      ? '#172033'
      : theme === 'dark'
        ? '#F1F5F9'
        : 'var(--ink)';

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        fontSize,
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        letterSpacing: '-0.03em',
        color: textColor,
        lineHeight: 1,
        userSelect: 'none',
        ...style,
      }}
    >
      <BrandMark size="1.15em" theme={theme} />
      <span>campusflow</span>
    </span>
  );
};

/**
 * Stacked vertical lockup for Login / Signup hero panels, Splash, and Loading states
 */
export const BrandStack = ({
  markSize = 52,
  wordmarkSize = '1.75rem',
  theme = 'dark',
  subtitle = null,
  align = 'flex-start',
  style = {},
}) => {
  const textColor =
    theme === 'light'
      ? '#172033'
      : theme === 'dark'
        ? '#F1F5F9'
        : 'var(--ink)';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: align,
        gap: 12,
        userSelect: 'none',
        ...style,
      }}
    >
      <BrandMark size={markSize} theme={theme} />
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: wordmarkSize,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          color: textColor,
          lineHeight: 1,
        }}
      >
        campusflow
      </div>
      {subtitle && (
        <div
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: '0.9375rem',
            color: theme === 'dark' ? '#A7B6CC' : 'var(--muted)',
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};

/**
 * Collapsed-sidebar icon rail brand tile (32px)
 */
export const RailBrandMark = ({ theme = 'auto' }) => (
  <BrandMark size={32} theme={theme} />
);
