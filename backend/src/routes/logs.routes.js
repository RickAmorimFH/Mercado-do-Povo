import { Router } from 'express';
import { getDb } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/logs', permit('logs', 'read'), (_req, res) => {
  const logs = db.prepare(`
    SELECT l.*, u.name AS user_name, u.username
    FROM activity_logs l
    LEFT JOIN users u ON u.id = l.user_id
    ORDER BY l.created_at DESC
    LIMIT 200
  `).all();

  res.json(logs);
});

export default router;
