import express from 'express';
import { withTransaction } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';

const router = express.Router({ mergeParams: true });

async function syncAlertVoteCounts(client, alertId) {
  const { rows } = await client.query(
    `UPDATE alerts
     SET like_count = (SELECT COUNT(*)::int FROM alert_votes WHERE alert_id = $1 AND vote_type = 'like'),
         dislike_count = (SELECT COUNT(*)::int FROM alert_votes WHERE alert_id = $1 AND vote_type = 'dislike'),
         updated_at = NOW()
     WHERE id = $1
     RETURNING like_count, dislike_count`,
    [alertId]
  );
  return rows[0];
}

// Like or Dislike an alert (enforces 1 active vote per user per alert)
router.put('/', authenticate, async (req, res, next) => {
  try {
    const { id: alertId } = req.params;
    const { vote_type } = req.body;
    if (!['like', 'dislike'].includes(vote_type)) {
      return res.status(400).json({ error: 'vote_type must be "like" or "dislike".' });
    }

    const result = await withTransaction(async (client) => {
      const { rows: alertCheck } = await client.query(
        `SELECT id FROM alerts WHERE id = $1 AND status IN ('active', 'resolved')`,
        [alertId]
      );
      if (alertCheck.length === 0) {
        const err = new Error('Alert not found or voting is not available.');
        err.status = 404;
        throw err;
      }

      await client.query(
        `INSERT INTO alert_votes (alert_id, user_id, vote_type)
         VALUES ($1, $2, $3)
         ON CONFLICT (alert_id, user_id) DO UPDATE
           SET vote_type = EXCLUDED.vote_type,
               updated_at = NOW()`,
        [alertId, req.user.id, vote_type]
      );

      const counts = await syncAlertVoteCounts(client, alertId);
      return { ...counts, user_vote: vote_type };
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Remove own vote
router.delete('/', authenticate, async (req, res, next) => {
  try {
    const { id: alertId } = req.params;

    const result = await withTransaction(async (client) => {
      await client.query(
        'DELETE FROM alert_votes WHERE alert_id = $1 AND user_id = $2',
        [alertId, req.user.id]
      );
      const counts = await syncAlertVoteCounts(client, alertId);
      return { ...(counts || { like_count: 0, dislike_count: 0 }), user_vote: null };
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
