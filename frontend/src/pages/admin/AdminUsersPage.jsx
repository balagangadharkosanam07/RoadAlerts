import { useCallback, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';

export default function AdminUsersPage({ roleFilter = 'citizen', title = 'Citizen Management' }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/users', { params: { role: roleFilter } });
      setUsers(res.data.users || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    document.title = `${title} | Road Alerts Admin`;
    loadUsers();
  }, [title, loadUsers]);

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/status`, { is_active: !u.is_active });
      await loadUsers();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-description">Activate or deactivate accounts and verify status.</p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <strong>Loading users…</strong>
        </div>
      ) : users.length === 0 ? (
        <div className="card empty-state">
          <strong>No accounts found</strong>
        </div>
      ) : (
        <div className="card">
          <div tabIndex={0} role="region" aria-label={title} className="table-wrapper">
            <table className="data-table">
              <caption>{title}</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  {roleFilter === 'official' && <th scope="col">Department</th>}
                  <th scope="col">Approval</th>
                  <th scope="col">Account Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <th scope="row">{u.full_name}</th>
                    <td data-label="Email">{u.email}</td>
                    {roleFilter === 'official' && (
                      <td data-label="Department">{u.department_name || '—'}</td>
                    )}
                    <td data-label="Approval">
                      <span
                        className={`badge ${
                          u.approval_status === 'approved'
                            ? 'badge--green'
                            : u.approval_status === 'pending'
                              ? 'badge--amber'
                              : 'badge--red'
                        }`}
                      >
                        {u.approval_status}
                      </span>
                    </td>
                    <td data-label="Account Status">
                      <span className={`badge ${u.is_active ? 'badge--blue' : 'badge--neutral'}`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td data-label="Joined">{formatShortDateTime(u.created_at)}</td>
                    <td data-label="Action">
                      <button
                        type="button"
                        className={`btn btn--sm ${u.is_active ? 'btn--danger' : 'btn--green'}`}
                        onClick={() => toggleActive(u)}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
