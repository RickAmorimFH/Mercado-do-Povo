import { Router } from 'express';
import { getDb } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/dashboard', permit('dashboard', 'read'), (_req, res) => {
  const summary = {
    totalRevenue: db.prepare(`SELECT COALESCE(SUM(total), 0) AS value FROM sales`).get().value,
    todayRevenue: db.prepare(`SELECT COALESCE(SUM(total), 0) AS value FROM sales WHERE date(created_at) = date('now')`).get().value,
    totalSales: db.prepare(`SELECT COUNT(*) AS value FROM sales`).get().value,
    estimatedProfit: db.prepare(`SELECT COALESCE(SUM((unit_price - unit_cost) * quantity), 0) AS value FROM sale_items`).get().value,
    lowStockCount: db.prepare(`
      SELECT COUNT(*) AS value FROM (
        SELECT p.id
        FROM products p
        LEFT JOIN lots l ON l.product_id = p.id
        WHERE p.active = 1
        GROUP BY p.id
        HAVING COALESCE(SUM(l.quantity_available), 0) <= p.stock_min
      )
    `).get().value,
    expiredLotsCount: db.prepare(`
      SELECT COUNT(*) AS value FROM lots WHERE quantity_available > 0 AND date(expiry_date) < date('now')
    `).get().value,
  };

  const salesByDay = db.prepare(`
    SELECT strftime('%d/%m', created_at) AS label, ROUND(SUM(total), 2) AS total
    FROM sales
    WHERE date(created_at) >= date('now', '-6 day')
    GROUP BY date(created_at)
    ORDER BY date(created_at)
  `).all();

  const salesByMonth = db.prepare(`
    SELECT strftime('%m/%Y', created_at) AS label, ROUND(SUM(total), 2) AS total
    FROM sales
    WHERE date(created_at) >= date('now', '-11 month')
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY strftime('%Y-%m', created_at)
  `).all();

  const topProducts = db.prepare(`
    SELECT product_name, SUM(quantity) AS quantity, ROUND(SUM(total), 2) AS total
    FROM sale_items
    GROUP BY product_name
    ORDER BY quantity DESC
    LIMIT 5
  `).all();

  const stockAlerts = db.prepare(`
    SELECT p.name, COALESCE(SUM(l.quantity_available), 0) AS total_stock, p.stock_min
    FROM products p
    LEFT JOIN lots l ON l.product_id = p.id
    WHERE p.active = 1
    GROUP BY p.id
    HAVING COALESCE(SUM(l.quantity_available), 0) <= p.stock_min
    ORDER BY total_stock ASC
  `).all();

  const expiredProducts = db.prepare(`
    SELECT p.name, l.lot_code, l.expiry_date, l.quantity_available
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    WHERE l.quantity_available > 0 AND date(l.expiry_date) < date('now')
    ORDER BY l.expiry_date ASC
  `).all();

  res.json({ summary, salesByDay, salesByMonth, topProducts, stockAlerts, expiredProducts });
});

export default router;
