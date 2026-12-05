import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Filter, Map, MapPin, RotateCcw, Search } from 'lucide-react';
import AlertCard from '../../components/alerts/AlertCard';
import MapView from '../../components/alerts/MapView';
import { api, getApiErrorMessage } from '../../services/api';
import { supabase } from '../../services/supabaseClient';

const DEFAULT_FILTERS = {
  search: '',
  status: 'active',
  category_id: '',
  department_id: '',
  severity: '',
  date_from: '',
  date_to: '',
  sort: 'newest',
  page: 1
};

export default function PublicAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMap, setShowMap] = useState(false);

  // Applied filter state
  const [selectedSources, setSelectedSources] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [userCoords, setUserCoords] = useState(null);

  // Filter screen toggle & draft state (only committed on Apply)
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftSources, setDraftSources] = useState([]);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [draftUserCoords, setDraftUserCoords] = useState(null);

  useEffect(() => {
    document.title = 'Road Alerts Feed | Road Alerts';
    Promise.all([api.get('/meta/categories'), api.get('/meta/departments')])
      .then(([catRes, deptRes]) => {
        setCategories(catRes.data.categories || []);
        setDepartments(deptRes.data.departments || []);
      })
      .catch(() => {});
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = selectedSources.length;
    if (filters.search.trim()) count += 1;
    if (filters.status !== 'active') count += 1;
    if (filters.category_id) count += 1;
    if (filters.department_id) count += 1;
    if (filters.severity) count += 1;
    if (filters.date_from) count += 1;
    if (filters.date_to) count += 1;
    if (filters.sort !== 'newest') count += 1;
    return count;
  }, [selectedSources, filters]);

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

  const openFilterPanel = () => {
    setDraftSources([...selectedSources]);
    setDraftFilters({ ...filters });
    setDraftUserCoords(userCoords);
    setIsFilterOpen(true);
  };

  const handleBackFromFilters = () => {
    setIsFilterOpen(false);
  };

  const toggleDraftSource = (source) => {
    setDraftSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    );
  };

  const requestDraftLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraftUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setDraftFilters((f) => ({ ...f, sort: 'nearest' }));
      },
      () => {}
    );
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setSelectedSources([...draftSources]);
    setFilters({ ...draftFilters, page: 1 });
    setUserCoords(draftUserCoords);
    setIsFilterOpen(false);
  };

  const handleResetDraft = () => {
    setDraftSources([]);
    setDraftFilters(DEFAULT_FILTERS);
    setDraftUserCoords(null);
  };

  const clearAllApplied = () => {
    setSelectedSources([]);
    setFilters(DEFAULT_FILTERS);
    setUserCoords(null);
  };

  if (isFilterOpen) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--sm" onClick={handleBackFromFilters}>
              <ArrowLeft size={15} aria-hidden="true" />
              Back
            </button>
            <div>
              <h1 className="page-title">Filter Road Alerts</h1>
              <p className="page-description">
                Choose options across categories below and click Apply.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleApplyFilters} className="filter-panel-sections">
          {/* Category 1: Alert Source */}
          <section className="filter-section" aria-labelledby="flt-cat-source">
            <h2 id="flt-cat-source" className="filter-section-title">
              1. Alert Source Category
            </h2>
            <div className="filter-tabs" role="group" aria-label="Alert source categories" style={{ marginBlockEnd: 0 }}>
              <button
                type="button"
                className={`filter-tab ${draftSources.includes('iot') ? 'is-active-iot' : ''}`}
                aria-pressed={draftSources.includes('iot')}
                onClick={() => toggleDraftSource('iot')}
              >
                Primary · IoT Alerts
              </button>
              <button
                type="button"
                className={`filter-tab ${
                  draftSources.includes('government') ? 'is-active-government' : ''
                }`}
                aria-pressed={draftSources.includes('government')}
                onClick={() => toggleDraftSource('government')}
              >
                Secondary · Government Alerts
              </button>
              <button
                type="button"
                className={`filter-tab ${draftSources.includes('citizen') ? 'is-active-citizen' : ''}`}
                aria-pressed={draftSources.includes('citizen')}
                onClick={() => toggleDraftSource('citizen')}
              >
                Public · Citizen Reports
              </button>
            </div>
          </section>

          {/* Category 2: Search & Feed Status */}
          <section className="filter-section" aria-labelledby="flt-cat-search">
            <h2 id="flt-cat-search" className="filter-section-title">
              2. Search &amp; Alert Status
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="flt-search">Keyword (Title, Road, or Area)</label>
                <input
                  id="flt-search"
                  className="input"
                  type="search"
                  placeholder="e.g., Benz Circle, MG Road, waterlogging…"
                  value={draftFilters.search}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, search: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="flt-status">Alert Status</label>
                <select
                  id="flt-status"
                  className="select"
                  value={draftFilters.status}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  <option value="active">Active Alerts (Default)</option>
                  <option value="history">Historical (Resolved &amp; Expired)</option>
                  <option value="resolved">Resolved Only</option>
                </select>
              </div>
            </div>
          </section>

          {/* Category 3: Issue Type & Department */}
          <section className="filter-section" aria-labelledby="flt-cat-type">
            <h2 id="flt-cat-type" className="filter-section-title">
              3. Issue Type &amp; Government Department
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="flt-category">Issue Category</label>
                <select
                  id="flt-category"
                  className="select"
                  value={draftFilters.category_id}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, category_id: e.target.value }))
                  }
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
                  value={draftFilters.department_id}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, department_id: e.target.value }))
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
            </div>
          </section>

          {/* Category 4: Severity & Date Range */}
          <section className="filter-section" aria-labelledby="flt-cat-sev">
            <h2 id="flt-cat-sev" className="filter-section-title">
              4. Severity &amp; Date Range
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="flt-severity">Severity Level</label>
                <select
                  id="flt-severity"
                  className="select"
                  value={draftFilters.severity}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, severity: e.target.value }))
                  }
                >
                  <option value="">Any Severity</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="flt-from">From Date</label>
                <input
                  id="flt-from"
                  className="input"
                  type="date"
                  value={draftFilters.date_from}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, date_from: e.target.value }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="flt-to">To Date</label>
                <input
                  id="flt-to"
                  className="input"
                  type="date"
                  value={draftFilters.date_to}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, date_to: e.target.value }))
                  }
                />
              </div>
            </div>
          </section>

          {/* Category 5: Sorting & Distance */}
          <section className="filter-section" aria-labelledby="flt-cat-sort">
            <h2 id="flt-cat-sort" className="filter-section-title">
              5. Sorting &amp; Proximity
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="flt-sort">Sort Order</label>
                <select
                  id="flt-sort"
                  className="select"
                  value={draftFilters.sort}
                  onChange={(e) =>
                    setDraftFilters((f) => ({ ...f, sort: e.target.value }))
                  }
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="severity">Highest Severity</option>
                  {draftUserCoords && <option value="nearest">Nearest to Me</option>}
                </select>
              </div>

              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={requestDraftLocation}>
                  <MapPin size={15} aria-hidden="true" />
                  {draftUserCoords ? 'Location Enabled (Nearest Ready)' : 'Use My Location'}
                </button>
              </div>
            </div>
          </section>

          <div className="form-actions" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={handleBackFromFilters}>
                <ArrowLeft size={15} aria-hidden="true" />
                Back
              </button>
              <button type="button" className="btn" onClick={handleResetDraft}>
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
            <button type="submit" className="btn btn--primary">
              <Check size={16} aria-hidden="true" />
              Apply Filters
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Road Alerts</h1>
          <p className="page-description">
            Active IoT waterlogging alerts, official government announcements, and citizen reports.
          </p>
        </div>

        <div className="page-actions">
          <button type="button" className="btn btn--primary" onClick={openFilterPanel}>
            <Filter size={16} aria-hidden="true" />
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
          <button type="button" className="btn" onClick={() => setShowMap((s) => !s)}>
            <Map size={16} aria-hidden="true" />
            {showMap ? 'Hide Map' : 'Map'}
          </button>
        </div>
      </div>

      {/* Show matched count ONLY when filters are actually active */}
      {activeFilterCount > 0 && (
        <div className="filter-summary-bar" role="status">
          <span>
            {pagination.total} matching {pagination.total === 1 ? 'alert' : 'alerts'} (
            {activeFilterCount} {activeFilterCount === 1 ? 'filter' : 'filters'} active)
          </span>
          <button type="button" className="btn btn--sm" onClick={clearAllApplied}>
            <RotateCcw size={13} aria-hidden="true" />
            Clear Filters
          </button>
        </div>
      )}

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
          <strong>No alerts found</strong>
          <span>
            {activeFilterCount > 0
              ? 'Try adjusting or clearing your active filters.'
              : 'No active road alerts at the moment.'}
          </span>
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
