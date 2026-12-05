import { useCallback, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../../services/api';

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [error, setError] = useState('');

  const loadDepartments = useCallback(async () => {
    try {
      const res = await api.get('/admin/departments');
      setDepartments(res.data.departments || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    document.title = 'Department Management | Road Alerts Admin';
    loadDepartments();
  }, [loadDepartments]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/departments', form);
      setForm({ name: '', code: '', description: '' });
      await loadDepartments();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const toggleDept = async (dept) => {
    try {
      await api.patch(`/admin/departments/${dept.id}`, { is_active: !dept.is_active });
      await loadDepartments();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Department Management</h1>
          <p className="page-description">Configure authorized government departments dynamically.</p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      <form className="card" onSubmit={handleCreate} style={{ marginBlockEnd: '1.25rem' }}>
        <h2 className="panel-title" style={{ marginBlockEnd: '0.75rem' }}>
          Add Department
        </h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="dept-name">Department Name</label>
            <input
              id="dept-name"
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dept-code">Code</label>
            <input
              id="dept-code"
              className="input mono"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="dept-desc">Description</label>
            <input
              id="dept-desc"
              className="input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Add Department
          </button>
        </div>
      </form>

      <div className="card-grid">
        {departments.map((d) => (
          <article key={d.id} className="card">
            <div className="panel-header" style={{ marginBlockEnd: '0.35rem' }}>
              <strong>{d.name}</strong>
              <span className={`badge ${d.is_active ? 'badge--green' : 'badge--neutral'}`}>
                {d.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="panel-subtitle mono">{d.code}</p>
            {d.description && <p style={{ fontSize: '0.85rem' }}>{d.description}</p>}
            <button type="button" className="btn btn--sm" onClick={() => toggleDept(d)}>
              {d.is_active ? 'Disable' : 'Enable'}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
