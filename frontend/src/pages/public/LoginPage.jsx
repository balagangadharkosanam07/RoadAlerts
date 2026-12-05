import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Login | Road Alerts';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(email, password, false);
      navigate(user.role === 'official' ? '/official' : '/citizen');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card">
        <h1 className="page-title">Citizen &amp; Official Login</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Sign in to report road problems, vote on alerts, or publish official advisories.
        </p>

        {error && (
          <div className="banner banner--danger" role="alert">
            <div className="banner-body">
              <p className="banner-text">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                id="login-password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn--primary" disabled={busy}>
            <LogIn size={16} aria-hidden="true" />
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginBlockStart: '1rem', fontSize: '0.85rem', display: 'grid', gap: '0.35rem' }}>
          <Link to="/forgot-password">Forgot password?</Link>
          <span>
            New commuter? <Link to="/register/citizen">Register as Citizen</Link>
          </span>
          <span>
            Government department staff? <Link to="/register/official">Official Registration</Link>
          </span>
          <span>
            System Administrator? <Link to="/admin/login">Admin Login</Link>
          </span>
        </div>
      </section>
    </div>
  );
}
