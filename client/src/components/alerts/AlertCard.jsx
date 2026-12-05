import { Link } from 'react-router-dom';
import { Calendar, MapPin, ThumbsDown, ThumbsUp } from 'lucide-react';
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
  const coverImage = alert.images?.[0]?.public_url;

  return (
    <article className={`card alert-card alert-card--${alert.source_type}`}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
        <span className={`badge ${sourceMeta.badgeClass}`}>{sourceMeta.label}</span>
        <span className={`badge ${severityMeta.badgeClass}`}>{severityMeta.label}</span>
        <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
      </div>

      {coverImage && (
        <img
          src={coverImage}
          alt={`Evidence for ${alert.title}`}
          className="alert-card-img"
          loading="lazy"
        />
      )}

      <div>
        <h3 className="alert-card-title">
          <Link to={`/alerts/${alert.id}`}>{alert.title}</Link>
        </h3>
        <p className="alert-card-desc" style={{ marginTop: '0.3rem' }}>
          {alert.description}
        </p>
      </div>

      <div className="status-card-meta" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <MapPin size={14} aria-hidden="true" />
          {alert.road_name}, {alert.area} ({alert.city})
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Calendar size={14} aria-hidden="true" />
          {formatShortDateTime(alert.created_at)}
          {alert.department_name ? ` · ${alert.department_name}` : ''}
          {alert.category_name ? ` · ${alert.category_name}` : ''}
        </span>
      </div>

      <div className="alert-card-footer">
        <div style={{ display: 'inline-flex', gap: '0.75rem', fontSize: '0.85rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <ThumbsUp size={15} aria-hidden="true" />
            {alert.like_count ?? 0}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <ThumbsDown size={15} aria-hidden="true" />
            {alert.dislike_count ?? 0}
          </span>
        </div>

        <Link to={`/alerts/${alert.id}`} className="btn btn--sm">
          View Details
        </Link>
      </div>
    </article>
  );
}
