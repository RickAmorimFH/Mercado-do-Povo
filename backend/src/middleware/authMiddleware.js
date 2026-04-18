import { verifyToken } from '../auth.js';
import { getUserById } from '../db.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token não informado.' });
  }

  try {
    const token = header.replace('Bearer ', '');
    const payload = verifyToken(token);
    const user = getUserById(payload.sub);

    if (!user || !user.active) {
      return res.status(401).json({ message: 'Usuário inválido ou inativo.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}
