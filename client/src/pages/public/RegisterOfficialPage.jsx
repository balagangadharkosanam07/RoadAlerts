import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function RegisterOfficialPage() {
  const { registerOfficial } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    department_id: '',
    employee_badge_id: '',
    proof_note: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Government Official Registration | Road Alerts';
    api
      .get('/meta/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await registerOfficial(form);
      setSuccessMsg(
        res.message ||
          'Registration submitted. An Administrator must verify and approve your account before login.'
      );
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card" style={{ maxInlineSize: '540px' }}>
        <span className="badge badge--green" style={{ marginBlockEnd: '0.5rem' }}>
          Requires Administrator Verification
        </span>
        <h1 className="page-title">Government Official Registration</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Selecting a department does not grant official privileges automatically; an
          Administrator must approve your verification request.
        </p>

        {error && (
          <div className="banner banner--danger" role="alert">
            <div className="banner-body">
              <p className="banner-text">{error}</p>
            </div>
          </div>
        )}

        {successMsg ? (
          <div className="banner banner--success" role="status">
            <div className="banner-body">
              <div>
                <p className="banner-title">Application Submitted</p>
                <p className="banner-text">{successMsg}</p>
              </div>
            </div>
            <Link to="/login" className="btn btn--sm">
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
            <div className="field">
              <label htmlFor="off-name">Full Name</label>
              <input
                id="off-name"
                className="input"
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="off-email">Official Email</label>
              <input
                id="off-email"
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="off-dept">Government Department</label>
              <select
                id="off-dept"
                className="select"
                value={form.department_id}
                onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}
                required
              >
                <option value="">Select Department…</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="off-badge">Employee / Badge ID</label>
              <input
                id="off-badge"
                className="input"
                type="text"
                value={form.employee_badge_id}
                onChange={(e) => setForm((f) => ({ ...f, employee_badge_id: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="off-note">Verification Notes / Office Location</label>
              <textarea
                id="off-note"
                className="textarea"
                style={{ minBlockSize: '76px' }}
                value={form.proof_note}
                onChange={(e) => setForm((f) => ({ ...f, proof_note: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="off-pass">Password (8+ characters)</label>
              <input
                id="off-pass"
                className="input"
                type="password"
                minLength={8}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                required
              />
            </div>

            <button type="submit" className="btn btn--green" disabled={busy}>
              {busy ? 'Submitting Request…' : 'Submit Official Application'}
            </button>
          </form>
        )}

        <div style={{ marginBlockStart: '1rem', fontSize: '0.85rem' }}>
          Already approved? <Link to="/login">Sign In</Link>
        </div>
      </section>
    </div>
  );
}
