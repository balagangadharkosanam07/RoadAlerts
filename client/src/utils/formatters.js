const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

const shortDateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
});

const timeOnlyFormatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

export function formatTimestamp(value) {
  if (!value) return 'Never';
  const d = typeof value === 'number' ? new Date(value) : new Date(value);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return dateTimeFormatter.format(d);
}

export function formatShortDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return shortDateTimeFormatter.format(d);
}

export function formatShortTime(timestampMs) {
  if (!timestampMs) return '—';
  return timeOnlyFormatter.format(new Date(timestampMs));
}

export function formatElapsedSeconds(lastMessageMs, nowMs) {
  if (!lastMessageMs) return 'No packets yet';
  const diffSec = Math.max(0, Math.floor((nowMs - lastMessageMs) / 1000));
  if (diffSec === 0) return 'Just now';
  if (diffSec === 1) return '1s ago';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${secs}s ago`;
}

export function formatWaterLevel(reading) {
  if (!reading) return '—';
  if (reading.water_detected === false) {
    return 'N/A (Dry)';
  }
  if (typeof reading.water_level_cm === 'number' && Number.isFinite(reading.water_level_cm)) {
    return `${reading.water_level_cm.toFixed(2)} cm`;
  }
  return 'Unavailable';
}

export function buildGoogleMapsLink(latitude, longitude) {
  if (latitude === null || longitude === null || latitude === undefined || longitude === undefined) {
    return null;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${latitude},${longitude}`
  )}`;
}
