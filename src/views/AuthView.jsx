import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandStack, BrandLockup } from '../components/brand/BrandLogo';

export const AuthView = () => {
  const {
    login,
    signup,
    resetPassword,
    authError,
    setAuthError,
  } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const switchMode = (newMode) => {
    setMode(newMode);
    setLocalError('');
    setAuthError?.(null);
    setResetSent(false);
  };

  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, text: '', color: 'transparent' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd) || /[A-Z]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 1, text: 'Weak. Add more characters.', color: 'var(--danger)' };
    if (score === 2) return { score: 2, text: 'Fair. Try 8+ characters with numbers.', color: 'var(--warning)' };
    if (score === 3) return { score: 3, text: 'Good password.', color: 'var(--success)' };
    return { score: 4, text: 'Strong password.', color: 'var(--success)' };
  };

  const strength = getPasswordStrength(password);
  const passwordsMatch = !confirmPassword || password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setAuthError?.(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      try {
        await resetPassword(email.trim());
        setResetSent(true);
      } catch (err) {
        setLocalError(err.message || 'Failed to send reset link.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password || password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      if (!agreeTerms) {
        setLocalError('Please accept the Terms and Privacy Policy to continue.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else if (mode === 'signup') {
        await signup(email.trim(), password, name.trim());
      }
    } catch (err) {
      setLocalError(err.message || 'Authentication error.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    setLocalError('Google Sign-in requires OAuth configuration in Firebase Console. Sign in with your email and password below.');
  };

  const currentError = localError || authError;

  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex', background: 'var(--bg)', color: 'var(--ink)' }}>
      {/* ── Left Brand Panel (Ink, Desktop >= 1024px) ── */}
      <aside
        className="hidden lg:flex"
        aria-label="CampusFlow brand introduction"
        style={{
          width: 520,
          minWidth: 520,
          background: '#101A2B',
          color: '#F1F5F9',
          borderRight: '1px solid #293B55',
          padding: '56px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <BrandStack markSize={52} wordmarkSize="1.625rem" theme="dark" />

        <div style={{ maxWidth: 400 }}>
          {/* Three-bar rising motif */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 24 }} aria-hidden="true">
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#293B55' }} />
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#64748B' }} />
            <span style={{ width: 28, height: 3, borderRadius: 2, background: '#38BDF8' }} />
          </div>

          <h1
            className="font-display"
            style={{
              fontSize: '2.25rem',
              fontWeight: 500,
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: '#F1F5F9',
              margin: '0 0 18px',
            }}
          >
            {mode === 'signup'
              ? 'Start the semester with a clear ledger.'
              : 'Every rupee, every deadline, on one calm ledger.'}
          </h1>

          <p
            className="font-display"
            style={{
              fontSize: '1rem',
              fontStyle: 'italic',
              lineHeight: 1.55,
              color: '#A7B6CC',
              margin: '0 0 32px',
            }}
          >
            Track your daily pace, safeguard monthly runway, and stay ahead of campus submissions offline-first.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              'Budget runway & daily pace forecasting',
              'Command-style quick entry & margin notes',
              'Offline-first PWA with JSON & PDF statements',
            ].map(line => (
              <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#F1F5F9' }}>
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#38BDF8',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: '#A7B6CC', borderTop: '1px solid #293B55', paddingTop: 18 }}>
          Midnight Aurora · Rising Rules Edition
        </div>
      </aside>

      {/* ── Right Form Panel ── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 20px',
          minHeight: '100vh',
        }}
      >
        {/* Mobile/Tablet Lockup (< 1024px) */}
        <div className="flex lg:hidden" style={{ marginBottom: 28 }}>
          <BrandLockup fontSize="1.375rem" />
        </div>

        <div style={{ width: '100%', maxWidth: 400 }}>
          {mode === 'forgot' ? (
            !resetSent ? (
              <div className="ledger-card" style={{ padding: 26 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}
                >
                  <Lock size={18} />
                </div>

                <h2 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 500, color: 'var(--ink)', margin: '0 0 6px' }}>
                  Reset password
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 20px' }}>
                  Enter your account email and we will send a password reset link.
                </p>

                {currentError && (
                  <div role="alert" style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: 13, marginBottom: 14 }}>
                    {currentError}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label htmlFor="auth-forgot-email" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Email address
                    </label>
                    <input
                      id="auth-forgot-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      className="ledger-input"
                      required
                      autoFocus
                    />
                  </div>
                  <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%' }}>
                    {loading ? 'Sending link...' : 'Send reset link'}
                  </button>
                </form>

                <div style={{ marginTop: 18, textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: 13, fontWeight: 600, cursor: 'pointer', minHeight: 36 }}
                  >
                    Back to sign in
                  </button>
                </div>
              </div>
            ) : (
              <div className="ledger-card" style={{ padding: 26 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                  <CheckCircle2 size={20} />
                </div>
                <h2 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 500, color: 'var(--ink)', margin: '0 0 6px' }}>
                  Check your email
                </h2>
                <p style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 18px' }}>
                  We sent a password reset link to <strong style={{ color: 'var(--ink)' }}>{email}</strong>.
                </p>
                <button type="button" onClick={handleSubmit} disabled={loading} className="btn btn-secondary" style={{ width: '100%', marginBottom: 12 }}>
                  {loading ? 'Sending...' : 'Resend link'}
                </button>
                <div style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: 13, fontWeight: 600, cursor: 'pointer', minHeight: 36 }}
                  >
                    Back to sign in
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="ledger-card" style={{ padding: '28px 26px' }}>
              <div style={{ marginBottom: 22 }}>
                <div className="label-caps" style={{ marginBottom: 4 }}>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.625rem', fontWeight: 500, color: 'var(--ink)', margin: 0, letterSpacing: '-0.02em' }}>
                  {mode === 'login' ? 'Welcome back' : 'Open your ledger'}
                </h2>
              </div>

              {/* Google Sign-In Button */}
              <button
                type="button"
                onClick={handleGoogleClick}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{mode === 'login' ? 'Continue with Google' : 'Sign up with Google'}</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0', color: 'var(--muted)', fontSize: 12 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
                <span>or email</span>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              </div>

              {currentError && (
                <div role="alert" style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: 13, marginBottom: 14 }}>
                  {currentError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Full Name
                    </label>
                    <input
                      id="auth-name-input"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Rajdeep Singh"
                      className="ledger-input"
                      required
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email-input" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Email
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="ledger-input"
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label htmlFor="auth-pwd-input" className="label-caps">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="auth-pwd-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="ledger-input"
                      style={{ paddingRight: 48 }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="btn-icon"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)' }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {mode === 'signup' && password.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 4, height: 3, marginBottom: 4 }}>
                        {[1, 2, 3, 4].map(step => (
                          <div key={step} style={{ flex: 1, borderRadius: 2, background: step <= strength.score ? strength.color : 'var(--surface-2)' }} />
                        ))}
                      </div>
                      <div style={{ fontSize: 11.5, color: strength.color }}>{strength.text}</div>
                    </div>
                  )}
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirm-pwd" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-pwd"
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className={`ledger-input${!passwordsMatch ? ' error' : ''}`}
                      required
                    />
                    {!passwordsMatch && (
                      <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>
                        Passwords do not match.
                      </div>
                    )}
                  </div>
                )}

                {mode === 'login' ? (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--ink)', cursor: 'pointer', minHeight: 40 }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      style={{ width: 18, height: 18, accentColor: 'var(--accent)', flexShrink: 0 }}
                    />
                    <span>Keep session signed in</span>
                  </label>
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--ink)', cursor: 'pointer', minHeight: 40 }}>
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={e => setAgreeTerms(e.target.checked)}
                      style={{ width: 18, height: 18, accentColor: 'var(--accent)', flexShrink: 0 }}
                    />
                    <span>I accept the Terms and Privacy Policy</span>
                  </label>
                )}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: 4 }}>
                  {loading
                    ? (mode === 'login' ? 'Signing in...' : 'Creating account...')
                    : (mode === 'login' ? 'Sign in' : 'Create account')}
                </button>
              </form>

              <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
                {mode === 'login' ? (
                  <>
                    New to CampusFlow?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontWeight: 600, cursor: 'pointer', padding: 2 }}
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      style={{ background: 'transparent', border: 'none', color: 'var(--accent)', fontWeight: 600, cursor: 'pointer', padding: 2 }}
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
