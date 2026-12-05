import { query } from '../config/db.js';

/**
 * Finds potential duplicate alerts within ~350 meters and 24 hours
 * for the same issue category without deleting original submissions.
 */
export async function findDuplicateCandidates({
  categoryId,
  latitude,
  longitude,
  excludeAlertId = null
}) {
  if (latitude === null || longitude === null || latitude === undefined || longitude === undefined) {
    return [];
  }

  const { rows } = await query(
    `SELECT id, title, source_type, status, road_name, area, latitude, longitude, created_at,
            (
              6371000 * acos(
                LEAST(1.0, GREATEST(-1.0,
                  cos(radians($1)) * cos(radians(latitude)) *
                  cos(radians(longitude) - radians($2)) +
                  sin(radians($1)) * sin(radians(latitude))
                ))
              )
            ) AS distance_meters
     FROM alerts
     WHERE category_id = $3
       AND status IN ('active', 'pending_review', 'unverified')
       AND parent_alert_id IS NULL
       AND latitude IS NOT NULL
       AND longitude IS NOT NULL
       AND created_at >= NOW() - INTERVAL '24 hours'
       AND ($4::uuid IS NULL OR id <> $4::uuid)
     ORDER BY distance_meters ASC
     LIMIT 5`,
    [Number(latitude), Number(longitude), categoryId, excludeAlertId]
  );

  return rows.filter((r) => Number(r.distance_meters) <= 350);
}

/**
 * Transitions active alerts whose UTC expires_at timestamp has passed to 'expired'.
 * Safe to run on server startup (catches up after Render sleep) and periodically.
 * Never overrides 'resolved' or 'removed' alerts.
 */
export async function processExpiredAlerts() {
  try {
    const { rows } = await query(
      `UPDATE alerts
       SET status = 'expired',
           updated_at = NOW()
       WHERE status = 'active'
         AND expires_at IS NOT NULL
         AND expires_at <= NOW()
       RETURNING id, title`
    );

    if (rows.length > 0) {
      await query(
        `INSERT INTO audit_logs (actor_role, action, target_type, target_id, previous_status, new_status, reason)
         SELECT 'system', 'ALERT_EXPIRED', 'alert', unnest($1::uuid[]), 'active', 'expired', 'Automatic UTC expiry reached'`,
        [rows.map((r) => r.id)]
      );
    }

    return rows.length;
  } catch (err) {
    // If DB is not configured yet during local setup, skip gracefully
    if (err.status === 503) return 0;
    console.error('[ExpiryScheduler] Error processing expired alerts:', err.message);
    return 0;
  }
}
