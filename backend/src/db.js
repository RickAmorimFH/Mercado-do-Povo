import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const db = new DatabaseSync(config.dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function now() {
  return new Date().toISOString();
}

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMIN', 'GERENTE', 'CAIXA')),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      module_name TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT NOT NULL UNIQUE,
      category TEXT,
      sale_price REAL NOT NULL,
      cost_price REAL NOT NULL DEFAULT 0,
      stock_min INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      lot_code TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      quantity_initial INTEGER NOT NULL,
      quantity_available INTEGER NOT NULL,
      purchase_price REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE,
      UNIQUE(product_id, lot_code)
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_number TEXT NOT NULL UNIQUE,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_details TEXT,
      user_id INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      lot_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      unit_cost REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id),
      FOREIGN KEY(lot_id) REFERENCES lots(id)
    );

    CREATE TABLE IF NOT EXISTS cash_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('ENTRADA', 'SAIDA')),
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      reference_id INTEGER,
      created_by INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );
  `);

  seed();
}

function insertUser(name, username, password, role) {
  const stmt = db.prepare(`
    INSERT INTO users (name, username, password_hash, role, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(name, username, bcrypt.hashSync(password, 10), role, now());
}

function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
  if (userCount === 0) {
    insertUser('Administrador', 'admin', 'admin123', 'ADMIN');
    insertUser('Gerente Mercado', 'gerente', 'gerente123', 'GERENTE');
    insertUser('Operador Caixa', 'caixa', 'caixa123', 'CAIXA');
  }

  const productCount = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
  if (productCount === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (name, barcode, category, sale_price, cost_price, stock_min, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLot = db.prepare(`
      INSERT INTO lots (product_id, lot_code, expiry_date, quantity_initial, quantity_available, purchase_price, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const createdAt = now();
    insertProduct.run('Arroz Tipo 1 5kg', '7891000000011', 'Mercearia', 29.9, 21.5, 5, createdAt);
    insertProduct.run('Feijão Carioca 1kg', '7891000000012', 'Mercearia', 9.5, 6.2, 6, createdAt);
    insertProduct.run('Leite Integral 1L', '7891000000013', 'Laticínios', 5.9, 4.1, 8, createdAt);
    insertProduct.run('Iogurte Morango 170g', '7891000000014', 'Refrigerado', 3.99, 2.2, 10, createdAt);

    const products = db.prepare('SELECT id, barcode, cost_price FROM products').all();
    const map = Object.fromEntries(products.map((product) => [product.barcode, product]));

    insertLot.run(map['7891000000011'].id, 'ARZ-2026-01', addDays(120), 20, 20, 21.5, createdAt);
    insertLot.run(map['7891000000012'].id, 'FEJ-2026-01', addDays(80), 18, 18, 6.2, createdAt);
    insertLot.run(map['7891000000013'].id, 'LEI-2026-01', addDays(15), 12, 12, 4.1, createdAt);
    insertLot.run(map['7891000000014'].id, 'IOG-2026-01', addDays(5), 10, 10, 2.2, createdAt);
    insertLot.run(map['7891000000014'].id, 'IOG-2025-EXP', addDays(-3), 4, 4, 2.2, createdAt);
  }
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getDb() {
  return db;
}

export function logActivity({ userId = null, action, moduleName, details = '' }) {
  db.prepare(`
    INSERT INTO activity_logs (user_id, action, module_name, details, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, action, moduleName, details, now());
}

export function getUserByUsername(username) {
  return db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username);
}

export function getUserById(id) {
  return db.prepare('SELECT id, name, username, role, active, created_at FROM users WHERE id = ?').get(id);
}
