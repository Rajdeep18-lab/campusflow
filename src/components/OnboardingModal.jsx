import React, { useState, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { BrandStack } from './Brand';
import { Portal } from './Portal';

export const OnboardingModal = () => {
  const { profile, completeOnboarding, theme } = useApp();
  const [name, setName] = useState('');
  const modalRef = useRef(null);
  const inputRef = useRef(null);

  const isOpen = !profile?.isOnboarded;

  useDialogA11y({
    isOpen,
    onClose: null,
    containerRef: modalRef,
    initialFocusRef: inputRef,
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) completeOnboarding(name.trim());
  };

  return (
    <Portal>
      <div
        className="overlay-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="ledger-modal compact"
          style={{ padding: '28px 24px' }}
        >
          <div className="sheet-grab-handle" />
          <div style={{ marginBottom: 18 }}>
            <BrandStack markSize={34} wordSize={18} theme={theme} />
          </div>

          <h2
            id="onboarding-title"
            className="font-display"
            style={{
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--ink)',
              margin: '0 0 6px',
            }}
          >
            Welcome to your ledger
          </h2>
          <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 20px' }}>
            What name should appear on your daily greeting and PDF statements?
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label htmlFor="onboarding-name-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                Your Name
              </label>
              <input
                id="onboarding-name-input"
                ref={inputRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajdeep"
                className="ledger-input"
                maxLength={40}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!name.trim()}
              style={{ width: '100%' }}
            >
              <span>Get started</span>
              <ArrowRight size={15} />
            </button>
          </form>

          <p style={{ fontSize: 12, color: 'var(--muted)', margin: '14px 0 0' }}>
            Saved on this device and synced with your account.
          </p>
        </div>
      </div>
    </Portal>
  );
};
