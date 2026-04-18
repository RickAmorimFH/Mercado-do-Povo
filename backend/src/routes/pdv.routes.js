import { Router } from 'express';
import { getDb, logActivity, now } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/pdv/product-by-barcode/:barcode', permit('pdv', 'read'), (req, res) => {
  const { barcode } = req.params;
  const product = db.prepare(`
    SELECT * FROM products WHERE barcode = ? AND active = 1
  `).get(barcode);

  if (!product) {
    return res.status(404).json({ message: 'Produto não encontrado.' });
  }

  const lot = db.prepare(`
    SELECT *
    FROM lots
    WHERE product_id = ?
      AND quantity_available > 0
      AND date(expiry_date) >= date('now')
    ORDER BY expiry_date ASC
    LIMIT 1
  `).get(product.id);

  if (!lot) {
    return res.status(400).json({ message: 'Produto sem lote válido disponível para venda.' });
  }

  return res.json({
    product: {
      id: product.id,
      name: product.name,
      barcode: product.barcode,
      salePrice: product.sale_price,
      costPrice: product.cost_price,
      category: product.category,
    },
    selectedLot: lot,
  });
});

router.post('/sales', permit('pdv', 'create'), (req, res) => {
  const { items = [], paymentMethod, paymentDetails = '' } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Adicione pelo menos um item à venda.' });
  }

  if (!paymentMethod) {
    return res.status(400).json({ message: 'Informe a forma de pagamento.' });
  }

  const saleNumber = `V${Date.now()}`;
  const insertSale = db.prepare(`
    INSERT INTO sales (sale_number, total, payment_method, payment_details, user_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertSaleItem = db.prepare(`
    INSERT INTO sale_items (sale_id, product_id, lot_id, product_name, quantity, unit_price, unit_cost, total, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateLot = db.prepare('UPDATE lots SET quantity_available = quantity_available - ? WHERE id = ?');
  const insertCashTransaction = db.prepare(`
    INSERT INTO cash_transactions (type, amount, category, description, reference_id, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let totalSale = 0;
  let totalCost = 0;
  const normalizedItems = [];

  try {
    db.exec('BEGIN TRANSACTION');

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(item.productId);
      if (!product) {
        throw new Error('Produto inválido na venda.');
      }

      const lot = db.prepare(`
        SELECT * FROM lots
        WHERE product_id = ?
          AND quantity_available >= ?
          AND date(expiry_date) >= date('now')
        ORDER BY expiry_date ASC
        LIMIT 1
      `).get(item.productId, item.quantity);

      if (!lot) {
        throw new Error(`Produto ${product.name} sem lote válido suficiente para venda.`);
      }

      const quantity = Number(item.quantity);
      const unitPrice = Number(product.sale_price);
      const unitCost = Number(lot.purchase_price || product.cost_price || 0);
      const lineTotal = quantity * unitPrice;
      totalSale += lineTotal;
      totalCost += quantity * unitCost;

      normalizedItems.push({
        productId: product.id,
        lotId: lot.id,
        productName: product.name,
        quantity,
        unitPrice,
        unitCost,
        total: lineTotal,
      });
    }

    const saleResult = insertSale.run(saleNumber, totalSale, paymentMethod, paymentDetails, req.user.id, now());
    const saleId = saleResult.lastInsertRowid;

    for (const item of normalizedItems) {
      insertSaleItem.run(
        saleId,
        item.productId,
        item.lotId,
        item.productName,
        item.quantity,
        item.unitPrice,
        item.unitCost,
        item.total,
        now()
      );
      updateLot.run(item.quantity, item.lotId);
    }

    insertCashTransaction.run('ENTRADA', totalSale, 'VENDA', `Venda ${saleNumber}`, saleId, req.user.id, now());

    db.exec('COMMIT');

    logActivity({ userId: req.user.id, action: 'CRIAR', moduleName: 'pdv', details: `Venda ${saleNumber} finalizada` });

    return res.status(201).json({
      message: 'Venda finalizada com sucesso.',
      sale: {
        id: saleId,
        saleNumber,
        total: totalSale,
        paymentMethod,
        paymentDetails,
        createdAt: now(),
        items: normalizedItems,
        estimatedProfit: totalSale - totalCost,
      },
    });
  } catch (error) {
    db.exec('ROLLBACK');
    return res.status(400).json({ message: error.message || 'Erro ao finalizar venda.' });
  }
});

export default router;
