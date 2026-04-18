import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { config, FRONTEND_DIST_DIR } from './config.js';
import authRoutes from './routes/auth.routes.js';
import productsRoutes from './routes/products.routes.js';
import pdvRoutes from './routes/pdv.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import financeRoutes from './routes/finance.routes.js';
import usersRoutes from './routes/users.routes.js';
import logsRoutes from './routes/logs.routes.js';
import { requireAuth } from './middleware/authMiddleware.js';

const app = express();

app.use(cors({ origin: config.corsOrigin.split(',').map((item) => item.trim()) }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Mercado do Povo API' });
});

app.use('/api/auth', authRoutes);
app.use('/api', requireAuth, dashboardRoutes, productsRoutes, pdvRoutes, reportsRoutes, financeRoutes, usersRoutes, logsRoutes);

if (fs.existsSync(FRONTEND_DIST_DIR)) {
  app.use(express.static(FRONTEND_DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
  });
}

export default app;
