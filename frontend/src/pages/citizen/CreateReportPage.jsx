import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Trash2, UploadCloud } from 'lucide-react';
import MapView from '../../components/alerts/MapView';
import { api, getApiErrorMessage } from '../../services/api';

export default function CreateReportPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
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

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/citizen');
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
      setError('Mandatory photo evidence (JPG, PNG, or WebP) is required.');
      return;
    }
    if (coords.latitude === '' || coords.longitude === '') {
      setError('Please click on the map to select the exact road location coordinates.');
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
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn--sm" onClick={handleBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            Back
          </button>
          <div>
            <h1 className="page-title">Report a Road Problem</h1>
            <p className="page-description">
              Complete the three steps below to publish a photo-verified road alert.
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

      {duplicates.length > 0 && (
        <div className="banner banner--warning" role="status">
          <div className="banner-body">
            <div>
              <p className="banner-title">Similar Nearby Report Already Exists</p>
              <p className="banner-text">
                {duplicates[0].title} ({Math.round(duplicates[0].distance_meters)}m away). You may
                still publish your own photo evidence if needed.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="report-form-stack">
        {/* Step 1: Issue Details */}
        <section className="report-step-card" aria-labelledby="step-1-heading">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              1
            </span>
            <div>
              <h2 id="step-1-heading" className="panel-title">
                Issue Details
              </h2>
              <p className="panel-subtitle">Describe the road problem and severity.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rep-title">Issue Title</label>
              <input
                id="rep-title"
                className="input"
                type="text"
                placeholder="e.g., Waterlogging near Benz Circle"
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
            <label htmlFor="rep-desc">Description &amp; Landmark Details</label>
            <textarea
              id="rep-desc"
              className="textarea"
              placeholder="Mention lane blockage, nearby landmark, or hazard depth…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </div>
        </section>

        {/* Step 2: Photo Evidence */}
        <section className="report-step-card" aria-labelledby="step-2-heading">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              2
            </span>
            <div>
              <h2 id="step-2-heading" className="panel-title">
                Photo Evidence (Mandatory)
              </h2>
              <p className="panel-subtitle">JPG, PNG, or WebP image up to 5 MB.</p>
            </div>
          </div>

          {!imagePreview ? (
            <label htmlFor="rep-img" className="upload-dropzone">
              <Camera size={28} color="var(--color-blue-600)" aria-hidden="true" />
              <strong>Click to choose road photo evidence</strong>
              <span className="field-hint">Only JPG, PNG, or WebP images are accepted</span>
              <input
                ref={fileInputRef}
                id="rep-img"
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
                alt="Selected road issue preview"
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
        <section className="report-step-card" aria-labelledby="step-3-heading">
          <div className="report-step-header">
            <span className="report-step-num" aria-hidden="true">
              3
            </span>
            <div>
              <h2 id="step-3-heading" className="panel-title">
                Road Location &amp; Map Coordinates
              </h2>
              <p className="panel-subtitle">
                Enter road details and click on the map to fill Latitude and Longitude automatically.
              </p>
            </div>
          </div>

          <div className="form-grid" style={{ marginBlockEnd: '0.9rem' }}>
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

            <div className="field">
              <label htmlFor="rep-lat">Latitude (Map-only)</label>
              <input
                id="rep-lat"
                className="input mono"
                type="text"
                value={coords.latitude}
                placeholder="Click map to fill"
                readOnly
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rep-lng">Longitude (Map-only)</label>
              <input
                id="rep-lng"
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
          <button type="submit" className="btn btn--orange" disabled={busy}>
            <UploadCloud size={16} aria-hidden="true" />
            {busy ? 'Publishing Report…' : 'Publish Road Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
