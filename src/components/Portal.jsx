import { createPortal } from 'react-dom';

/**
 * Renders overlays (modals, drawers, dropdowns, command palette, toasts)
 * directly under document.body so fixed positioning is never clipped by transformed parents.
 */
export const Portal = ({ children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};
