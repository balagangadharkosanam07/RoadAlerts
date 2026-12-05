import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, LogIn, User } from 'lucide-react';
import PasswordInput from '../../components/common/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function LoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      if (user.role !== accountType) {
        await logout();
        setError(
          `This email belongs to a ${user.role === 'official' ? 'Government Official' : 'Citizen'} account. Please select "${
            user.role === 'official' ? 'Government Official' : 'Citizen'
          }" above to sign in.`
        );
        return;
      }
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
        <h1 className="page-title">Sign In to Road Alerts</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Choose your account type to continue.
        </p>

        <div className="role-selector" role="group" aria-label="Select account type">
          <button
            type="button"
            className={`role-selector-btn ${accountType === 'citizen' ? 'is-selected' : ''}`}
            aria-pressed={accountType === 'citizen'}
            onClick={() => {
              setAccountType('citizen');
              setError('');
            }}
          >
            <User size={16} aria-hidden="true" />
            Citizen
          </button>
          <button
            type="button"
            className={`role-selector-btn ${accountType === 'official' ? 'is-selected' : ''}`}
            aria-pressed={accountType === 'official'}
            onClick={() => {
              setAccountType('official');
              setError('');
            }}
          >
            <Building2 size={16} aria-hidden="true" />
            Government Official
          </button>
        </div>

        {error && (
          <div className="banner banner--danger" role="alert">
            <div className="banner-body">
              <p className="banner-text">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="field">
            <label htmlFor="login-email">
              {accountType === 'official' ? 'Official Email Address' : 'Email Address'}
            </label>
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password" style={{ fontSize: '0.8rem' }}>
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={busy}>
            <LogIn size={16} aria-hidden="true" />
            {busy
              ? 'Signing in…'
              : accountType === 'official'
                ? 'Sign In as Government Official'
                : 'Sign In as Citizen'}
          </button>
        </form>

        <p className="muted" style={{ marginBlockStart: '1rem', marginBlockEnd: 0, fontSize: '0.86rem', textAlign: 'center' }}>
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </p>
      </section>
    </div>
  );
}
