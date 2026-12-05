import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, MapPin, ThumbsDown, ThumbsUp } from 'lucide-react';
import { formatShortDateTime } from '../../utils/formatters';
import {
  getAlertSeverityBadge,
  getAlertSourceMeta,
  getAlertStatusBadge
} from '../../utils/severity';

export default function AlertCard({ alert }) {
  const sourceMeta = getAlertSourceMeta(alert.source_type);
  const severityMeta = getAlertSeverityBadge(alert.severity);
  const statusMeta = getAlertStatusBadge(alert.status);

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
