import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PasswordInput from '../../components/common/PasswordInput';
import { api, getApiErrorMessage } from '../../services/api';

export default function ForgotResetPasswordPage({ mode = 'forgot' }) {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title =
      mode === 'forgot' ? 'Forgot Password | Road Alerts' : 'Reset Password | Road Alerts';
  }, [mode]);

  const handleForgot = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.devResetToken) setDevToken(res.data.devResetToken);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.post('/auth/reset-password', { token, new_password: newPassword });
      setMessage(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card">
        <h1 className="page-title">
          {mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}
        </h1>

        {error && (
          <div className="banner banner--danger" role="alert" style={{ marginTop: '0.75rem' }}>
            <p className="banner-text">{error}</p>
          </div>
        )}
        {message && (
          <div className="banner banner--success" role="status" style={{ marginTop: '0.75rem' }}>
            <div>
              <p className="banner-text">{message}</p>
              {devToken && (
                <p className="banner-text mono" style={{ wordBreak: 'break-all' }}>
                  Dev Token: {devToken}
                </p>
              )}
            </div>
          </div>
        )}

        {mode === 'forgot' ? (
          <form onSubmit={handleForgot} style={{ display: 'grid', gap: '0.85rem', marginTop: '1rem' }}>
            <div className="field">
              <label htmlFor="fp-email">Registered Email</label>
              <input
                id="fp-email"
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              Request Reset Token
            </button>
            <Link to="/reset-password" style={{ fontSize: '0.85rem' }}>
              Have a reset token? Reset password
            </Link>
          </form>
        ) : (
          <form onSubmit={handleReset} style={{ display: 'grid', gap: '0.85rem', marginTop: '1rem' }}>
            <div className="field">
              <label htmlFor="rp-token">Reset Token</label>
              <input
                id="rp-token"
                className="input mono"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="rp-pass">New Password (8+ chars)</label>
              <PasswordInput
                id="rp-pass"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
              />
            </div>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              Update Password
            </button>
          </form>
        )}

        <div style={{ marginBlockStart: '1rem', fontSize: '0.85rem' }}>
          <Link to="/login">Back to Login</Link>
        </div>
      </section>
    </div>
  );
}
