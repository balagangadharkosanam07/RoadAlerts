import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Droplets, MapPin, Radio, ThumbsDown, ThumbsUp } from 'lucide-react';
import { formatShortDateTime } from '../../utils/formatters';
import {
  getAlertSeverityBadge,
  getAlertSourceMeta,
  getAlertStatusBadge
} from '../../utils/severity';

function getWaterLevelText(alert) {
  if (alert.iot_water_level_cm !== null && alert.iot_water_level_cm !== undefined) {
    const num = Number(alert.iot_water_level_cm);
    if (Number.isFinite(num)) {
      return `${num.toFixed(2)} cm`;
    }
  }
  const match = alert.description?.match(/([\d.]+)\s*cm/i);
  if (match) {
    return `${Number(match[1]).toFixed(2)} cm`;
  }
  return 'Water Detected';
}

export default function AlertCard({ alert }) {
  const sourceMeta = getAlertSourceMeta(alert.source_type);
  const severityMeta = getAlertSeverityBadge(alert.severity);
  const statusMeta = getAlertStatusBadge(alert.status);

  if (alert.source_type === 'iot') {
    const waterLevelText = getWaterLevelText(alert);
    const updatedAt = alert.iot_reading_at || alert.updated_at || alert.created_at;

    return (
      <article className="card alert-card alert-card--iot">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
          <span className={`badge ${sourceMeta.badgeClass}`}>
            <Radio size={12} aria-hidden="true" />
            {sourceMeta.label}
          </span>
          <span className={`badge ${severityMeta.badgeClass}`}>{severityMeta.label}</span>
          <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
          {alert.iot_device_code && (
            <span className="badge badge--neutral mono">{alert.iot_device_code}</span>
          )}
        </div>

        <h3 className="alert-card-title">{alert.title}</h3>

        <div className="iot-level-readout">
          <span className="iot-level-label">
            <Droplets size={16} aria-hidden="true" />
            Water Level
          </span>
          <span className="iot-level-value">{waterLevelText}</span>
        </div>

        <div
          className="status-card-meta"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <MapPin size={14} aria-hidden="true" />
            {alert.road_name}, {alert.area}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={14} aria-hidden="true" />
            Updated {formatShortDateTime(updatedAt)}
            {alert.category_name ? ` · ${alert.category_name}` : ''}
          </span>
        </div>
      </article>
    );
  }

  return (
    <Link to={`/alerts/${alert.id}`} className="alert-card-link">
      <article className={`card alert-card alert-card--${alert.source_type}`}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
          <span className={`badge ${sourceMeta.badgeClass}`}>{sourceMeta.label}</span>
          <span className={`badge ${severityMeta.badgeClass}`}>{severityMeta.label}</span>
          <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
        </div>

        <h3 className="alert-card-title">{alert.title}</h3>

        <div
          className="status-card-meta"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <MapPin size={14} aria-hidden="true" />
            {alert.road_name}, {alert.area}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={14} aria-hidden="true" />
            {formatShortDateTime(alert.created_at)}
            {alert.category_name ? ` · ${alert.category_name}` : ''}
          </span>
        </div>

        <div className="alert-card-footer">
          <div style={{ display: 'inline-flex', gap: '0.75rem', fontSize: '0.82rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <ThumbsUp size={14} aria-hidden="true" />
              {alert.like_count ?? 0}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <ThumbsDown size={14} aria-hidden="true" />
              {alert.dislike_count ?? 0}
            </span>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.2rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--color-blue-700)'
            }}
          >
            View Complete Alert
            <ChevronRight size={15} aria-hidden="true" />
          </span>
        </div>
      </article>
    </Link>
  );
}
