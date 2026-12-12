import React, { useState, useRef } from 'react';
import {
  Key,
  LogOut,
  Camera,
  X,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { Portal } from '../components/Portal';

const SECTIONS = [
  { id: 'profile-identity', label: 'Personal Identity' },
  { id: 'profile-status', label: 'Account Status' },
  { id: 'profile-security', label: 'Security & Session' },
];

export const ProfileView = () => {
  const { profile, updateProfile, showToast, setActivePage } = useApp();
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
  const newPasswordInputRef = useRef(null);

  useDialogA11y({
    isOpen: showPasswordModal,
    onClose: () => setShowPasswordModal(false),
    containerRef: passwordModalRef,
    initialFocusRef: newPasswordInputRef,
  });

  const email = currentUser?.email || 'local@campusflow.app';
  const displayName = profile?.name || currentUser?.displayName || email.split('@')[0];
  const avatarUrl = profile?.avatarUrl || currentUser?.photoURL;
  const initial = (displayName.charAt(0) || 'S').toUpperCase();

  const providerId = currentUser?.providerData?.[0]?.providerId || 'password';
  const isGoogle = providerId.includes('google');
  const isLocalOnly = Boolean(currentUser?.isLocalOnly);
  const providerLabel = isLocalOnly ? 'Local Offline Ledger' : isGoogle ? 'Google Account' : 'Email & Password';

  const creationTime = currentUser?.metadata?.creationTime;
  const memberSince = creationTime
    ? new Date(creationTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Active workspace';

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    try {
      setIsSaving(true);
      await updateProfile({ name: nameInput.trim() });
      setIsEditing(false);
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
      setPhotoError('Image size must be under 1.5MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        try {
          await updateProfile({ avatarUrl: dataUrl });
        } catch {
          setPhotoError('Failed to save profile photo.');
        }
      }
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    try {
      await updateProfile({ avatarUrl: null });
    } catch {
      showToast('Failed to remove photo', 'danger');
    }
  };

  const handleSendResetEmail = async () => {
    if (!currentUser?.email || isLocalOnly) {
      showToast('Password reset requires a Firebase email account.', 'info');
      return;
    }
    try {
      setIsResettingPassword(true);
      await resetPassword(currentUser.email);
      setPasswordSent(true);
      showToast(`Password reset link sent to ${currentUser.email}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to send reset email', 'danger');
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
      setPasswordError(err.message || 'Failed to update password. Re-login may be required.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="label-caps" style={{ marginBottom: 4 }}>Account</div>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(1.5rem, 2.3vw, 1.875rem)',
              fontWeight: 600,
              letterSpacing: '-0.025em',
              color: 'var(--ink)',
            }}
          >
            Profile &amp; Security
          </h1>
        </div>

        <button type="button" onClick={() => setActivePage('settings')} className="btn btn-secondary">
          <Settings size={14} />
          <span>Preferences &amp; Backups</span>
        </button>
      </div>

      {/* Comfortable Column with Sticky Section Nav */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div className="md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-7 md:col-span-full" style={{ display: 'grid', gap: 24, alignItems: 'start' }}>
          {/* Sticky Section Nav */}
          <nav
            aria-label="Profile sections"
            style={{
              position: 'sticky',
              top: 84,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div className="label-caps" style={{ padding: '0 10px 6px' }}>Sections</div>
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollToSection(s.id)}
                className="btn btn-ghost"
                style={{ justifyContent: 'flex-start', padding: '0 10px', color: 'var(--ink)' }}
              >
                {s.label}
              </button>
            ))}
          </nav>

          {/* Main Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
            {/* Personal Identity */}
            <section id="profile-identity" className="ledger-card" style={{ scrollMarginTop: 84 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                  Personal Identity
                </h2>
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(displayName);
                      setIsEditing(true);
                    }}
                    className="btn btn-secondary"
                  >
                    Edit name
                  </button>
                ) : (
                  <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary">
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
                        backgroundColor: 'var(--accent)',
                        color: 'var(--on-accent)',
                        fontSize: 28,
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
                    aria-label="Upload avatar photo"
                    title="Upload photo"
                    style={{
                      position: 'absolute',
                      bottom: -2,
                      right: -2,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--line)',
                      color: 'var(--ink)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Camera size={13} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: 180 }}>
                  <div className="font-display" style={{ fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
                    {displayName}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
                    {email}
                  </div>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="btn btn-ghost"
                      style={{ minHeight: 28, padding: 0, marginTop: 4, fontSize: 12, color: 'var(--danger)' }}
                    >
                      Remove photo
                    </button>
                  )}
                  {photoError && (
                    <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{photoError}</div>
                  )}
                </div>
              </div>

              {isEditing ? (
                <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label htmlFor="profile-name-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Display Name
                    </label>
                    <input
                      id="profile-name-input"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="ledger-input"
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" disabled={isSaving || !nameInput.trim()} className="btn btn-primary">
                      {isSaving ? 'Saving...' : 'Save changes'}
                    </button>
                    <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--bg)', border: '1px solid var(--line)' }}>
                    <div className="label-caps">Display Name</div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginTop: 4 }}>{displayName}</div>
                  </div>
                  <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--bg)', border: '1px solid var(--line)' }}>
                    <div className="label-caps">Email</div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
                  </div>
                  <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--bg)', border: '1px solid var(--line)' }}>
                    <div className="label-caps">Member Since</div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginTop: 4 }}>{memberSince}</div>
                  </div>
                </div>
              )}
            </section>

            {/* Account Status */}
            <section id="profile-status" className="ledger-card" style={{ scrollMarginTop: 84 }}>
              <h2 className="font-display" style={{ margin: '0 0 14px', fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                Account Status
              </h2>
              <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-control)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderBottom: '1px solid var(--line-subtle)', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>Authentication Provider</span>
                  <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{providerLabel}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', fontSize: 13 }}>
                  <span style={{ color: 'var(--muted)' }}>Storage Isolation</span>
                  <span style={{ fontWeight: 600, color: 'var(--success)' }}>Scoped Active</span>
                </div>
              </div>
            </section>

            {/* Security & Session */}
            <section id="profile-security" className="ledger-card" style={{ scrollMarginTop: 84, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600, color: 'var(--ink)' }}>
                Security &amp; Session
              </h2>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: 14,
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--bg)',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Password Management</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    {passwordSent ? 'Password reset link sent to your email.' : 'Send a password reset email or set a new password.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleSendResetEmail}
                    disabled={isResettingPassword || passwordSent}
                    className="btn btn-secondary"
                  >
                    <Key size={14} />
                    <span>{passwordSent ? 'Link Sent' : isResettingPassword ? 'Sending...' : 'Send Reset Link'}</span>
                  </button>
                  {!isGoogle && !isLocalOnly && (
                    <button type="button" onClick={() => setShowPasswordModal(true)} className="btn btn-secondary">
                      Change Password
                    </button>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: 14,
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--line)',
                  backgroundColor: 'var(--bg)',
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Sign Out</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    End your active session on this browser.
                  </div>
                </div>
                <button type="button" onClick={logout} className="btn btn-danger">
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Portaled Change Password Modal */}
      {showPasswordModal && (
        <Portal>
          <div
            className="overlay-backdrop"
            onClick={() => setShowPasswordModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-title"
          >
            <div
              ref={passwordModalRef}
              tabIndex={-1}
              className="ledger-modal compact"
              style={{ padding: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-grab-handle" />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <h2 id="change-password-title" className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
                  Change Password
                </h2>
                <button type="button" onClick={() => setShowPasswordModal(false)} className="btn-icon" aria-label="Close">
                  <X size={16} />
                </button>
              </div>

              {passwordError && (
                <div role="alert" style={{ padding: '8px 12px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                  {passwordError}
                </div>
              )}

              <form onSubmit={handleDirectPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label htmlFor="new-pwd" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>New Password</label>
                  <input
                    id="new-pwd"
                    ref={newPasswordInputRef}
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="ledger-input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="confirm-pwd" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>Confirm Password</label>
                  <input
                    id="confirm-pwd"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="ledger-input"
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <button type="button" onClick={() => setShowPasswordModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={isUpdatingPassword} className="btn btn-primary">
                    {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};
