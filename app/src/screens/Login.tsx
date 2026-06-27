import { useState } from 'react';

interface LoginProps {
  onLoginEmail: (email: string, password: string, isNew: boolean) => Promise<void>;
  onLoginGoogle: () => Promise<void>;
  onLoginDemo: () => void;
}

export function Login({ onLoginEmail, onLoginGoogle, onLoginDemo }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await onLoginEmail(email, password, isNew);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      // Simplify Firebase error messages for end users
      if (msg.includes('user-not-found') || msg.includes('wrong-password') || msg.includes('invalid-credential')) {
        setError('Invalid email or password.');
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in.');
      } else if (msg.includes('weak-password')) {
        setError('Password must be at least 6 characters.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      await onLoginGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        alignItems: 'center',
        background: 'var(--bg)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '24px',
      }}
    >
      {/* Ambient glow */}
      <div
        style={{
          background: 'radial-gradient(ellipse 600px 400px at 50% 40%, rgba(124,58,237,0.12) 0%, transparent 70%)',
          inset: 0,
          pointerEvents: 'none',
          position: 'fixed',
        }}
      />

      <div
        style={{
          animation: 'slide-up 0.3s ease',
          maxWidth: '400px',
          position: 'relative',
          width: '100%',
        }}
      >
        {/* Logo */}
        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '3.5rem', lineHeight: 1, marginBottom: '12px' }}>🎤</div>
          <h1
            style={{
              background: 'linear-gradient(135deg, var(--primary-bright), #c4b5fd)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '2rem',
              marginBottom: '6px',
            }}
          >
            Mehfil Manager
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.9375rem' }}>
            Your karaoke nights, perfectly orchestrated
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-xl)',
            boxShadow: 'var(--shadow-lg)',
            padding: '32px',
          }}
        >
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={isNew ? 'new-password' : 'current-password'}
              />
            </div>

            <label
              style={{
                alignItems: 'center',
                cursor: 'pointer',
                display: 'flex',
                gap: '8px',
                color: 'var(--muted)',
                fontSize: '0.875rem',
              }}
            >
              <input
                type="checkbox"
                checked={isNew}
                onChange={e => setIsNew(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              Create a new account
            </label>

            {error && (
              <p
                style={{
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--error)',
                  fontSize: '0.875rem',
                  padding: '10px 12px',
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}
            >
              {loading ? (
                <>
                  <span
                    style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid rgba(255,255,255,0.3)',
                      borderTopColor: '#fff',
                      borderRadius: '50%',
                      animation: 'spin 0.7s linear infinite',
                      display: 'inline-block',
                    }}
                  />
                  {isNew ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                isNew ? 'Create account' : 'Sign in'
              )}
            </button>
          </form>

          <div style={{ margin: '20px 0', position: 'relative' }}>
            <hr className="divider" style={{ margin: 0 }} />
            <span
              style={{
                background: 'var(--card)',
                color: 'var(--muted)',
                fontSize: '0.75rem',
                left: '50%',
                padding: '0 12px',
                position: 'absolute',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              or
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              className="btn btn-secondary btn-lg"
              onClick={handleGoogle}
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Sign in with Google
            </button>

            <button
              className="btn btn-lg"
              onClick={onLoginDemo}
              disabled={loading}
              style={{
                width: '100%',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(167,139,250,0.1))',
                border: '1px solid var(--primary)',
                color: 'var(--primary-bright)',
                fontWeight: 600,
              }}
            >
              🎉 Enter Demo Mode
            </button>
          </div>

          <p
            style={{
              color: 'var(--muted)',
              fontSize: '0.75rem',
              marginTop: '16px',
              textAlign: 'center',
            }}
          >
            Demo mode loads sample data without a Firebase account
          </p>
        </div>
      </div>
    </div>
  );
}
