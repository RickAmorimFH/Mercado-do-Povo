import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const PROJECT_DIR = path.resolve(ROOT_DIR, '..');
export const DATABASE_DIR = path.resolve(PROJECT_DIR, 'database');
export const FRONTEND_DIST_DIR = path.resolve(PROJECT_DIR, 'frontend', 'dist');

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'troque-esta-chave-em-producao',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbPath: path.resolve(ROOT_DIR, process.env.DB_PATH || '../database/mercado-do-povo.sqlite'),
  nearExpiryDays: Number(process.env.NEAR_EXPIRY_DAYS || 30),
};
