import { useCallback, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../../services/api';
import { formatShortDateTime } from '../../utils/formatters';

export default function AdminUsersPage({ roleFilter = 'citizen', title = 'Citizen Management' }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { role: roleFilter };
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/admin/users', { params });
      setUsers(res.data.users || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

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
          <p className="page-description">Activate or deactivate accounts and review location or department details.</p>
        </div>

        <input
          type="search"
          className="input"
          style={{ maxInlineSize: '280px' }}
          aria-label={`Search ${title}`}
          placeholder="Search name, email, area…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
                  <th scope="col">Email &amp; Phone</th>
                  <th scope="col">Location</th>
                  {roleFilter === 'official' && <th scope="col">Department &amp; Role</th>}
                  {roleFilter === 'official' && <th scope="col">Badge ID</th>}
                  {roleFilter === 'official' && <th scope="col">Approval</th>}
                  <th scope="col">Account Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <th scope="row">{u.full_name}</th>
                    <td data-label="Email & Phone">
                      <div>{u.email}</div>
                      {u.phone && (
                        <div className="muted mono" style={{ fontSize: '0.78rem' }}>
                          {u.phone}
                        </div>
                      )}
                    </td>
                    <td data-label="Location">
                      {u.area ? `${u.area}, ${u.city || 'Vijayawada'}` : u.city || '—'}
                    </td>
                    {roleFilter === 'official' && (
                      <td data-label="Department & Role">
                        <div>{u.department_name || '—'}</div>
                        {u.official_role && (
                          <div className="muted" style={{ fontSize: '0.78rem' }}>
                            {u.official_role}
                          </div>
                        )}
                      </td>
                    )}
                    {roleFilter === 'official' && (
                      <td data-label="Badge ID" className="mono">
                        {u.employee_badge_id || '—'}
                      </td>
                    )}
                    {roleFilter === 'official' && (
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
                    )}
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
