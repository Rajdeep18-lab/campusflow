import React, { useState, useRef } from 'react';
import {
  Key,
  LogOut,
  Camera,
  X,
  ArrowLeft,
  Settings,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ContextRail } from '../components/shell/ContextRail';
import { Portal } from '../components/ui/Portal';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const ProfileView = () => {
  const { profile, updateProfile, showToast, setActivePage, isPWAInstalled, openInstallExperience } = useApp();
  const {
    currentUser,
    logout,
    resetPassword,
    updateUserPassword,
  } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.name || currentUser?.displayName || '');
  const [isSaving, setIsSaving] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [passwordSent, setPasswordSent] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const fileInputRef = useRef(null);
  const passwordModalRef = useRef(null);

  useFocusTrap(passwordModalRef, showPasswordModal, () => setShowPasswordModal(false));

  const email = currentUser?.email || 'student@campus.edu';
  const displayName = profile?.name || currentUser?.displayName || email.split('@')[0];
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const initial = (displayName.charAt(0) || 'S').toUpperCase();

  const providerId = currentUser?.providerData?.[0]?.providerId || 'password';
  const isGoogle = providerId.includes('google');
  const providerLabel = isGoogle ? 'Google Account' : 'Email & Password';

  const creationTime = currentUser?.metadata?.creationTime;
  const memberSince = creationTime
    ? new Date(creationTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Active Account';

  const isEmailVerified = currentUser?.emailVerified;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    try {
      setIsSaving(true);
      await updateProfile({ name: nameInput.trim() });
      setIsEditing(false);
      showToast('Profile name updated!', 'success');
    } catch {
      showToast('Failed to update profile name', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    if (file.size > 1.5 * 1024 * 1024) {
      setPhotoError('Image size must be under 1.5MB');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        try {
          await updateProfile({ avatarUrl: dataUrl });
          showToast('Profile photo updated!', 'success');
        } catch {
          setPhotoError('Failed to save profile photo');
        }
      }
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    try {
      await updateProfile({ avatarUrl: null });
      showToast('Profile photo removed', 'info');
    } catch {
      showToast('Failed to remove photo', 'danger');
    }
  };

  const handleSendResetEmail = async () => {
    if (!currentUser?.email) return;
    try {
      setIsResettingPassword(true);
      await resetPassword(currentUser.email);
      setPasswordSent(true);
      showToast(`Password reset link sent to ${currentUser.email}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to send password reset email', 'danger');
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleDirectPasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await updateUserPassword(newPassword);
      showToast('Password changed successfully!', 'success');
      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password. Please sign out and log in again.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <div className="ledger-primary-col" style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 840 }}>
        {/* Mobile Quick Back Row (< 640px) */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <button type="button" onClick={() => setActivePage('dashboard')} className="btn btn-secondary btn-compact">
            <ArrowLeft size={14} />
            <span>Overview</span>
          </button>
          <button type="button" onClick={() => setActivePage('settings')} className="btn btn-secondary btn-compact">
            <Settings size={14} />
            <span>Settings</span>
          </button>
        </div>

        {/* Page Header */}
        <div className="margin-rule-bottom" style={{ paddingBottom: 16 }}>
          <div className="label-caps" style={{ marginBottom: 4 }}>Account &amp; Identity</div>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.5rem, 2.4vw, 1.875rem)', fontWeight: 500, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>
            Profile
          </h1>
        </div>

        {/* Sticky Section Nav Strip on Tablet/Mobile (< 1280px) */}
        <div className="chip-scroll-wrap xl:hidden">
          <div className="chip-scroll-row">
            {[
              { id: 'prof-personal', label: 'Personal info' },
              { id: 'prof-status', label: 'Account status' },
              { id: 'prof-security', label: 'Security & session' },
            ].map(s => (
              <button key={s.id} type="button" onClick={() => scrollToSection(s.id)} className="ledger-chip">
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Section 1: Personal Info */}
        <section id="prof-personal" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <span className="label-caps">Personal Information</span>
            {!isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setNameInput(displayName);
                  setIsEditing(true);
                }}
                className="btn btn-secondary btn-compact"
              >
                Edit Profile
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="btn btn-secondary btn-compact"
              >
                Cancel
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 22, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--line)' }}
                />
              ) : (
                <div
                  className="font-display"
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    background: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid var(--line)',
                    fontSize: '1.75rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {initial}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload new profile photo"
                title="Upload new photo"
                style={{
                  position: 'absolute',
                  bottom: -2,
                  right: -2,
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <Camera size={15} />
              </button>

              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="font-display" style={{ fontSize: '1.25rem', fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  style={{
                    marginTop: 6,
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--danger)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Remove photo
                </button>
              )}
              {photoError && <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{photoError}</div>}
            </div>
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label htmlFor="profile-name-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                  Full Name / Display Name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  placeholder="Enter your name"
                  className="ledger-input"
                  autoFocus
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" disabled={isSaving || !nameInput.trim()} className="btn btn-primary">
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', background: 'var(--bg)', border: '1px solid var(--line)' }}>
                <div className="label-caps">Full Name</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', marginTop: 4 }}>{displayName}</div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', background: 'var(--bg)', border: '1px solid var(--line)', minWidth: 0 }}>
                <div className="label-caps">Email Address</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', background: 'var(--bg)', border: '1px solid var(--line)' }}>
                <div className="label-caps">Account Created</div>
                <div className="tnum" style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', marginTop: 4 }}>{memberSince}</div>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Account Details */}
        <section id="prof-status" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 14 }}>Account Status &amp; Authentication</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Authentication Provider</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Signed in using {providerLabel}</div>
              </div>
              <span className="ledger-chip active" style={{ cursor: 'default', minHeight: 28, fontSize: 12 }}>{providerLabel}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Account Status</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>UID-scoped private storage active</div>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--success)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)' }} />
                Active
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Email Verification</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {isEmailVerified ? 'Your email address is verified' : 'Managed via Firebase Authentication'}
                </div>
              </div>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: isEmailVerified ? 'var(--success)' : 'var(--accent)' }}>
                {isEmailVerified ? 'Verified' : 'Connected'}
              </span>
            </div>
          </div>
        </section>

        {/* Section 3: Security & Credentials */}
        <section id="prof-security" className="ledger-card" style={{ scrollMarginTop: 84 }}>
          <div className="label-caps" style={{ marginBottom: 14 }}>Security &amp; Password</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Password Management</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                  {passwordSent ? 'Reset link sent to your email.' : 'Receive a reset email or update directly.'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleSendResetEmail}
                  disabled={isResettingPassword || passwordSent}
                  className="btn btn-secondary btn-compact"
                >
                  <Key size={13} />
                  <span>{passwordSent ? 'Link Sent' : isResettingPassword ? 'Sending...' : 'Send Reset Link'}</span>
                </button>
                {!isGoogle && (
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="btn btn-secondary btn-compact"
                  >
                    Change Password
                  </button>
                )}
              </div>
            </div>

            {!isPWAInstalled && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Install CampusFlow App</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>Add to your home screen or desktop for offline access.</div>
                </div>
                <button type="button" onClick={openInstallExperience} className="btn btn-primary btn-compact">
                  <Download size={14} />
                  <span>Install App</span>
                </button>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px', borderRadius: 'var(--radius-control)', border: '1px solid var(--line)', background: 'var(--bg)', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Session &amp; Sign Out</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>Safely end your session on this device.</div>
              </div>
              <button type="button" onClick={logout} className="btn btn-danger btn-compact">
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Section Nav in Right Context Rail (>= 1280px) */}
      <ContextRail title="On this page">
        <div className="ledger-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="label-caps" style={{ marginBottom: 6 }}>Sections</div>
          {[
            { id: 'prof-personal', label: 'Personal information' },
            { id: 'prof-status', label: 'Account status' },
            { id: 'prof-security', label: 'Security & session' },
          ].map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="row-hover"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: 'none',
                background: 'transparent',
                color: 'var(--ink)',
                fontSize: 13.5,
                fontWeight: 500,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          ))}
          <div style={{ borderTop: '1px solid var(--line)', marginTop: 8, paddingTop: 10 }}>
            <button type="button" onClick={() => setActivePage('settings')} className="btn btn-secondary" style={{ width: '100%', minHeight: 36, fontSize: 12.5 }}>
              <Settings size={13} />
              <span>Open Settings</span>
            </button>
          </div>
        </div>
      </ContextRail>

      {/* Change Password Modal (Portaled) */}
      {showPasswordModal && (
        <Portal>
          <div
            className="portal-backdrop modal-backdrop"
            onClick={() => setShowPasswordModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwd-modal-title"
          >
            <div ref={passwordModalRef} tabIndex={-1} className="modal-dialog compact" onClick={e => e.stopPropagation()}>
              <div className="sheet-handle" />
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 id="pwd-modal-title" className="font-display" style={{ fontSize: '1.125rem', fontWeight: 500, color: 'var(--ink)', margin: 0 }}>
                  Change Password
                </h3>
                <button type="button" onClick={() => setShowPasswordModal(false)} className="btn-icon" aria-label="Close password modal">
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleDirectPasswordSubmit} className="modal-form-body">
                <div className="modal-form-scroll">
                  {passwordError && (
                    <div role="alert" style={{ padding: '8px 12px', borderRadius: 'var(--radius-control)', background: 'var(--danger-soft)', border: '1px solid var(--danger)', fontSize: 13, color: 'var(--danger)' }}>
                      {passwordError}
                    </div>
                  )}
                  <div>
                    <label htmlFor="new-pwd-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>New Password</label>
                    <input id="new-pwd-input" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" className="ledger-input" required />
                  </div>
                  <div>
                    <label htmlFor="confirm-pwd-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Confirm Password</label>
                    <input id="confirm-pwd-input" type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} placeholder="Re-enter password" className="ledger-input" required />
                  </div>
                </div>
                <div className="modal-form-footer">
                  <button type="button" onClick={() => setShowPasswordModal(false)} className="btn btn-secondary">Cancel</button>
                  <button type="submit" disabled={isUpdatingPassword} className="btn btn-primary">
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
};
