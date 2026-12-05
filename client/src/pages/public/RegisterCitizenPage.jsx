import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function RegisterCitizenPage() {
  const { registerCitizen } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Citizen Registration | Road Alerts';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await registerCitizen(form);
      navigate('/citizen');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card">
        <h1 className="page-title">Citizen Registration</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Create an account to report road problems with photo evidence and vote on alerts.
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
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              className="input"
              type="text"
              autoComplete="name"
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              className="input"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-phone">Phone Number (Optional)</label>
            <input
              id="reg-phone"
              className="input"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="reg-pass">Password (minimum 8 characters)</label>
            <input
              id="reg-pass"
              className="input"
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              required
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Creating Account…' : 'Create Citizen Account'}
          </button>
        </form>

        <div style={{ marginBlockStart: '1rem', fontSize: '0.85rem', display: 'grid', gap: '0.35rem' }}>
          <span>
            Already have an account? <Link to="/login">Sign In</Link>
          </span>
          <span>
            Authorized Government Official? <Link to="/register/official">Apply Here</Link>
          </span>
        </div>
      </section>
    </div>
  );
}
