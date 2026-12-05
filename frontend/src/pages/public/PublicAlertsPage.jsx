import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Map, RotateCcw, Search } from 'lucide-react';
import AlertCard from '../../components/alerts/AlertCard';
import MapView from '../../components/alerts/MapView';
import { api, getApiErrorMessage } from '../../services/api';
import { supabase } from '../../services/supabaseClient';

export default function PublicAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMap, setShowMap] = useState(false);

  const [selectedSources, setSelectedSources] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: 'active',
    category_id: '',
    department_id: '',
    severity: '',
    date_from: '',
    date_to: '',
    sort: 'newest',
    page: 1
  });
  const [userCoords, setUserCoords] = useState(null);

  useEffect(() => {
    document.title = 'Road Alerts Feed | Road Alerts';
    Promise.all([api.get('/meta/categories'), api.get('/meta/departments')])
      .then(([catRes, deptRes]) => {
        setCategories(catRes.data.categories || []);
        setDepartments(deptRes.data.departments || []);
      })
      .catch(() => {});
  }, []);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        ...filters,
        limit: 12
      };
      if (selectedSources.length > 0) {
        params.source = selectedSources.join(',');
      }
      if (userCoords) {
        params.user_lat = userCoords.lat;
        params.user_lng = userCoords.lng;
      }
      const res = await api.get('/alerts', { params });
      setAlerts(res.data.alerts || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load alerts from backend API.'));
    } finally {
      setLoading(false);
    }
  }, [filters, selectedSources, userCoords]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Supabase Realtime updates for alert feed
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase
      .channel('public-alerts-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        fetchAlerts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAlerts]);

  const toggleSource = (source) => {
    setSelectedSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    );
    setFilters((f) => ({ ...f, page: 1 }));
  };

  const requestUserLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setFilters((f) => ({ ...f, sort: 'nearest', page: 1 }));
      },
      () => {}
    );
  };

  const clearFilters = () => {
    setSelectedSources([]);
    setFilters({
      search: '',
      status: 'active',
      category_id: '',
      department_id: '',
      severity: '',
      date_from: '',
      date_to: '',
      sort: 'newest',
      page: 1
    });
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Road Alerts Feed</h1>
          <p className="page-description">
            Browse active IoT waterlogging alerts, official government announcements, and
            verified citizen road reports.
          </p>
        </div>

        <div className="page-actions">
          <button type="button" className="btn" onClick={() => setShowMap((s) => !s)}>
            <Map size={16} aria-hidden="true" />
            {showMap ? 'Hide Map' : 'Show Map'}
          </button>
          <button type="button" className="btn" onClick={requestUserLocation}>
            Sort Nearest to Me
          </button>
          <Link to="/iot-live" className="btn btn--primary">
            Live IoT Sensor
          </Link>
        </div>
      </div>

      {/* Category Source Filter Pills */}
      <div className="filter-tabs" role="group" aria-label="Alert source categories">
        <button
          type="button"
          className={`filter-tab ${selectedSources.includes('iot') ? 'is-active-iot' : ''}`}
          aria-pressed={selectedSources.includes('iot')}
          onClick={() => toggleSource('iot')}
        >
          Primary · IoT Alerts
        </button>
        <button
          type="button"
          className={`filter-tab ${
            selectedSources.includes('government') ? 'is-active-government' : ''
          }`}
          aria-pressed={selectedSources.includes('government')}
          onClick={() => toggleSource('government')}
        >
          Secondary · Government Alerts
        </button>
        <button
          type="button"
          className={`filter-tab ${selectedSources.includes('citizen') ? 'is-active-citizen' : ''}`}
          aria-pressed={selectedSources.includes('citizen')}
          onClick={() => toggleSource('citizen')}
        >
          Public · Citizen Reports
        </button>
      </div>

      {/* Filter & Search Bar */}
      <section className="card" style={{ marginBlockEnd: '1.25rem' }} aria-label="Search and filter alerts">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="flt-search">Search Title, Road, or Area</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                id="flt-search"
                className="input"
                type="search"
                placeholder="e.g., Benz Circle, MG Road, waterlogging…"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="flt-status">Feed Status</label>
            <select
              id="flt-status"
              className="select"
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            >
              <option value="active">Active Alerts (Default)</option>
              <option value="history">Historical (Resolved &amp; Expired)</option>
              <option value="resolved">Resolved Only</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="flt-category">Issue Category</label>
            <select
              id="flt-category"
              className="select"
              value={filters.category_id}
              onChange={(e) => setFilters((f) => ({ ...f, category_id: e.target.value, page: 1 }))}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="flt-dept">Government Department</label>
            <select
              id="flt-dept"
              className="select"
              value={filters.department_id}
              onChange={(e) =>
                setFilters((f) => ({ ...f, department_id: e.target.value, page: 1 }))
              }
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="flt-severity">Severity</label>
            <select
              id="flt-severity"
              className="select"
              value={filters.severity}
              onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value, page: 1 }))}
            >
              <option value="">Any Severity</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="flt-sort">Sort By</label>
            <select
              id="flt-sort"
              className="select"
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="severity">Highest Severity</option>
              {userCoords && <option value="nearest">Nearest First</option>}
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--sm" onClick={clearFilters}>
            <RotateCcw size={14} aria-hidden="true" />
            Clear All Filters
          </button>
          <span className="muted" style={{ fontSize: '0.82rem' }}>
            <Filter size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
            {pagination.total} matching alerts
          </span>
        </div>
      </section>

      {showMap && (
        <section className="card" style={{ marginBlockEnd: '1.25rem' }}>
          <h2 className="panel-title" style={{ marginBlockEnd: '0.65rem' }}>
            Road Condition Map
          </h2>
          <MapView mode="display" markers={alerts} />
        </section>
      )}

      {error && (
        <div className="banner banner--danger" role="alert">
          <div className="banner-body">
            <div>
              <p className="banner-title">Could not fetch alerts</p>
              <p className="banner-text">{error}</p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status">
          <Search size={24} aria-hidden="true" />
          <strong>Loading road alerts…</strong>
        </div>
      ) : alerts.length === 0 ? (
        <div className="card empty-state">
          <strong>No alerts match your current filters</strong>
          <span>Try clearing filters or switching to Historical alerts.</span>
        </div>
      ) : (
        <>
          <div className="card-grid">
            {alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="form-actions" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn--sm"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </button>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn--sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
