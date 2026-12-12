import React, { useState } from 'react';
import { Eye, EyeOff, Lock, CheckCircle2, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLockup, BrandStack, BrandMark } from '../components/Brand';

export const AuthView = () => {
  const {
    login,
    signup,
    resetPassword,
    enterLocalMode,
    isFirebaseConfigured,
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
    if (score === 2) return { score: 2, text: 'Fair. Use 8+ characters with numbers.', color: 'var(--warning)' };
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
        setLocalError('You must agree to the Terms and Privacy Policy.');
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
    setLocalError('Google Sign-in can be configured via Firebase Console. Please sign in with email and password.');
  };

  const currentError = localError || authError;

  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex', backgroundColor: 'var(--bg)' }}>
      {/* Left Ink Brand Panel (Desktop >= 1024px) */}
      <div
        className="hidden lg:flex"
        style={{
          width: 520,
          minWidth: 520,
          backgroundColor: '#14130F',
          color: '#F1EBDD',
          borderRight: '1px solid #312E26',
          padding: '52px 56px',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
        }}
      >
        <BrandStack markSize={48} wordSize={26} theme="dark" />

        <div style={{ maxWidth: 390 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#E8A24A', marginBottom: 14 }}>
            Ledger &amp; Margin
          </div>
          <h1
            className="font-display"
            style={{
              margin: '0 0 18px',
              fontSize: 34,
              fontWeight: 600,
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: '#F1EBDD',
            }}
          >
            {mode === 'signup'
              ? 'Start the semester with a clear margin.'
              : 'One quiet ledger for your runway, spending, and deadlines.'}
          </h1>

          {/* Three-bar Rising Rules motif */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
            <BrandMark size={26} theme="dark" />
            <span style={{ fontSize: 13, color: '#A59E8E' }}>
              Track every rupee, protect your monthly runway, and stay ahead of submissions.
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid #312E26', paddingTop: 22 }}>
            {[
              '31-day budget runway & safe daily spend',
              'Command-style expense entry & margin notes',
              'Offline-ready PWA with JSON & PDF exports',
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#F1EBDD' }}>
                <Check size={14} color="#E8A24A" strokeWidth={2.4} style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#A59E8E' }}>
          Built for students · Local-first &amp; cloud synced
        </div>
      </div>

      {/* Right Form Panel */}
      <div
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
        {/* Mobile Header (<1024px) */}
        <div className="flex lg:hidden" style={{ marginBottom: 28 }}>
          <BrandLockup fontSize={22} theme="dark" />
        </div>

        <div style={{ width: '100%', maxWidth: 400 }}>
          {mode === 'forgot' ? (
            !resetSent ? (
              <div className="ledger-card" style={{ padding: 26 }}>
                <div style={{ marginBottom: 14, color: 'var(--accent)' }}>
                  <Lock size={22} />
                </div>
                <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 600, color: 'var(--ink)' }}>
                  Reset your password
                </h2>
                <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
                  Enter the email address on your account and we will send a reset link.
                </p>

                {currentError && (
                  <div role="alert" style={{ padding: '10px 12px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: 13, marginBottom: 14 }}>
                    {currentError}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label htmlFor="forgot-email" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Email
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rajdeep@college.edu"
                      className="ledger-input"
                      required
                    />
                  </div>

                  <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', minHeight: 44 }}>
                    {loading ? 'Sending link...' : 'Send reset link'}
                  </button>
                </form>

                <div style={{ marginTop: 18, textAlign: 'center' }}>
                  <button type="button" onClick={() => switchMode('login')} className="btn btn-ghost" style={{ color: 'var(--accent)' }}>
                    Back to sign in
                  </button>
                </div>
              </div>
            ) : (
              <div className="ledger-card" style={{ padding: 26 }}>
                <div style={{ marginBottom: 14, color: 'var(--success)' }}>
                  <CheckCircle2 size={24} />
                </div>
                <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 600, color: 'var(--ink)' }}>
                  Check your email
                </h2>
                <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
                  We sent a password reset link to <strong style={{ color: 'var(--ink)' }}>{email}</strong>.
                </p>
                <button type="button" onClick={handleSubmit} disabled={loading} className="btn btn-secondary" style={{ width: '100%', marginBottom: 10 }}>
                  {loading ? 'Sending...' : 'Resend email'}
                </button>
                <div style={{ textAlign: 'center' }}>
                  <button type="button" onClick={() => switchMode('login')} className="btn btn-ghost" style={{ color: 'var(--accent)' }}>
                    Back to sign in
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="ledger-card" style={{ padding: 26 }}>
              <div style={{ marginBottom: 20 }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--ink)' }}>
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--muted)' }}>
                  {mode === 'login' ? 'Sign in to open your CampusFlow ledger.' : 'Set up your student ledger in under a minute.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                className="btn btn-secondary"
                style={{ width: '100%', minHeight: 44 }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{mode === 'login' ? 'Continue with Google' : 'Sign up with Google'}</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0', color: 'var(--muted)', fontSize: 12 }}>
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--line)' }} />
                <span>{mode === 'login' ? 'or sign in with email' : 'or use your email'}</span>
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--line)' }} />
              </div>

              {currentError && (
                <div role="alert" style={{ padding: '10px 12px', borderRadius: 'var(--radius-control)', backgroundColor: 'var(--danger-soft)', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: 13, marginBottom: 14 }}>
                  {currentError}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rajdeep Singh"
                      className="ledger-input"
                      required
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rajdeep@college.edu"
                    className="ledger-input"
                    required
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label htmlFor="auth-password" className="label-caps">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: 'var(--accent)', cursor: 'pointer', fontWeight: 500 }}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="ledger-input"
                      style={{ paddingRight: 42 }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="btn-icon"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{ position: 'absolute', right: 3, top: '50%', transform: 'translateY(-50%)', width: 34, height: 34, minWidth: 34, minHeight: 34 }}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  {mode === 'signup' && password.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 4, height: 3, marginBottom: 4 }}>
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            style={{
                              flex: 1,
                              borderRadius: 2,
                              backgroundColor: step <= strength.score ? strength.color : 'var(--surface-2)',
                            }}
                          />
                        ))}
                      </div>
                      <div style={{ fontSize: 11, color: strength.color }}>{strength.text}</div>
                    </div>
                  )}
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirm" className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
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
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
                    />
                    <span>Remember me</span>
                  </label>
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
                    />
                    <span>I agree to the Terms and Privacy Policy.</span>
                  </label>
                )}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', minHeight: 44 }}>
                  {loading
                    ? (mode === 'login' ? 'Signing in...' : 'Creating account...')
                    : (mode === 'login' ? 'Sign in' : 'Create account')}
                </button>

                {!isFirebaseConfigured && (
                  <button
                    type="button"
                    onClick={() => enterLocalMode(name || 'Student')}
                    className="btn btn-secondary"
                    style={{ width: '100%', minHeight: 44 }}
                  >
                    Continue in Local Mode (Offline)
                  </button>
                )}
              </form>

              <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
                {mode === 'login' ? (
                  <>
                    New to CampusFlow?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent)', fontWeight: 600, cursor: 'pointer' }}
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
                      style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent)', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
