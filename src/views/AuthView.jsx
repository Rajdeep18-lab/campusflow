import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AUTH_TOKENS = {
  forest: '#14532D',
  forestHover: '#166534',
  sage: '#4D7C5D',
  sageSoft: '#E8F1EB',
  mutedGreen: '#2F6F4E',
  bg: '#F8F7F2',
  card: '#FFFDF8',
  panel: '#183C28',
  panelBorder: '#26533A',
  panelText: '#F8F7F2',
  panelMuted: '#C7D8CD',
  ink: '#1E2421',
  muted: '#5C6660',
  border: '#D9E2DC',
  inputBg: '#FFFFFF',
  danger: '#B42318',
  dangerSoft: '#FEF3F2',
  dangerBorder: '#FECDCA',
  warn: '#B54708',
};

const AuthBrandMark = ({ size = 40, dark = false }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.28),
      background: dark ? '#204B33' : AUTH_TOKENS.sageSoft,
      border: `1px solid ${dark ? '#2F6546' : '#C8DBD0'}`,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
    aria-hidden="true"
  >
    <svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 64 64" fill="none">
      <rect x="6" y="42" width="30" height="10" rx="5" fill={dark ? '#F8F7F2' : AUTH_TOKENS.ink} />
      <rect x="17" y="27" width="30" height="10" rx="5" fill={dark ? '#C7D8CD' : AUTH_TOKENS.sage} />
      <rect x="28" y="12" width="30" height="10" rx="5" fill={dark ? '#86B89A' : AUTH_TOKENS.forest} />
    </svg>
  </div>
);

export const AuthView = () => {
  const {
    login,
    signup,
    signInWithGoogle,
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

    if (score <= 1) return { score: 1, text: 'Weak. Add more characters.', color: AUTH_TOKENS.danger };
    if (score === 2) return { score: 2, text: 'Fair. Try 8+ characters with numbers.', color: AUTH_TOKENS.warn };
    if (score === 3) return { score: 3, text: 'Good password.', color: AUTH_TOKENS.mutedGreen };
    return { score: 4, text: 'Strong password.', color: AUTH_TOKENS.forest };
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

  const handleGoogleClick = async () => {
    setLocalError('');
    setAuthError?.(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(err.message || 'Google Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const currentError = localError || authError;

  const inputStyle = {
    width: '100%',
    minHeight: 44,
    padding: '10px 13px',
    borderRadius: 12,
    border: `1px solid ${AUTH_TOKENS.border}`,
    background: AUTH_TOKENS.inputBg,
    color: AUTH_TOKENS.ink,
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 150ms ease, box-shadow 150ms ease',
  };

  const labelStyle = {
    display: 'block',
    marginBottom: 6,
    fontSize: 11.5,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: AUTH_TOKENS.muted,
  };

  const primaryBtnStyle = {
    width: '100%',
    minHeight: 45,
    borderRadius: 12,
    border: 'none',
    background: AUTH_TOKENS.forest,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 600,
    cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.72 : 1,
    transition: 'background-color 160ms ease, transform 120ms ease',
  };

  const secondaryBtnStyle = {
    width: '100%',
    minHeight: 44,
    borderRadius: 12,
    border: `1px solid ${AUTH_TOKENS.border}`,
    background: '#FFFFFF',
    color: AUTH_TOKENS.ink,
    fontSize: 14,
    fontWeight: 500,
    cursor: loading ? 'not-allowed' : 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    transition: 'background-color 150ms ease, border-color 150ms ease',
  };

  const cardStyle = {
    background: AUTH_TOKENS.card,
    border: `1px solid ${AUTH_TOKENS.border}`,
    borderRadius: 20,
    padding: '28px 26px',
    boxShadow: '0 10px 30px rgba(20, 83, 45, 0.06)',
  };

  const linkBtnStyle = {
    background: 'transparent',
    border: 'none',
    color: AUTH_TOKENS.mutedGreen,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    padding: 2,
  };

  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex', background: AUTH_TOKENS.bg, color: AUTH_TOKENS.ink }}>
      {/* ── Left Brand Panel (Forest Green, Desktop >= 1024px) ── */}
      <aside
        className="hidden lg:flex"
        aria-label="CampusFlow brand introduction"
        style={{
          width: 500,
          minWidth: 500,
          background: AUTH_TOKENS.panel,
          color: AUTH_TOKENS.panelText,
          borderRight: `1px solid ${AUTH_TOKENS.panelBorder}`,
          padding: '52px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
          <AuthBrandMark size={44} dark />
          <span
            className="font-display"
            style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em', color: AUTH_TOKENS.panelText }}
          >
            campusflow
          </span>
        </div>

        <div style={{ maxWidth: 390 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 22 }} aria-hidden="true">
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#2F6546' }} />
            <span style={{ width: 22, height: 3, borderRadius: 2, background: '#5E8F73' }} />
            <span style={{ width: 28, height: 3, borderRadius: 2, background: '#86B89A' }} />
          </div>

          <h1
            className="font-display"
            style={{
              fontSize: '2.15rem',
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: '-0.025em',
              color: AUTH_TOKENS.panelText,
              margin: '0 0 16px',
            }}
          >
            {mode === 'signup'
              ? 'Start the semester with calm clarity.'
              : 'Every rupee, every deadline, in one calm space.'}
          </h1>

          <p
            style={{
              fontSize: '0.975rem',
              lineHeight: 1.6,
              color: AUTH_TOKENS.panelMuted,
              margin: '0 0 30px',
            }}
          >
            Track your daily pace, safeguard monthly runway, and stay ahead of campus submissions offline-first.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            {[
              'Budget runway & safe daily spending pace',
              'Smart task deadlines & instant reminders',
              'Cloud sync with offline-first PWA support',
            ].map(line => (
              <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 11, fontSize: 13.5, color: AUTH_TOKENS.panelText }}>
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 6,
                    background: 'rgba(134, 184, 154, 0.18)',
                    color: '#A7D0B6',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Check size={12} strokeWidth={2.6} />
                </span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: AUTH_TOKENS.panelMuted, borderTop: `1px solid ${AUTH_TOKENS.panelBorder}`, paddingTop: 18 }}>
          CampusFlow · Student Finance &amp; Productivity
        </div>
      </aside>

      {/* ── Right Form Panel (Warm Off-White & Soft Cream) ── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 20px',
          minHeight: '100vh',
          background: AUTH_TOKENS.bg,
        }}
      >
        {/* Mobile/Tablet Lockup (< 1024px) */}
        <div className="flex lg:hidden" style={{ marginBottom: 26, alignItems: 'center', gap: 10 }}>
          <AuthBrandMark size={36} dark={false} />
          <span
            className="font-display"
            style={{ fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.03em', color: AUTH_TOKENS.ink }}
          >
            campusflow
          </span>
        </div>

        <div style={{ width: '100%', maxWidth: 412 }}>
          {mode === 'forgot' ? (
            !resetSent ? (
              <div style={cardStyle}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: AUTH_TOKENS.sageSoft,
                    color: AUTH_TOKENS.forest,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}
                >
                  <Lock size={18} />
                </div>

                <h2 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 600, color: AUTH_TOKENS.ink, margin: '0 0 6px' }}>
                  Reset password
                </h2>
                <p style={{ fontSize: 13.5, color: AUTH_TOKENS.muted, lineHeight: 1.5, margin: '0 0 20px' }}>
                  Enter your account email and we will send a password reset link.
                </p>

                {currentError && (
                  <div
                    role="alert"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: AUTH_TOKENS.dangerSoft,
                      border: `1px solid ${AUTH_TOKENS.dangerBorder}`,
                      color: AUTH_TOKENS.danger,
                      fontSize: 13,
                      marginBottom: 14,
                    }}
                  >
                    {currentError}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label htmlFor="auth-forgot-email" style={labelStyle}>
                      Email address
                    </label>
                    <input
                      id="auth-forgot-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      style={inputStyle}
                      required
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    style={primaryBtnStyle}
                    onMouseEnter={e => { if (!loading) e.currentTarget.style.background = AUTH_TOKENS.forestHover; }}
                    onMouseLeave={e => { e.currentTarget.style.background = AUTH_TOKENS.forest; }}
                  >
                    {loading ? 'Sending link...' : 'Send reset link'}
                  </button>
                </form>

                <div style={{ marginTop: 18, textAlign: 'center' }}>
                  <button type="button" onClick={() => switchMode('login')} style={linkBtnStyle}>
                    Back to sign in
                  </button>
                </div>
              </div>
            ) : (
              <div style={cardStyle}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: AUTH_TOKENS.sageSoft,
                    color: AUTH_TOKENS.forest,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                  }}
                >
                  <CheckCircle2 size={20} />
                </div>
                <h2 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 600, color: AUTH_TOKENS.ink, margin: '0 0 6px' }}>
                  Check your email
                </h2>
                <p style={{ fontSize: 13.5, color: AUTH_TOKENS.muted, lineHeight: 1.5, margin: '0 0 18px' }}>
                  We sent a password reset link to <strong style={{ color: AUTH_TOKENS.ink }}>{email}</strong>.
                </p>
                <button type="button" onClick={handleSubmit} disabled={loading} style={{ ...secondaryBtnStyle, marginBottom: 12 }}>
                  {loading ? 'Sending...' : 'Resend link'}
                </button>
                <div style={{ textAlign: 'center' }}>
                  <button type="button" onClick={() => switchMode('login')} style={linkBtnStyle}>
                    Back to sign in
                  </button>
                </div>
              </div>
            )
          ) : (
            <div style={cardStyle}>
              <div style={{ marginBottom: 22 }}>
                <div style={{ ...labelStyle, marginBottom: 4, color: AUTH_TOKENS.sage }}>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.625rem', fontWeight: 600, color: AUTH_TOKENS.ink, margin: 0, letterSpacing: '-0.02em' }}>
                  {mode === 'login' ? 'Welcome back' : 'Open your workspace'}
                </h2>
              </div>

              {/* Google Sign-In Button */}
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={loading}
                style={secondaryBtnStyle}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.background = AUTH_TOKENS.bg; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{mode === 'login' ? 'Continue with Google' : 'Sign up with Google'}</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0', color: AUTH_TOKENS.muted, fontSize: 12 }}>
                <div style={{ flex: 1, height: 1, background: AUTH_TOKENS.border }} />
                <span>or email</span>
                <div style={{ flex: 1, height: 1, background: AUTH_TOKENS.border }} />
              </div>

              {currentError && (
                <div
                  role="alert"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: AUTH_TOKENS.dangerSoft,
                    border: `1px solid ${AUTH_TOKENS.dangerBorder}`,
                    color: AUTH_TOKENS.danger,
                    fontSize: 13,
                    marginBottom: 14,
                  }}
                >
                  {currentError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name-input" style={labelStyle}>
                      Full Name
                    </label>
                    <input
                      id="auth-name-input"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Rajdeep Singh"
                      style={inputStyle}
                      required
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email-input" style={labelStyle}>
                    Email
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label htmlFor="auth-pwd-input" style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        style={{ ...linkBtnStyle, fontSize: 12, padding: 0 }}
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
                      style={{ ...inputStyle, paddingRight: 44 }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 6,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: AUTH_TOKENS.muted,
                        cursor: 'pointer',
                        padding: 6,
                        display: 'inline-flex',
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {mode === 'signup' && password.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 4, height: 3, marginBottom: 4 }}>
                        {[1, 2, 3, 4].map(step => (
                          <div key={step} style={{ flex: 1, borderRadius: 2, background: step <= strength.score ? strength.color : AUTH_TOKENS.border }} />
                        ))}
                      </div>
                      <div style={{ fontSize: 11.5, color: strength.color }}>{strength.text}</div>
                    </div>
                  )}
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirm-pwd" style={labelStyle}>
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-pwd"
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      style={{
                        ...inputStyle,
                        borderColor: !passwordsMatch ? AUTH_TOKENS.danger : AUTH_TOKENS.border,
                      }}
                      required
                    />
                    {!passwordsMatch && (
                      <div style={{ fontSize: 12, color: AUTH_TOKENS.danger, marginTop: 4 }}>
                        Passwords do not match.
                      </div>
                    )}
                  </div>
                )}

                {mode === 'login' ? (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: AUTH_TOKENS.ink, cursor: 'pointer', minHeight: 38 }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: AUTH_TOKENS.forest, flexShrink: 0 }}
                    />
                    <span>Keep session signed in</span>
                  </label>
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: AUTH_TOKENS.ink, cursor: 'pointer', minHeight: 38 }}>
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={e => setAgreeTerms(e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: AUTH_TOKENS.forest, flexShrink: 0 }}
                    />
                    <span>I accept the Terms and Privacy Policy</span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{ ...primaryBtnStyle, marginTop: 4 }}
                  onMouseEnter={e => { if (!loading) e.currentTarget.style.background = AUTH_TOKENS.forestHover; }}
                  onMouseLeave={e => { e.currentTarget.style.background = AUTH_TOKENS.forest; }}
                >
                  {loading
                    ? (mode === 'login' ? 'Signing in...' : 'Creating account...')
                    : (mode === 'login' ? 'Sign in' : 'Create account')}
                </button>
              </form>

              <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: AUTH_TOKENS.muted }}>
                {mode === 'login' ? (
                  <>
                    New to CampusFlow?{' '}
                    <button type="button" onClick={() => switchMode('signup')} style={linkBtnStyle}>
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button type="button" onClick={() => switchMode('login')} style={linkBtnStyle}>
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
