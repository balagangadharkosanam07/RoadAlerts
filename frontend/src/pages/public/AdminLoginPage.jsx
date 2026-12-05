import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import PasswordInput from '../../components/common/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function AdminLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Administrator Login | Road Alerts';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password, true);
      navigate('/admin');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid administrator credentials.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card">
        <span className="badge badge--red" style={{ marginBlockEnd: '0.6rem' }}>
          <Shield size={13} aria-hidden="true" />
          Restricted Portal
        </span>
        <h1 className="page-title">Administrator Login</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Dedicated sign-in for system governance, official approvals, and IoT management.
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
            <label htmlFor="admin-email">Administrator Email</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <PasswordInput
              id="admin-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Verifying…' : 'Sign In as Administrator'}
          </button>
        </form>

        <p className="muted" style={{ marginBlockStart: '1rem', marginBlockEnd: 0, fontSize: '0.86rem', textAlign: 'center' }}>
          <Link to="/login">Citizen / Official Login</Link>
        </p>
      </section>
    </div>
  );
}
