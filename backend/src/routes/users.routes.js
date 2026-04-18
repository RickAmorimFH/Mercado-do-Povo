import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb, logActivity, now } from '../db.js';
import { permit } from '../middleware/permit.js';

const router = Router();
const db = getDb();

router.get('/users', permit('users', 'read'), (_req, res) => {
  const users = db.prepare(`
    SELECT id, name, username, role, active, created_at
    FROM users
    ORDER BY id DESC
  `).all();
  res.json(users);
});

router.post('/users', permit('users', 'create'), (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password || !role) {
    return res.status(400).json({ message: 'Preencha todos os campos do usuário.' });
  }

  try {
    db.prepare(`
      INSERT INTO users (name, username, password_hash, role, active, created_at)
      VALUES (?, ?, ?, ?, 1, ?)
    `).run(name, username, bcrypt.hashSync(password, 10), role, now());

    logActivity({ userId: req.user.id, action: 'CRIAR', moduleName: 'users', details: `Usuário criado: ${username}` });
    return res.status(201).json({ message: 'Usuário criado com sucesso.' });
  } catch {
    return res.status(400).json({ message: 'Não foi possível criar o usuário. O login pode já existir.' });
  }
});

router.put('/users/:id', permit('users', 'update'), (req, res) => {
  const { id } = req.params;
  const { name, role, active } = req.body;
  db.prepare(`
    UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?
  `).run(name, role, active ? 1 : 0, id);
  logActivity({ userId: req.user.id, action: 'ATUALIZAR', moduleName: 'users', details: `Usuário atualizado ID ${id}` });
  return res.json({ message: 'Usuário atualizado com sucesso.' });
});

router.delete('/users/:id', permit('users', 'delete'), (req, res) => {
  const { id } = req.params;
  db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(id);
  logActivity({ userId: req.user.id, action: 'EXCLUIR', moduleName: 'users', details: `Usuário inativado ID ${id}` });
  return res.json({ message: 'Usuário inativado com sucesso.' });
});

export default router;
