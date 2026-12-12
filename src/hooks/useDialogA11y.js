import { useEffect, useRef } from 'react';

let openDialogCount = 0;
let previousBodyOverflow = '';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const getFocusableElements = (container) => {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
};

/**
 * Provides Escape-to-close, focus trapping, focus restoration on close,
 * and reference-counted body scroll locking for modals and drawers.
 */
export const useDialogA11y = ({
  isOpen,
  onClose,
  containerRef,
  initialFocusRef,
  lockScroll = true,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (lockScroll) {
      if (openDialogCount === 0) {
        previousBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }
      openDialogCount += 1;
    }

    const focusTimer = window.setTimeout(() => {
      const container = containerRef?.current;
      if (!container) return;

      if (initialFocusRef?.current instanceof HTMLElement) {
        initialFocusRef.current.focus();
        return;
      }

      if (!container.contains(document.activeElement)) {
        const focusable = getFocusableElements(container);
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          container.focus();
        }
      }
    }, 20);

    const handleKeyDown = (e) => {
      const container = containerRef?.current;
      if (!container) return;

      if (e.key === 'Escape') {
        if (typeof onCloseRef.current === 'function') {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusable = getFocusableElements(container);
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !container.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);

      if (lockScroll) {
        openDialogCount = Math.max(0, openDialogCount - 1);
        if (openDialogCount === 0) {
          document.body.style.overflow = previousBodyOverflow || '';
        }
      }

      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        window.requestAnimationFrame(() => prev.focus());
      }
    };
  }, [isOpen, containerRef, initialFocusRef, lockScroll]);
};
