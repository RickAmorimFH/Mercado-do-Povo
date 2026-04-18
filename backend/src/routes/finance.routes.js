import { Router } from 'express';
import { getDb, logActivity, now } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/finance/summary', permit('finance', 'read'), (_req, res) => {
  const entries = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM cash_transactions WHERE type = 'ENTRADA'`).get().total;
  const exits = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM cash_transactions WHERE type = 'SAIDA'`).get().total;
  const dailyProfit = db.prepare(`
    SELECT COALESCE(SUM((unit_price - unit_cost) * quantity), 0) AS total
    FROM sale_items
    WHERE date(created_at) = date('now')
  `).get().total;
  const transactions = db.prepare(`
    SELECT ct.*, u.name AS created_by_name
    FROM cash_transactions ct
    LEFT JOIN users u ON u.id = ct.created_by
    ORDER BY ct.created_at DESC
    LIMIT 50
  `).all();

  res.json({
    entries,
    exits,
    balance: entries - exits,
    dailyProfit,
    transactions,
  });
});

router.post('/finance/transactions', permit('finance', 'create'), (req, res) => {
  const { type, amount, category, description = '' } = req.body;

  if (!type || !amount || !category) {
    return res.status(400).json({ message: 'Tipo, valor e categoria são obrigatórios.' });
  }

  db.prepare(`
    INSERT INTO cash_transactions (type, amount, category, description, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(type, Number(amount), category, description, req.user.id, now());

  logActivity({ userId: req.user.id, action: 'CRIAR', moduleName: 'finance', details: `Lançamento financeiro ${type} em ${category}` });
  return res.status(201).json({ message: 'Lançamento registrado com sucesso.' });
});

export default router;
