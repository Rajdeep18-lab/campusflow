import { useEffect, useState } from 'react';

/**
 * Smoothly animates a numeric readout on mount / change (150-240ms),
 * respecting prefers-reduced-motion.
 */
export const useCountUp = (targetValue, duration = 220) => {
  const numericTarget = Number(targetValue) || 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplayValue(numericTarget);
      return;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reducedMotion || duration <= 0) {
      setDisplayValue(numericTarget);
      return;
    }

    const startValue = displayValue;
    if (startValue === numericTarget) return;

    let rafId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (numericTarget - startValue) * eased;
      setDisplayValue(progress >= 1 ? numericTarget : Math.round(current));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
    // Intentionally only animate when target changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericTarget, duration]);

  return displayValue;
};
