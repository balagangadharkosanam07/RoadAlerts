import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, User } from 'lucide-react';
import PasswordInput from '../../components/common/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function RegisterPage({ defaultType = 'citizen' }) {
  const { registerCitizen, registerOfficial } = useAuth();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState(defaultType);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    city: 'Vijayawada',
    area: '',
    department_id: '',
    official_role: '',
    employee_badge_id: '',
    password: '',
    confirm_password: '',
    acceptTerms: false
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAccountType(defaultType);
  }, [defaultType]);

  useEffect(() => {
    document.title = 'Register | Road Alerts';
    api
      .get('/meta/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (form.password !== form.confirm_password) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (!form.acceptTerms) {
      setError('Please accept the terms and conditions to continue.');
      return;
    }

    setBusy(true);
    try {
      if (accountType === 'citizen') {
        await registerCitizen({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          city: form.city,
          area: form.area,
          password: form.password
        });
        navigate('/citizen');
      } else {
        const res = await registerOfficial({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          city: form.city,
          area: form.area,
          department_id: form.department_id,
          official_role: form.official_role,
          employee_badge_id: form.employee_badge_id,
          password: form.password
        });
        setSuccessMsg(
          res.message ||
            'Registration submitted. An Administrator must verify and approve your official account before login.'
        );
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="card auth-card auth-card--wide">
        <h1 className="page-title">Create Your Account</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Select your role and complete the registration details below.
        </p>

        {!successMsg ? (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
            <div className="role-selector" role="group" aria-label="Select registration account type">
              <button
                type="button"
                className={`role-selector-btn ${accountType === 'citizen' ? 'is-selected' : ''}`}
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

            <div className="form-section-label">Personal &amp; Location Details</div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="reg-name">Full Name *</label>
                <input
                  id="reg-name"
                  className="input"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                  placeholder={accountType === 'citizen' ? 'e.g., Priya Sharma' : 'e.g., Ramesh Kumar'}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-phone">Phone Number *</label>
                <input
                  id="reg-phone"
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="reg-email">
                {accountType === 'official' ? 'Official Email Address *' : 'Email Address *'}
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                placeholder={accountType === 'official' ? 'name@ap.gov.in' : 'you@example.com'}
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="reg-city">City / District *</label>
                <input
                  id="reg-city"
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                  placeholder="e.g., Vijayawada or Guntur"
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-area">Area / Locality *</label>
                <input
                  id="reg-area"
                  className="input"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  required
                  placeholder="e.g., Benz Circle, Nambur, Patamata"
                />
              </div>
            </div>

            {accountType === 'official' && (
              <>
                <div className="form-section-label">Official Department Details</div>

                <div className="field">
                  <label className="field-label" htmlFor="reg-dept">Government Department *</label>
                  <select
                    id="reg-dept"
                    className="select"
                    value={form.department_id}
                    onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                    required
                  >
                    <option value="">Select department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label className="field-label" htmlFor="reg-role">Official Role / Designation *</label>
                    <input
                      id="reg-role"
                      className="input"
                      value={form.official_role}
                      onChange={(e) => setForm({ ...form, official_role: e.target.value })}
                      required
                      placeholder="e.g., Assistant Executive Engineer"
                    />
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="reg-badge">Employee / Badge ID *</label>
                    <input
                      id="reg-badge"
                      className="input"
                      value={form.employee_badge_id}
                      onChange={(e) => setForm({ ...form, employee_badge_id: e.target.value })}
                      required
                      placeholder="e.g., AP-MUN-1042"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-section-label">Account Security</div>

            <div className="form-grid">
              <div className="field">
                <label className="field-label" htmlFor="reg-pass">Password *</label>
                <PasswordInput
                  id="reg-pass"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters"
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="reg-confirm-pass">Confirm Password *</label>
                <PasswordInput
                  id="reg-confirm-pass"
                  value={form.confirm_password}
                  onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                  required
                  minLength={8}
                  placeholder="Re-enter password"
                />
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem',
                fontSize: '0.85rem',
                color: 'var(--color-text-muted)',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                style={{ marginTop: '0.2rem' }}
              />
              <span>
                I confirm my registration details are accurate and agree to follow civic road
                reporting guidelines.
              </span>
            </label>

            <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>
              {busy
                ? 'Creating Account...'
                : accountType === 'citizen'
                  ? 'Create Citizen Account'
                  : 'Submit Official Registration'}
            </button>
          </form>
        ) : (
          <div className="banner banner--success" role="status">
            <div className="banner-body" style={{ display: 'grid', gap: '0.6rem' }}>
              <strong className="banner-title">Official Registration Received!</strong>
              <p className="banner-text">{successMsg}</p>
              <div>
                <Link to="/login" className="btn btn--primary btn--sm">
                  Proceed to Login
                </Link>
              </div>
            </div>
          </div>
        )}

        <hr className="divider" />
        <p className="muted" style={{ margin: 0, fontSize: '0.86rem', textAlign: 'center' }}>
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </section>
    </div>
  );
}
