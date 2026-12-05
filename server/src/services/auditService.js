import { query } from '../config/db.js';

export async function logAudit(
  {
    actorId = null,
    actorRole = 'system',
    action,
    targetType,
    targetId = null,
    previousStatus = null,
    newStatus = null,
    reason = null,
    metadata = {}
  },
  dbClient = null
) {
  const runner = dbClient ? dbClient.query.bind(dbClient) : query;
  await runner(
    `INSERT INTO audit_logs
       (actor_id, actor_role, action, target_type, target_id, previous_status, new_status, reason, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
    [
      actorId,
      actorRole,
      action,
      targetType,
      targetId,
      previousStatus,
      newStatus,
      reason,
      JSON.stringify(metadata)
    ]
  );
}
