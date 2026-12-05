import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, User } from 'lucide-react';
import PasswordInput from '../../components/common/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function RegisterPage({ defaultType = 'citizen' }) {
  const { registerCitizen, registerOfficial } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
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

  const handleNextStep = (e) => {
    e.preventDefault();
    setError('');
    if (!form.full_name.trim() || !form.email.trim() || !form.area.trim() || !form.city.trim()) {
      setError('Please fill in your full name, email, city, and area/locality.');
      return;
    }
    setStep(2);
  };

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
      <section className="card auth-card" style={{ maxInlineSize: '600px' }}>
        <h1 className="page-title">Create Your Account</h1>
        <p className="page-description" style={{ marginBlockEnd: '1rem' }}>
          Choose your account type and complete two quick steps.
        </p>

        {!successMsg && (
          <>
            <div className="role-selector" role="group" aria-label="Select registration account type">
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

            <div className="register-steps" aria-label="Registration progress">
              <div className={`register-step-pill ${step === 1 ? 'is-active' : 'is-done'}`}>
                <span>{step > 1 ? <Check size={14} aria-hidden="true" /> : '1.'}</span>
                <span>Personal &amp; Location</span>
              </div>
              <div className={`register-step-pill ${step === 2 ? 'is-active' : ''}`}>
                <span>2.</span>
                <span>
                  {accountType === 'official' ? 'Department & Password' : 'Password & Confirm'}
                </span>
              </div>
            </div>
          </>
        )}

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
        ) : step === 1 ? (
          <form onSubmit={handleNextStep} style={{ display: 'grid', gap: '0.9rem' }}>
            <div className="form-grid">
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
                <label htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone"
                  className="input"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g., 9876543210"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="reg-email">
                {accountType === 'official' ? 'Official Email Address' : 'Email Address'}
              </label>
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

            <div className="form-grid">
              <div className="field">
                <label htmlFor="reg-city">City</label>
                <input
                  id="reg-city"
                  className="input"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reg-area">Area / Locality</label>
                <input
                  id="reg-area"
                  className="input"
                  type="text"
                  placeholder="e.g., Benz Circle, Nambur"
                  value={form.area}
                  onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn--primary">
              Continue
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            {accountType === 'official' && (
              <>
                <div className="banner banner--info" role="note" style={{ marginBlockEnd: 0 }}>
                  <div className="banner-body">
                    <p className="banner-text" style={{ margin: 0 }}>
                      Official accounts require Administrator approval before signing in.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="off-dept">Department</label>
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
                    <label htmlFor="off-role">Official Role / Designation</label>
                    <input
                      id="off-role"
                      className="input"
                      type="text"
                      placeholder="e.g., Traffic Inspector"
                      value={form.official_role}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, official_role: e.target.value }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="off-badge">Employee / Badge ID</label>
                  <input
                    id="off-badge"
                    className="input"
                    type="text"
                    value={form.employee_badge_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, employee_badge_id: e.target.value }))
                    }
                    required
                  />
                </div>
              </>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="reg-pass">Password (8+ characters)</label>
                <PasswordInput
                  id="reg-pass"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  autoComplete="new-password"
                  minLength={8}
                />
              </div>

              <div className="field">
                <label htmlFor="reg-confirm-pass">Confirm Password</label>
                <PasswordInput
                  id="reg-confirm-pass"
                  value={form.confirm_password}
                  onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                  autoComplete="new-password"
                  minLength={8}
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm((f) => ({ ...f, acceptTerms: e.target.checked }))}
                required
              />
              I agree to the Road Alerts terms of responsible reporting and usage.
            </label>

            <div className="form-actions" style={{ justifyContent: 'space-between', marginBlockStart: 0 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setStep(1);
                  setError('');
                }}
                disabled={busy}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Back
              </button>
              <button
                type="submit"
                className={`btn ${accountType === 'official' ? 'btn--green' : 'btn--primary'}`}
                disabled={busy}
              >
                {busy
                  ? 'Submitting…'
                  : accountType === 'official'
                    ? 'Submit Application'
                    : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        <p
          className="muted"
          style={{ marginBlockStart: '1rem', marginBlockEnd: 0, fontSize: '0.86rem', textAlign: 'center' }}
        >
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </section>
    </div>
  );
}
