import React from 'react';

/**
 * Concept B: "Rising Rules" Brand Mark
 * Three rounded bars stepping up and to the right; the top bar is amber.
 * Light background: bars #1D1B16, top bar #E8A24A.
 * Dark background: bars #F1EBDD, top bar #E8A24A.
 */
export const BrandMark = ({ size = 28, theme = 'light', tile = false, className = '', style = {} }) => {
  const isDarkSurface = theme === 'dark' || tile;
  const barColor = isDarkSurface ? '#F1EBDD' : '#1D1B16';
  const amber = '#E8A24A';

  if (tile) {
    return (
      <span
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.24),
          background: '#1D1B16',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          ...style,
        }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(size * 0.64)}
          height={Math.round(size * 0.64)}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="6" y="42" width="30" height="10" rx="5" fill={barColor} />
          <rect x="17" y="27" width="30" height="10" rx="5" fill={barColor} />
          <rect x="28" y="12" width="30" height="10" rx="5" fill={amber} />
        </svg>
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ flexShrink: 0, display: 'block', ...style }}
      aria-hidden="true"
    >
      <rect x="6" y="42" width="30" height="10" rx="5" fill={barColor} />
      <rect x="17" y="27" width="30" height="10" rx="5" fill={barColor} />
      <rect x="28" y="12" width="30" height="10" rx="5" fill={amber} />
    </svg>
  );
};

/**
 * Horizontal Brand Lockup: mark at 1.0em height + 14px gap + lowercase "campusflow" wordmark
 */
export const BrandLockup = ({ fontSize = 18, theme = 'light', className = '', style = {} }) => {
  const inkColor = theme === 'dark' ? '#F1EBDD' : '#1D1B16';
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        fontFamily: 'var(--font-ui)',
        fontSize,
        fontWeight: 600,
        letterSpacing: '-0.03em',
        lineHeight: 1,
        color: inkColor,
        userSelect: 'none',
        ...style,
      }}
    >
      <BrandMark size={fontSize} theme={theme} />
      <span>campusflow</span>
    </span>
  );
};

/**
 * Stacked Brand Variant for Login / Signup / Splash Panels
 */
export const BrandStack = ({ markSize = 48, wordSize = 26, theme = 'dark', className = '', style = {} }) => {
  const inkColor = theme === 'dark' ? '#F1EBDD' : '#1D1B16';
  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 14,
        userSelect: 'none',
        ...style,
      }}
    >
      <BrandMark size={markSize} theme={theme} />
      <span
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: wordSize,
          fontWeight: 600,
          letterSpacing: '-0.03em',
          lineHeight: 1,
          color: inkColor,
        }}
      >
        campusflow
      </span>
    </div>
  );
};

/**
 * Collapsed Icon Rail Brand Mark (32px)
 */
export const BrandRailMark = ({ theme = 'light', size = 32 }) => (
  <BrandMark size={size} theme={theme} />
);
