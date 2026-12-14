import { useState, useEffect } from 'react';

export const useCountUp = (target, duration = 220) => {
  const numTarget = Number(target) || 0;
  const [display, setDisplay] = useState(numTarget);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || duration <= 0) {
      setDisplay(numTarget);
      return;
    }

    let rafId = null;
    const startVal = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (numTarget - startVal) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(numTarget);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [numTarget, duration]);

  return display;
};
