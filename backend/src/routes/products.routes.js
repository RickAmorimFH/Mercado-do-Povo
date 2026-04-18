import { Router } from 'express';
import { getDb, logActivity, now } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

function normalizeDate(dateString) {
  return new Date(`${dateString}T00:00:00`);
}

function validateLotExpiry(expiryDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = normalizeDate(expiryDate);
  return expiry >= today;
}

router.get('/products', permit('products', 'read'), (_req, res) => {
  const products = db.prepare(`
    SELECT
      p.*,
      COALESCE(SUM(l.quantity_available), 0) AS total_stock,
      MIN(CASE WHEN l.quantity_available > 0 THEN l.expiry_date END) AS next_expiry
    FROM products p
    LEFT JOIN lots l ON l.product_id = p.id
    WHERE p.active = 1
    GROUP BY p.id
    ORDER BY p.name ASC
  `).all();

  res.json(products);
});

router.get('/lots', permit('lots', 'read'), (_req, res) => {
  const lots = db.prepare(`
    SELECT
      l.*,
      p.name AS product_name,
      p.barcode,
      CASE
        WHEN date(l.expiry_date) < date('now') THEN 'VENCIDO'
        WHEN date(l.expiry_date) <= date('now', '+30 day') THEN 'PROXIMO'
        ELSE 'OK'
      END AS status
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    ORDER BY l.expiry_date ASC, p.name ASC
  `).all();

  res.json(lots);
});

router.get('/notifications', permit('lots', 'read'), (_req, res) => {
  const expired = db.prepare(`
    SELECT l.id, p.name AS product_name, l.lot_code, l.expiry_date, l.quantity_available
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    WHERE l.quantity_available > 0 AND date(l.expiry_date) < date('now')
    ORDER BY l.expiry_date ASC
  `).all();

  const nearExpiry = db.prepare(`
    SELECT l.id, p.name AS product_name, l.lot_code, l.expiry_date, l.quantity_available
    FROM lots l
    INNER JOIN products p ON p.id = l.product_id
    WHERE l.quantity_available > 0
      AND date(l.expiry_date) >= date('now')
      AND date(l.expiry_date) <= date('now', '+30 day')
    ORDER BY l.expiry_date ASC
  `).all();

  res.json({ expired, nearExpiry, total: expired.length + nearExpiry.length });
});

router.post('/products', permit('products', 'create'), (req, res) => {
  const { name, barcode, category = '', salePrice, costPrice = 0, stockMin = 1 } = req.body;

  if (!name || !barcode || salePrice === undefined) {
    return res.status(400).json({ message: 'Nome, código de barras e preço de venda são obrigatórios.' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO products (name, barcode, category, sale_price, cost_price, stock_min, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, barcode, category, Number(salePrice), Number(costPrice), Number(stockMin), now());

    logActivity({
      userId: req.user.id,
      action: 'CRIAR',
      moduleName: 'products',
      details: `Produto cadastrado: ${name}`,
    });

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(product);
  } catch (error) {
    return res.status(400).json({ message: 'Não foi possível cadastrar o produto. Verifique se o código de barras já existe.' });
  }
});

router.put('/products/:id', permit('products', 'update'), (req, res) => {
  const { id } = req.params;
  const { name, barcode, category = '', salePrice, costPrice = 0, stockMin = 1, active = 1 } = req.body;

  if (!name || !barcode || salePrice === undefined) {
    return res.status(400).json({ message: 'Preencha os campos obrigatórios.' });
  }

  try {
    db.prepare(`
      UPDATE products
      SET name = ?, barcode = ?, category = ?, sale_price = ?, cost_price = ?, stock_min = ?, active = ?
      WHERE id = ?
    `).run(name, barcode, category, Number(salePrice), Number(costPrice), Number(stockMin), active ? 1 : 0, id);

    logActivity({ userId: req.user.id, action: 'ATUALIZAR', moduleName: 'products', details: `Produto atualizado: ${name}` });
    return res.json({ message: 'Produto atualizado com sucesso.' });
  } catch {
    return res.status(400).json({ message: 'Erro ao atualizar produto. Verifique se o código de barras já existe.' });
  }
});

router.delete('/products/:id', permit('products', 'delete'), (req, res) => {
  const { id } = req.params;
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) {
    return res.status(404).json({ message: 'Produto não encontrado.' });
  }

  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(id);
  logActivity({ userId: req.user.id, action: 'EXCLUIR', moduleName: 'products', details: `Produto inativado: ${product.name}` });
  return res.json({ message: 'Produto inativado com sucesso.' });
});

router.post('/products/:productId/lots', permit('lots', 'create'), (req, res) => {
  const { productId } = req.params;
  const { lotCode, expiryDate, quantity, purchasePrice = 0 } = req.body;

  if (!lotCode || !expiryDate || !quantity) {
    return res.status(400).json({ message: 'Lote, validade e quantidade são obrigatórios.' });
  }

  if (!validateLotExpiry(expiryDate)) {
    return res.status(400).json({
      message: 'Erro: este lote já está vencido e não pode ser cadastrado.',
      code: 'EXPIRED_LOT',
    });
  }

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ message: 'Produto não encontrado.' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO lots (product_id, lot_code, expiry_date, quantity_initial, quantity_available, purchase_price, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(productId, lotCode, expiryDate, Number(quantity), Number(quantity), Number(purchasePrice), now());

    logActivity({ userId: req.user.id, action: 'CRIAR', moduleName: 'lots', details: `Lote ${lotCode} cadastrado para ${product.name}` });
    const lot = db.prepare('SELECT * FROM lots WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(lot);
  } catch {
    return res.status(400).json({ message: 'Não foi possível cadastrar o lote. Verifique se o código do lote já existe para este produto.' });
  }
});

export default router;
