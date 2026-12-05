import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, UploadCloud } from 'lucide-react';
import MapView from '../../components/alerts/MapView';
import { api, getApiErrorMessage } from '../../services/api';

export default function CreateReportPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category_id: '',
    custom_category_detail: '',
    description: '',
    road_name: '',
    area: '',
    city: 'Vijayawada',
    exact_location: '',
    severity: 'medium'
  });
  const [coords, setCoords] = useState({ latitude: '', longitude: '' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [duplicates, setDuplicates] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Report Road Problem | Road Alerts';
    api
      .get('/meta/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  // Check duplicate proximity candidates when category & coords change
  useEffect(() => {
    if (!form.category_id || !coords.latitude || !coords.longitude) return;
    api
      .get('/alerts/duplicates/check', {
        params: {
          category_id: form.category_id,
          latitude: coords.latitude,
          longitude: coords.longitude
        }
      })
      .then((res) => setDuplicates(res.data.candidates || []))
      .catch(() => setDuplicates([]));
  }, [form.category_id, coords.latitude, coords.longitude]);

  const selectedCategory = categories.find((c) => c.id === form.category_id);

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
      setError('Please click on the map to select the exact road location coordinates.');
      return;
    }
    if (!imageFile) {
      setError('Mandatory image evidence (JPG, PNG, or WebP) is required.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('latitude', String(coords.latitude));
      fd.append('longitude', String(coords.longitude));
      fd.append('image', imageFile);

      await api.post('/reports', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate('/citizen/reports');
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
          <h1 className="page-title">Report a Road Problem</h1>
          <p className="page-description">
            Submit photo evidence and select the exact location on the map. Your report publishes
            immediately to the active Road Alerts feed.
          </p>
        </div>
      </div>

      {error && (
        <div className="banner banner--danger" role="alert">
          <p className="banner-text">{error}</p>
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="banner banner--warning" role="status">
          <div className="banner-body">
            <div>
              <p className="banner-title">Similar Nearby Report Already Exists</p>
              <p className="banner-text">
                {duplicates[0].title} ({Math.round(duplicates[0].distance_meters)}m away). You may
                still submit your own photo evidence if needed.
              </p>
            </div>
          </div>
        </div>
      )}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="rep-title">Issue Title</label>
            <input
              id="rep-title"
              className="input"
              type="text"
              placeholder="e.g., Heavy waterlogging near Benz Circle"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="rep-cat">Issue Category</label>
            <select
              id="rep-cat"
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
            <label htmlFor="rep-severity">Estimated Severity</label>
            <select
              id="rep-severity"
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
            <label htmlFor="rep-road">Road Name</label>
            <input
              id="rep-road"
              className="input"
              type="text"
              value={form.road_name}
              onChange={(e) => setForm((f) => ({ ...f, road_name: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="rep-area">Area / Locality</label>
            <input
              id="rep-area"
              className="input"
              type="text"
              value={form.area}
              onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="rep-city">City</label>
            <input
              id="rep-city"
              className="input"
              type="text"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              required
            />
          </div>
        </div>

        {selectedCategory?.requires_custom_detail && (
          <div className="field" style={{ marginBlockStart: '0.9rem' }}>
            <label htmlFor="rep-other">Custom Problem Description (Required for Other)</label>
            <input
              id="rep-other"
              className="input"
              type="text"
              value={form.custom_category_detail}
              onChange={(e) =>
                setForm((f) => ({ ...f, custom_category_detail: e.target.value }))
              }
              required
            />
          </div>
        )}

        <div className="field" style={{ marginBlockStart: '0.9rem' }}>
          <label htmlFor="rep-desc">Description &amp; Exact Landmark Details</label>
          <textarea
            id="rep-desc"
            className="textarea"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            required
          />
        </div>

        <div className="field" style={{ marginBlockStart: '0.9rem' }}>
          <label htmlFor="rep-img">
            <Camera size={15} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
            Photo Evidence (JPG, PNG, or WebP only, max 5 MB)
          </label>
          <input
            id="rep-img"
            className="input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            required
          />
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Selected road issue preview"
              style={{
                maxInlineSize: '320px',
                borderRadius: 'var(--radius-md)',
                marginTop: '0.5rem'
              }}
            />
          )}
        </div>

        <div style={{ marginBlockStart: '1rem' }}>
          <div className="form-grid" style={{ marginBlockEnd: '0.85rem' }}>
            <div className="field">
              <label htmlFor="rep-lat">Latitude (Filled automatically from map)</label>
              <input
                id="rep-lat"
                className="input mono"
                type="text"
                value={coords.latitude}
                placeholder="Click on map to fill"
                readOnly
                required
              />
            </div>
            <div className="field">
              <label htmlFor="rep-lng">Longitude (Filled automatically from map)</label>
              <input
                id="rep-lng"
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
          <button type="submit" className="btn btn--orange" disabled={busy}>
            <UploadCloud size={16} aria-hidden="true" />
            {busy ? 'Publishing Report…' : 'Publish Road Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
