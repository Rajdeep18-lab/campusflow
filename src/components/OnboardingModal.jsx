import React, { useState, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandStack } from './brand/BrandLogo';
import { Portal } from './ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const OnboardingModal = () => {
  const { profile, completeOnboarding, theme } = useApp();
  const [name, setName] = useState('');
  const dialogRef = useRef(null);

  const isOpen = !profile?.isOnboarded;
  useFocusTrap(dialogRef, isOpen, () => {});

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) completeOnboarding(name.trim());
  };

  return (
    <Portal>
      <div className="portal-backdrop modal-backdrop" role="dialog" aria-modal="true" aria-label="Welcome to CampusFlow">
        <div ref={dialogRef} tabIndex={-1} className="modal-dialog compact" onClick={e => e.stopPropagation()}>
          <div className="sheet-handle" />
          <div style={{ padding: '24px 22px' }}>
            <BrandStack
              markSize={42}
              wordmarkSize="1.375rem"
              theme={theme}
              align="flex-start"
              subtitle="Your personal student ledger."
            />

            <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.55, margin: '18px 0 18px' }}>
              What name should appear at the top of your notebook?
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label htmlFor="onboarding-name" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Your Name
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Rajdeep"
                  className="ledger-input"
                  autoFocus
                  maxLength={40}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={!name.trim()} style={{ width: '100%' }}>
                <span>Open ledger</span>
                <ArrowRight size={15} />
              </button>
            </form>

            <p style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 14, marginBottom: 0 }}>
              Saved on this device and scoped to your account.
            </p>
          </div>
        </div>
      </div>
    </Portal>
  );
};
