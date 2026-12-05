import express from 'express';
import { query } from '../config/db.js';

const router = express.Router();

router.get('/departments', async (_req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, code, description FROM departments WHERE is_active = TRUE ORDER BY name ASC'
    );
    return res.json({ departments: rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, slug, name, requires_custom_detail FROM alert_categories WHERE is_active = TRUE ORDER BY sort_order ASC, name ASC'
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
