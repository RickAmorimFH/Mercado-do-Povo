import app from './app.js';
import { config } from './config.js';
import { initDb } from './db.js';

initDb();

app.listen(config.port, () => {
  console.log(`Mercado do Povo API rodando na porta ${config.port}`);
});
