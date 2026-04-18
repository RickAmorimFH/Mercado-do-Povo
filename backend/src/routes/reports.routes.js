import { Router } from 'express';
import { getDb } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/reports/overview', permit('reports', 'read'), (req, res) => {
  const { startDate, endDate } = req.query;
  const hasPeriod = startDate && endDate;

  const salesWhere = hasPeriod
    ? `WHERE date(s.created_at) BETWEEN date('${startDate}') AND date('${endDate}')`
    : '';
  const transactionsWhere = hasPeriod
    ? `WHERE date(created_at) BETWEEN date('${startDate}') AND date('${endDate}')`
    : '';

  const salesByPeriod = db.prepare(`
    SELECT date(s.created_at) AS date, ROUND(SUM(s.total), 2) AS total, COUNT(*) AS sales_count
    FROM sales s
    ${salesWhere}
    GROUP BY date(s.created_at)
    ORDER BY date(s.created_at) DESC
  `).all();

  const topProducts = db.prepare(`
    SELECT si.product_name, SUM(si.quantity) AS quantity, ROUND(SUM(si.total), 2) AS revenue
    FROM sale_items si
    INNER JOIN sales s ON s.id = si.sale_id
    ${hasPeriod ? `WHERE date(s.created_at) BETWEEN date('${startDate}') AND date('${endDate}')` : ''}
    GROUP BY si.product_name
    ORDER BY quantity DESC
    LIMIT 10
  `).all();

  const expiredProducts = db.prepare(`
    SELECT p.name AS product_name, l.lot_code, l.expiry_date, l.quantity_available, ROUND(l.quantity_available * COALESCE(l.purchase_price, p.cost_price), 2) AS estimated_loss
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    WHERE l.quantity_available > 0 AND date(l.expiry_date) < date('now')
    ORDER BY l.expiry_date ASC
  `).all();

  const losses = db.prepare(`
    SELECT ROUND(COALESCE(SUM(l.quantity_available * COALESCE(l.purchase_price, p.cost_price)), 0), 2) AS total_loss
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    WHERE l.quantity_available > 0 AND date(l.expiry_date) < date('now')
  `).get();

  const cashFlow = db.prepare(`
    SELECT type, category, description, amount, created_at
    FROM cash_transactions
    ${transactionsWhere}
    ORDER BY created_at DESC
  `).all();

  res.json({ salesByPeriod, topProducts, expiredProducts, losses, cashFlow });
});

export default router;
