export default function StatusCard({
  label,
  value,
  meta,
  tone = 'neutral',
  icon: Icon,
  badgeText,
  valueMono = false
}) {
  return (
    <article className={`card status-card status-card--${tone}`}>
      <div className="status-card-header">
        <span className="status-card-label">{label}</span>
        {Icon && (
          <span className="status-card-icon" aria-hidden="true">
            <Icon size={17} />
          </span>
        )}
      </div>
      <div className={`status-card-value ${valueMono ? 'mono' : ''}`}>{value}</div>
      <div className="status-card-meta">
        {badgeText && (
          <span className={`badge badge--${tone}`} style={{ marginInlineEnd: '0.4rem' }}>
            {badgeText}
          </span>
        )}
        {meta}
      </div>
    </article>
  );
}
