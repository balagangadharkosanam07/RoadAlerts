import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Megaphone } from 'lucide-react';
import MapView from '../../components/alerts/MapView';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';

export default function CreateAnnouncementPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (coords.latitude === '' || coords.longitude === '') {
      setError('Please click on the map to select the affected road coordinates.');
      return;
    }
    if (!imageFile) {
      setError('Mandatory image evidence is required for official announcements.');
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
        <div>
          <h1 className="page-title">Publish Official Road Announcement</h1>
          <p className="page-description">
            Secondary Alerts become active immediately with optional UTC expiry.
          </p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="ann-title">Announcement Title</label>
            <input
              id="ann-title"
              className="input"
              type="text"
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
            <label htmlFor="ann-area">Area</label>
            <input
              id="ann-area"
              className="input"
              type="text"
              value={form.area}
              onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="field" style={{ marginBlockStart: '0.9rem' }}>
          <label htmlFor="ann-desc">Official Description &amp; Diversion Instructions</label>
          <textarea
            id="ann-desc"
            className="textarea"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            required
          />
        </div>

        <div style={{ marginBlockStart: '0.9rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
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

        <div className="field" style={{ marginBlockStart: '0.9rem' }}>
          <label htmlFor="ann-img">Official Image Evidence (JPG, PNG, WebP)</label>
          <input
            id="ann-img"
            className="input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            required
          />
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Official announcement evidence preview"
              style={{ maxInlineSize: '320px', borderRadius: 'var(--radius-md)', marginTop: '0.5rem' }}
            />
          )}
        </div>

        <div style={{ marginBlockStart: '1rem' }}>
          <div className="form-grid" style={{ marginBlockEnd: '0.85rem' }}>
            <div className="field">
              <label htmlFor="ann-lat">Latitude (Filled automatically from map)</label>
              <input
                id="ann-lat"
                className="input mono"
                type="text"
                value={coords.latitude}
                placeholder="Click on map to fill"
                readOnly
                required
              />
            </div>
            <div className="field">
              <label htmlFor="ann-lng">Longitude (Filled automatically from map)</label>
              <input
                id="ann-lng"
                className="input mono"
                type="text"
                value={coords.longitude}
                placeholder="Click on map to fill"
                readOnly
                required
              />
            </div>
          </div>
          <MapView mode="picker" selectedCoords={coords} onSelectCoords={setCoords} />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--green" disabled={busy}>
            <Megaphone size={16} aria-hidden="true" />
            {busy ? 'Publishing…' : 'Publish Official Announcement'}
          </button>
        </div>
      </form>
    </div>
  );
}
