import { Router } from 'express';
import { comparePassword, signToken } from '../auth.js';
import { getUserByUsername, logActivity } from '../db.js';
import { getRolePermissions } from '../permissions.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Usuário e senha são obrigatórios.' });
  }

  const user = getUserByUsername(username);
  if (!user) {
    return res.status(401).json({ message: 'Credenciais inválidas.' });
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: 'Credenciais inválidas.' });
  }

  logActivity({ userId: user.id, action: 'LOGIN', moduleName: 'auth', details: `Login efetuado por ${user.username}` });

  return res.json({
    token: signToken(user),
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      permissions: getRolePermissions(user.role),
    },
  });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({
    user: {
      ...req.user,
      permissions: getRolePermissions(req.user.role),
    },
  });
});

export default router;
