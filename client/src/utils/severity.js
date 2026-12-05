export const SEVERITY_LEVELS = Object.freeze({
  NORMAL: 'normal',
  WARNING: 'warning',
  CRITICAL: 'critical',
  UNKNOWN: 'unknown'
});

export function evaluateRoadSeverity(reading, thresholds, isDeviceOnline) {
  if (!reading) {
    return {
      level: SEVERITY_LEVELS.UNKNOWN,
      label: 'Awaiting Data',
      summary: 'No valid sensor telemetry received yet.'
    };
  }

  if (!isDeviceOnline) {
    return {
      level: SEVERITY_LEVELS.UNKNOWN,
      label: 'Stale (Device Offline)',
      summary: 'Showing last known reading; live hazard state cannot be confirmed while device is offline.'
    };
  }

  if (reading.water_detected === false) {
    return {
      level: SEVERITY_LEVELS.NORMAL,
      label: 'Normal (Dry)',
      summary: 'No water presence detected on road surface.'
    };
  }

  const levelCm = reading.water_level_cm;

  if (typeof levelCm !== 'number' || !Number.isFinite(levelCm)) {
    return {
      level: SEVERITY_LEVELS.NORMAL,
      label: 'Moisture Detected',
      summary: 'Water presence sensor triggered, ultrasonic level unavailable.'
    };
  }

  if (levelCm >= thresholds.criticalCm) {
    return {
      level: SEVERITY_LEVELS.CRITICAL,
      label: 'Critical Waterlogging',
      summary: `Measured depth (${levelCm.toFixed(2)} cm) meets or exceeds critical threshold (${thresholds.criticalCm} cm).`
    };
  }

  if (levelCm >= thresholds.warningCm) {
    return {
      level: SEVERITY_LEVELS.WARNING,
      label: 'Waterlogging Warning',
      summary: `Measured depth (${levelCm.toFixed(2)} cm) meets warning threshold (${thresholds.warningCm} cm).`
    };
  }

  return {
    level: SEVERITY_LEVELS.NORMAL,
    label: 'Normal (Trace Water)',
    summary: `Water detected (${levelCm.toFixed(2)} cm), below warning threshold (${thresholds.warningCm} cm).`
  };
}

export function getAlertSourceMeta(sourceType) {
  switch (sourceType) {
    case 'iot':
      return { label: 'Primary · IoT Alert', badgeClass: 'badge--blue' };
    case 'government':
      return { label: 'Secondary · Government', badgeClass: 'badge--green' };
    case 'citizen':
    default:
      return { label: 'Public · Citizen Report', badgeClass: 'badge--orange' };
  }
}

export function getAlertSeverityBadge(severity) {
  switch (severity) {
    case 'critical':
      return { label: 'Critical', badgeClass: 'badge--red' };
    case 'high':
      return { label: 'High', badgeClass: 'badge--orange' };
    case 'medium':
      return { label: 'Medium', badgeClass: 'badge--amber' };
    case 'low':
    default:
      return { label: 'Low', badgeClass: 'badge--green' };
  }
}

export function getAlertStatusBadge(status) {
  switch (status) {
    case 'active':
      return { label: 'Active', badgeClass: 'badge--blue' };
    case 'resolved':
      return { label: 'Resolved', badgeClass: 'badge--green' };
    case 'pending_review':
    case 'unverified':
      return { label: 'Unverified / Pending Review', badgeClass: 'badge--amber' };
    case 'rejected':
      return { label: 'Rejected', badgeClass: 'badge--red' };
    case 'expired':
      return { label: 'Expired', badgeClass: 'badge--neutral' };
    case 'removed':
      return { label: 'Removed', badgeClass: 'badge--neutral' };
    default:
      return { label: status || 'Unknown', badgeClass: 'badge--neutral' };
  }
}
