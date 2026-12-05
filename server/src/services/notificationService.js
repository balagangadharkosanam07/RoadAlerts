import { query } from '../config/db.js';

export async function createNotification(
  { recipientId, title, message, type, relatedAlertId = null },
  dbClient = null
) {
  const runner = dbClient ? dbClient.query.bind(dbClient) : query;
  await runner(
    `INSERT INTO notifications (recipient_id, title, message, type, related_alert_id)
     VALUES ($1, $2, $3, $4, $5)`,
    [recipientId, title, message, type, relatedAlertId]
  );
}

export async function notifyRole(
  role,
  { title, message, type, relatedAlertId = null },
  dbClient = null
) {
  const runner = dbClient ? dbClient.query.bind(dbClient) : query;
  await runner(
    `INSERT INTO notifications (recipient_id, title, message, type, related_alert_id)
     SELECT u.id, $2, $3, $4, $5
     FROM users u
     LEFT JOIN user_settings s ON s.user_id = u.id
     WHERE u.role = $1
       AND u.is_active = TRUE
       AND u.approval_status = 'approved'
       AND COALESCE(s.in_app_alerts, TRUE) = TRUE`,
    [role, title, message, type, relatedAlertId]
  );
}
