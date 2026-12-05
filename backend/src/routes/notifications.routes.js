import express from 'express';
import { query } from '../config/db.js';
import { authenticate } from '../middleware/authJwt.js';

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT n.*, a.title AS alert_title, a.source_type AS alert_source_type
       FROM notifications n
       LEFT JOIN alerts a ON a.id = n.related_alert_id
       WHERE n.recipient_id = $1
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );
    return res.json({ notifications: rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/unread-count', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT COUNT(*)::int AS unread FROM notifications WHERE recipient_id = $1 AND is_read = FALSE',
      [req.user.id]
    );
    return res.json({ unread: rows[0]?.unread || 0 });
  } catch (err) {
    return next(err);
  }
});

router.patch('/read-all', authenticate, async (req, res, next) => {
  try {
    await query('UPDATE notifications SET is_read = TRUE WHERE recipient_id = $1 AND is_read = FALSE', [
      req.user.id
    ]);
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND recipient_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    return res.json({ notification: rows[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
