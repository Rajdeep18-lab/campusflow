import React from 'react';

/**
 * Concept B — "Rising Rules" Brand Identity
 * Three rounded horizontal bars stepping up and to the right; the top bar is amber.
 */
export const BrandMark = ({ size = 24, theme = 'auto', className = '', style = {} }) => {
  const inkColor =
    theme === 'light'
      ? '#1D1B16'
      : theme === 'dark'
        ? '#F1EBDD'
        : 'var(--ink)';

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
      <rect x="6" y="42" width="30" height="10" rx="5" fill={inkColor} />
      <rect x="17" y="27" width="30" height="10" rx="5" fill={inkColor} />
      <rect x="28" y="12" width="30" height="10" rx="5" fill="#E8A24A" />
    </svg>
  );
};

/**
 * Horizontal lockup: Mark at 1.0em height + 14px gap + lowercase "campusflow" wordmark
 */
export const BrandLockup = ({
  fontSize = '1.125rem',
  theme = 'auto',
  className = '',
  style = {},
}) => {
  const textColor =
    theme === 'light'
      ? '#1D1B16'
      : theme === 'dark'
        ? '#F1EBDD'
        : 'var(--ink)';

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        fontSize,
        fontFamily: 'var(--font-ui)',
        fontWeight: 600,
        letterSpacing: '-0.03em',
        color: textColor,
        lineHeight: 1,
        userSelect: 'none',
        ...style,
      }}
    >
      <BrandMark size="1em" theme={theme} />
      <span>campusflow</span>
    </span>
  );
};

/**
 * Stacked vertical lockup for Login / Signup hero panels, Splash, and Empty/404 states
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
      ? '#1D1B16'
      : theme === 'dark'
        ? '#F1EBDD'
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
          fontFamily: 'var(--font-ui)',
          fontSize: wordmarkSize,
          fontWeight: 600,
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
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: '0.9375rem',
            color: theme === 'dark' ? '#A59E8E' : 'var(--muted)',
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
  <div
    style={{
      width: 32,
      height: 32,
      borderRadius: 10,
      background: theme === 'dark' ? '#14130F' : '#1D1B16',
      border: '1px solid var(--line)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <BrandMark size={20} theme="dark" />
  </div>
);
