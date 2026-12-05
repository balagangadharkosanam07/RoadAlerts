import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Megaphone, Trash2 } from 'lucide-react';
import MapView from '../../components/alerts/MapView';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function CreateAnnouncementPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    department_id: user?.department_id || '',
    road_name: '',
    area: '',
    city: 'Vijayawada',
    exact_location: '',
    severity: 'high',
    enableExpiry: false,
    expiresLocal: ''
  });
  const [coords, setCoords] = useState({ latitude: '', longitude: '' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Create Official Announcement | Road Alerts';
    Promise.all([api.get('/meta/categories'), api.get('/meta/departments')])
      .then(([catRes, deptRes]) => {
        setCategories(catRes.data.categories || []);
        setDepartments(deptRes.data.departments || []);
      })
      .catch(() => {});
  }, []);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/official');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, and WebP images are accepted.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      setError('Mandatory image evidence (JPG, PNG, or WebP) is required.');
      return;
    }
    if (coords.latitude === '' || coords.longitude === '') {
      setError('Please click on the map to select the affected road coordinates.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category_id', form.category_id);
      if (form.department_id) fd.append('department_id', form.department_id);
      fd.append('road_name', form.road_name);
      fd.append('area', form.area);
      fd.append('city', form.city);
      fd.append('exact_location', form.exact_location);
      fd.append('severity', form.severity);
      fd.append('latitude', String(coords.latitude));
      fd.append('longitude', String(coords.longitude));
      if (form.enableExpiry && form.expiresLocal) {
        fd.append('expires_at', new Date(form.expiresLocal).toISOString());
      }
      fd.append('image', imageFile);

      await api.post('/announcements', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate('/official/announcements');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn--sm" onClick={handleBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            Back
          </button>
          <div>
            <h1 className="page-title">Publish Official Road Announcement</h1>
            <p className="page-description">
              Complete the three steps below to publish an official Secondary Alert.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <div className="banner-body">
            <p className="banner-text">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="report-form-stack">
        {/* Step 1: Announcement Details */}
        <section className="report-step-card" aria-labelledby="ann-step-1">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              1
            </span>
            <div>
              <h2 id="ann-step-1" className="panel-title">
                Announcement Details
              </h2>
              <p className="panel-subtitle">
                Specify the advisory title, category, severity, and optional expiry.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="ann-title">Announcement Title</label>
              <input
                id="ann-title"
                className="input"
                type="text"
                placeholder="e.g., Traffic Diversion on MG Road"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ann-cat">Category</label>
              <select
                id="ann-cat"
                className="select"
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                required
              >
                <option value="">Select Category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ann-dept">Department</label>
              <select
                id="ann-dept"
                className="select"
                value={form.department_id}
                disabled={user?.role === 'official'}
                onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))}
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
              <label htmlFor="ann-sev">Severity</label>
              <select
                id="ann-sev"
                className="select"
                value={form.severity}
                onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="field" style={{ marginBlockStart: '0.9rem' }}>
            <label htmlFor="ann-desc">Official Description &amp; Diversion Instructions</label>
            <textarea
              id="ann-desc"
              className="textarea"
              placeholder="Provide alternate routes, timings, or safety instructions…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </div>

          <div style={{ marginBlockStart: '0.9rem' }}>
            <label
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
            >
              <input
                type="checkbox"
                checked={form.enableExpiry}
                onChange={(e) => setForm((f) => ({ ...f, enableExpiry: e.target.checked }))}
              />
              Set Optional Expiry Date &amp; Time
            </label>
            {form.enableExpiry && (
              <div className="field" style={{ maxInlineSize: '280px', marginTop: '0.5rem' }}>
                <label htmlFor="ann-expiry">Expires At (Local Time → Stored as UTC)</label>
                <input
                  id="ann-expiry"
                  className="input"
                  type="datetime-local"
                  value={form.expiresLocal}
                  onChange={(e) => setForm((f) => ({ ...f, expiresLocal: e.target.value }))}
                  required
                />
              </div>
            )}
          </div>
        </section>

        {/* Step 2: Official Image Evidence */}
        <section className="report-step-card" aria-labelledby="ann-step-2">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              2
            </span>
            <div>
              <h2 id="ann-step-2" className="panel-title">
                Official Image Evidence (Mandatory)
              </h2>
              <p className="panel-subtitle">JPG, PNG, or WebP image up to 5 MB.</p>
            </div>
          </div>

          {!imagePreview ? (
            <label htmlFor="ann-img" className="upload-dropzone">
              <Camera size={28} color="var(--color-green-700)" aria-hidden="true" />
              <strong>Click to upload official notice or site photo</strong>
              <span className="field-hint">Only JPG, PNG, or WebP images are accepted</span>
              <input
                ref={fileInputRef}
                id="ann-img"
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
              />
            </label>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
              <img
                src={imagePreview}
                alt="Official announcement evidence preview"
                style={{
                  inlineSize: '100%',
                  maxInlineSize: '360px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)'
                }}
              />
              <button type="button" className="btn btn--danger btn--sm" onClick={handleRemoveImage}>
                <Trash2 size={14} aria-hidden="true" />
                Remove Photo
              </button>
            </div>
          )}
        </section>

        {/* Step 3: Road Location & Map Pin */}
        <section className="report-step-card" aria-labelledby="ann-step-3">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              3
            </span>
            <div>
              <h2 id="ann-step-3" className="panel-title">
                Road Location &amp; Map Coordinates
              </h2>
              <p className="panel-subtitle">
                Enter road details and click on the map to fill Latitude and Longitude automatically.
              </p>
            </div>
          </div>

          <div className="form-grid" style={{ marginBlockEnd: '0.9rem' }}>
            <div className="field">
              <label htmlFor="ann-road">Road Name</label>
              <input
                id="ann-road"
                className="input"
                type="text"
                value={form.road_name}
                onChange={(e) => setForm((f) => ({ ...f, road_name: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ann-area">Area / Locality</label>
              <input
                id="ann-area"
                className="input"
                type="text"
                value={form.area}
                onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ann-city">City</label>
              <input
                id="ann-city"
                className="input"
                type="text"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ann-lat">Latitude (Map-only)</label>
              <input
                id="ann-lat"
                className="input mono"
                type="text"
                value={coords.latitude}
                placeholder="Click map to fill"
                readOnly
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ann-lng">Longitude (Map-only)</label>
              <input
                id="ann-lng"
                className="input mono"
                type="text"
                value={coords.longitude}
                placeholder="Click map to fill"
                readOnly
                required
              />
            </div>
          </div>

          <MapView mode="picker" selectedCoords={coords} onSelectCoords={setCoords} />
        </section>

        <div className="form-actions" style={{ justifyContent: 'space-between', marginBlockStart: 0 }}>
          <button type="button" className="btn" onClick={handleBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn--green" disabled={busy}>
            <Megaphone size={16} aria-hidden="true" />
            {busy ? 'Publishing…' : 'Publish Official Announcement'}
          </button>
        </div>
      </form>
    </div>
  );
}
